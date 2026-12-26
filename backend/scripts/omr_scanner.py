#!/usr/bin/env python3
"""
JY School - Next-Gen Self-Calibrating OpenCV OMR Engine (75Q / 300M Final Sheet)
--------------------------------------------------------------------------------
Calibrated specifically for the FINAL SRI VENKATESWARA JY HIGH SCHOOL 75Q OMR sheet:
- 4 solid black corner fiducial squares (TL, TR, BL, BR) for true homography warp
- 8-column STUDENT ID grid (cols 0-1 letters prefix, cols 2-7 numeric digits 0-9)
- 5 bordered question columns x 15 rows (Q01-15, Q16-30, Q31-45, Q46-60, Q61-75)
- Auto-detects the 5 column rectangles & the STUDENT ID box inside the warped sheet,
  so even 95%-100% print scaling or slight printer shifts stay 100% dead-center.
- Uses adaptive + Otsu ink fusion with interior ROI (never bleeds into printed ring).
- Returns readable annotated OMR proof image (Green=Correct, Red=Wrong,
  Amber=Double-Mark/Doubt, Cyan=Detected Student ID).
- 100% backwards-compatible JSON output for Node backend /api/exams/scan-omr.
"""

import os
import sys
import json
import base64
import cv2
import numpy as np

# Canonical warped page dimensions (A4 aspect ratio 1 : 1.414)
PAGE_WIDTH = 1200
PAGE_HEIGHT = 1697


def order_points(pts):
    """Order 4 points as: top-left, top-right, bottom-right, bottom-left."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def detect_four_corner_squares(gray):
    """
    Detect the 4 solid black square fiducial markers at the sheet corners.
    Returns ordered 4x2 float32 array (center of each square) or None.
    """
    h, w = gray.shape[:2]
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    # Dark solid ink threshold (works for both flatbed scans & phone photos)
    binary = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 51, 15
    )
    # Also intersect with global dark threshold so shadows don't create false boxes
    _, global_dark = cv2.threshold(blur, 100, 255, cv2.THRESH_BINARY_INV)
    dark_mask = cv2.bitwise_and(binary, global_dark)

    cnts, _ = cv2.findContours(dark_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    min_area = (w * h) * 0.00012
    max_area = (w * h) * 0.015

    candidates = []
    for c in cnts:
        area = cv2.contourArea(c)
        if area < min_area or area > max_area:
            continue
        x, y, bw, bh = cv2.boundingRect(c)
        aspect = float(bw) / float(bh) if bh > 0 else 0.0
        if aspect < 0.65 or aspect > 1.45:
            continue
        rect_area = float(bw * bh)
        fill_ratio = area / rect_area if rect_area > 0 else 0.0
        if fill_ratio < 0.72:
            continue
        cx = x + bw / 2.0
        cy = y + bh / 2.0
        candidates.append((cx, cy, area, bw, bh))

    if len(candidates) < 4:
        return None

    # Pick the best dark square closest to each of the 4 image quadrants
    corners = [
        (0.0, 0.0),          # TL
        (float(w), 0.0),     # TR
        (float(w), float(h)),  # BR
        (0.0, float(h)),     # BL
    ]
    chosen = []
    used = set()
    for tx, ty in corners:
        best = None
        best_dist = 1e18
        for idx, (cx, cy, area, bw, bh) in enumerate(candidates):
            if idx in used:
                continue
            # Ensure marker actually lies in its expected outer quadrant
            if tx == 0.0 and cx > w * 0.45:
                continue
            if tx == float(w) and cx < w * 0.55:
                continue
            if ty == 0.0 and cy > h * 0.45:
                continue
            if ty == float(h) and cy < h * 0.55:
                continue
            dist = (cx - tx) ** 2 + (cy - ty) ** 2
            if dist < best_dist:
                best_dist = dist
                best = (idx, cx, cy)
        if best is None:
            return None
        used.add(best[0])
        chosen.append([best[1], best[2]])

    pts = np.array(chosen, dtype="float32")
    ordered = order_points(pts)
    # Sanity check: warped quadrilateral must cover a meaningful portion of the frame
    qw = max(np.linalg.norm(ordered[1] - ordered[0]), np.linalg.norm(ordered[2] - ordered[3]))
    qh = max(np.linalg.norm(ordered[3] - ordered[0]), np.linalg.norm(ordered[2] - ordered[1]))
    if qw < w * 0.45 or qh < h * 0.45:
        return None
    return ordered


def align_omr_sheet(image):
    """
    1. Best path: Detect 4 solid black corner squares and perspective-warp their
       centers to exact canonical coordinates inside (PAGE_WIDTH, PAGE_HEIGHT).
    2. Fallback: Crop white paper from dark scanner bed and resize cleanly.
    """
    h, w = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image.copy()

    # Path 1: 4-corner fiducial marker homography warp
    quad = detect_four_corner_squares(gray)
    if quad is not None:
        # Place the 4 corner markers at exact symmetric margin inside canonical frame
        mx = 32.0
        my = 34.0
        dst = np.array(
            [
                [mx, my],
                [PAGE_WIDTH - mx, my],
                [PAGE_WIDTH - mx, PAGE_HEIGHT - my],
                [mx, PAGE_HEIGHT - my],
            ],
            dtype="float32",
        )
        M = cv2.getPerspectiveTransform(quad, dst)
        warped = cv2.warpPerspective(
            image, M, (PAGE_WIDTH, PAGE_HEIGHT), flags=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255)
        )
        return warped, True

    # Path 2: Fallback white-paper segmentation (for clipped flatbed scans)
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)
    _, paper_thresh = cv2.threshold(blurred, 130, 255, cv2.THRESH_BINARY)
    cnts, _ = cv2.findContours(paper_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if cnts:
        largest = max(cnts, key=cv2.contourArea)
        area = cv2.contourArea(largest)
        if area > (w * h * 0.35):
            bx, by, bw, bh = cv2.boundingRect(largest)
            if bw > w * 0.45 and bh > h * 0.45:
                cropped = image[by:by + bh, bx:bx + bw]
                return cv2.resize(cropped, (PAGE_WIDTH, PAGE_HEIGHT), interpolation=cv2.INTER_CUBIC), False

    return cv2.resize(image, (PAGE_WIDTH, PAGE_HEIGHT), interpolation=cv2.INTER_CUBIC), False


def build_ink_mask(gray):
    """
    Combine Adaptive Threshold (shadow/lighting immune) with Otsu Threshold
    (solid dark pen ink confirmation) for rock-solid bubble ink detection.
    White pixels (255) = ink.
    """
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    adap = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 41, 10
    )
    _, otsu = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    # Soft dark check catches lighter blue ballpoint pens cleanly
    _, dark_pen = cv2.threshold(blur, 175, 255, cv2.THRESH_BINARY_INV)
    fused = cv2.bitwise_or(otsu, cv2.bitwise_and(adap, dark_pen))
    return fused


def find_grid_boxes(gray):
    """
    Auto-detect the exact inner bounding boxes directly from the warped sheet:
    - 5 tall rectangular question column boxes (01-15, 16-30, 31-45, 46-60, 61-75)
    - 1 STUDENT ID box (top-left, 8 cols x 10 rows)
    Returns (q_boxes, id_box) with exact calibrated fallbacks if a line is faint.
    """
    H, W = gray.shape[:2]
    edges = cv2.adaptiveThreshold(
        cv2.GaussianBlur(gray, (3, 3), 0),
        255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 8
    )
    # Emphasize horizontal & vertical border lines
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=1)
    cnts, _ = cv2.findContours(closed, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    q_candidates = []
    id_candidates = []

    for c in cnts:
        x, y, bw, bh = cv2.boundingRect(c)
        # Question column box: width ~14%-20% of W, height ~38%-52% of H, starts around y 38%-50%
        if (W * 0.13 <= bw <= W * 0.21) and (H * 0.36 <= bh <= H * 0.54) and (H * 0.36 <= y <= H * 0.52):
            area_ratio = cv2.contourArea(c) / float(bw * bh)
            if area_ratio > 0.78:
                q_candidates.append((x, y, bw, bh))
        # Student ID box: top-left, width ~22%-34% of W, height ~16%-26% of H
        if (W * 0.21 <= bw <= W * 0.36) and (H * 0.14 <= bh <= H * 0.28) and (x < W * 0.12) and (H * 0.10 <= y <= H * 0.24):
            area_ratio = cv2.contourArea(c) / float(bw * bh)
            if area_ratio > 0.75:
                id_candidates.append((x, y, bw, bh))

    # Deduplicate overlapping boxes (keep outer/largest per cluster)
    def dedup(boxes, x_tol=40):
        boxes.sort(key=lambda b: b[0])
        out = []
        for b in boxes:
            if out and abs(b[0] - out[-1][0]) < x_tol:
                if b[2] * b[3] > out[-1][2] * out[-1][3]:
                    out[-1] = b
            else:
                out.append(b)
        return out

    q_boxes = dedup(q_candidates, x_tol=int(W * 0.08))
    id_boxes = dedup(id_candidates, x_tol=int(W * 0.10))

    # Verified normalized fallback ratios for the FINAL 75Q (300M) sheet
    if len(q_boxes) != 5:
        q_boxes = [
            (int(W * 0.043), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.231), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.418), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.606), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.793), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
        ]
    if id_boxes:
        id_box = id_boxes[0]
    else:
        id_box = (int(W * 0.049), int(H * 0.136), int(W * 0.278), int(H * 0.194))

    return q_boxes, id_box


def evaluate_bubble_fill(ink_mask, cx, cy, radius=7, jitter=3):
    """
    Measures ink density strictly inside the interior disk of a bubble.
    Uses subtle micro-jitter so slight print/warp offsets always snap to the center.
    Also subtracts a tiny local edge safety margin so printed outlines don't fool it.
    """
    h, w = ink_mask.shape[:2]
    best_fill = 0.0
    for dx in (-jitter, 0, jitter):
        for dy in (-jitter, 0, jitter):
            px = int(round(cx + dx))
            py = int(round(cy + dy))
            x1 = max(0, px - radius)
            x2 = min(w, px + radius + 1)
            y1 = max(0, py - radius)
            y2 = min(h, py + radius + 1)
            patch = ink_mask[y1:y2, x1:x2]
            if patch.size == 0:
                continue
            mask = np.zeros(patch.shape, dtype=np.uint8)
            cv2.circle(mask, (px - x1, py - y1), radius, 255, -1)
            pixels = patch[mask == 255]
            if pixels.size > 0:
                ratio = float(np.count_nonzero(pixels == 255)) / float(pixels.size)
                if ratio > best_fill:
                    best_fill = ratio
    return best_fill


def find_row_circles_in_box(gray, box):
    """
    Detects printed circular bubble centers inside a question column box
    for ultra-high precision; falls back to calibrated linear grid if needed.
    """
    bx, by, bw, bh = box
    # Header row ("Q.No A B C D") occupies ~7.3% at top; Q.No label occupies ~21% at left
    inner_x1 = bx + int(bw * 0.21)
    inner_y1 = by + int(bh * 0.073)
    inner_x2 = bx + int(bw * 0.985)
    inner_y2 = by + int(bh * 0.988)

    iw = max(1, inner_x2 - inner_x1)
    ih = max(1, inner_y2 - inner_y1)

    # Calibrated uniform 15x4 grid centers inside the exact detected box
    row_centers_y = [inner_y1 + (r + 0.50) * (ih / 15.0) for r in range(15)]
    col_centers_x = [inner_x1 + (c + 0.49) * (iw / 4.0) for c in range(4)]

    # Micro-refinement: snap grid X/Y using median offsets of actual printed circle rings
    roi = gray[inner_y1:inner_y2, inner_x1:inner_x2]
    blur = cv2.GaussianBlur(roi, (5, 5), 0)
    circles = cv2.HoughCircles(
        blur,
        cv2.HOUGH_GRADIENT,
        dp=1.2,
        minDist=max(12, int(ih / 22)),
        param1=85,
        param2=16,
        minRadius=max(7, int(min(iw / 4.0, ih / 15.0) * 0.20)),
        maxRadius=max(14, int(min(iw / 4.0, ih / 15.0) * 0.44)),
    )

    if circles is not None and len(circles[0]) >= 20:
        pts = circles[0]
        dx_samples = []
        dy_samples = []
        for (cx, cy, _r) in pts:
            gx = inner_x1 + cx
            gy = inner_y1 + cy
            nearest_c = min(col_centers_x, key=lambda v: abs(v - gx))
            nearest_r = min(row_centers_y, key=lambda v: abs(v - gy))
            if abs(gx - nearest_c) < 14 and abs(gy - nearest_r) < 14:
                dx_samples.append(gx - nearest_c)
                dy_samples.append(gy - nearest_r)
        if len(dx_samples) >= 12:
            mdx = float(np.median(dx_samples))
            mdy = float(np.median(dy_samples))
            col_centers_x = [v + mdx for v in col_centers_x]
            row_centers_y = [v + mdy for v in row_centers_y]

    est_radius = max(7, int(min(iw / 4.0, ih / 15.0) * 0.27))
    return col_centers_x, row_centers_y, est_radius


def extract_student_id(gray, ink_mask, preview, id_box):
    """
    Extracts the 6 numeric digits from the FINAL 8-column STUDENT ID box
    (cols 0-1 are letter prefix, cols 2-7 are digits 0..9 top-to-bottom).
    Uses Hough-circle median snapping so every digit center is dead-on.
    """
    bx, by, bw, bh = id_box
    # Skip header ("STUDENT ID") + write-in square boxes (~31.2% at top of box)
    grid_y1 = by + int(bh * 0.312)
    grid_y2 = by + int(bh * 0.975)
    grid_x1 = bx + int(bw * 0.025)
    grid_x2 = bx + int(bw * 0.975)

    gw = max(1, grid_x2 - grid_x1)
    gh = max(1, grid_y2 - grid_y1)
    col_w = gw / 8.0
    row_h = gh / 10.0

    col_xs = [grid_x1 + (c + 0.50) * col_w for c in range(8)]
    row_ys = [grid_y1 + (r + 0.50) * row_h for r in range(10)]

    # Snap grid precisely to the actual printed digit bubble rings
    roi = gray[grid_y1:grid_y2, grid_x1:grid_x2]
    blur = cv2.GaussianBlur(roi, (3, 3), 0)
    circles = cv2.HoughCircles(
        blur,
        cv2.HOUGH_GRADIENT,
        dp=1.2,
        minDist=max(8, int(min(col_w, row_h) * 0.72)),
        param1=80,
        param2=14,
        minRadius=max(5, int(min(col_w, row_h) * 0.25)),
        maxRadius=max(10, int(min(col_w, row_h) * 0.48)),
    )
    if circles is not None and len(circles[0]) >= 25:
        dx_s, dy_s = [], []
        for (cx, cy, _r) in circles[0]:
            gx, gy = grid_x1 + cx, grid_y1 + cy
            nc = min(col_xs, key=lambda v: abs(v - gx))
            nr = min(row_ys, key=lambda v: abs(v - gy))
            if abs(gx - nc) < col_w * 0.45 and abs(gy - nr) < row_h * 0.45:
                dx_s.append(gx - nc)
                dy_s.append(gy - nr)
        if len(dx_s) >= 15:
            mdx = float(np.median(dx_s))
            mdy = float(np.median(dy_s))
            col_xs = [v + mdx for v in col_xs]
            row_ys = [v + mdy for v in row_ys]

    roi_r = max(5, int(min(col_w, row_h) * 0.27))

    # Draw subtle alignment dots for reference & read rightmost 6 columns (digits 0..9)
    digits = []
    for c_idx in range(2, 8):
        cx = col_xs[c_idx]
        scores = []
        for digit in range(10):
            cy = row_ys[digit]
            # Evaluate BOTH binary ink ratio AND dark grayscale darkness (better for blue/faint pen!)
            fill = evaluate_bubble_fill(ink_mask, cx, cy, radius=roi_r, jitter=2)
            # Local grayscale darkness inside bubble center (0=black ink, 255=white paper)
            px, py = int(round(cx)), int(round(cy))
            y1, y2 = max(0, py - roi_r), min(gray.shape[0], py + roi_r + 1)
            x1, x2 = max(0, px - roi_r), min(gray.shape[1], px + roi_r + 1)
            patch_g = gray[y1:y2, x1:x2]
            dark_score = (255.0 - float(np.mean(patch_g))) / 255.0 if patch_g.size > 0 else 0.0
            combined = 0.60 * fill + 0.40 * dark_score
            scores.append((combined, fill, dark_score, str(digit), px, py))
        scores.sort(key=lambda s: s[0], reverse=True)
        top_comb, top_fill, top_dark, top_digit, top_cx, top_cy = scores[0]
        second_comb = scores[1][0]
        if (top_comb >= 0.34 and (top_comb - second_comb >= 0.09)) or top_fill >= 0.50:
            digits.append(top_digit)
            cv2.circle(preview, (top_cx, top_cy), roi_r + 4, (230, 180, 0), 2)
        else:
            digits.append("X")

    digits_only = "".join([d for d in digits if d != "X"])
    if len(digits_only) == 6:
        return f"JY{digits_only[:2]}-{digits_only[2:]}"
    return digits_only if len(digits_only) >= 3 else "UNKNOWN"


def process_omr(image_path, answer_key=None, positive_marks=4, negative_marks=0):
    try:
        if answer_key is None:
            answer_key = {}

        image = cv2.imread(image_path)
        if image is None:
            return {"error": f"Could not read image from {image_path}"}

        # 1. Perspective warp using 4 solid black corner squares
        aligned, used_corners = align_omr_sheet(image)
        gray = cv2.cvtColor(aligned, cv2.COLOR_BGR2GRAY) if len(aligned.shape) == 3 else aligned.copy()
        ink_mask = build_ink_mask(gray)

        # Readable annotated proof image (keeps original crisp sheet + glowing overlays)
        preview = aligned.copy() if len(aligned.shape) == 3 else cv2.cvtColor(aligned, cv2.COLOR_GRAY2BGR)

        # 2. Auto-detect the 5 question column boxes & the STUDENT ID box
        q_boxes, id_box = find_grid_boxes(gray)

        # Draw subtle blue alignment guides around detected boxes
        for (bx, by, bw, bh) in q_boxes:
            cv2.rectangle(preview, (bx, by), (bx + bw, by + bh), (200, 160, 100), 1)
        cv2.rectangle(preview, (id_box[0], id_box[1]), (id_box[0] + id_box[2], id_box[1] + id_box[3]), (230, 180, 0), 2)

        # 3. Extract 6-digit numeric Student ID (formatted as JY26-9023 when all 6 digits found)
        student_id_str = extract_student_id(gray, ink_mask, preview, id_box)

        # 4. Evaluate all 75 MCQs (5 columns x 15 rows)
        options = ["A", "B", "C", "D"]
        detected_answers = {}
        ambiguous_questions = []
        correct_count = 0
        wrong_count = 0
        unattempted_count = 0
        multiple_count = 0

        maths_marks = 0
        physics_marks = 0
        chemistry_marks = 0

        for block_idx, box in enumerate(q_boxes):
            col_xs, row_ys, est_r = find_row_circles_in_box(gray, box)
            block_start_q = block_idx * 15 + 1

            for row_idx in range(15):
                q_num = block_start_q + row_idx
                q_str = str(q_num)
                ry = row_ys[row_idx]

                opt_scores = []
                for opt_idx, opt_char in enumerate(options):
                    ox = col_xs[opt_idx]
                    fill = evaluate_bubble_fill(ink_mask, ox, ry, radius=est_r, jitter=3)
                    opt_scores.append({
                        "option": opt_char,
                        "cx": int(round(ox)),
                        "cy": int(round(ry)),
                        "fill": fill,
                    })

                filled = [o for o in opt_scores if o["fill"] >= 0.45]
                sorted_opts = sorted(opt_scores, key=lambda o: o["fill"], reverse=True)
                top = sorted_opts[0]
                second = sorted_opts[1]

                chosen_option = "-"
                chosen_pt = None

                if len(filled) >= 2 and second["fill"] >= 0.48:
                    # Double-mark invalid
                    chosen_option = "MULTIPLE"
                    multiple_count += 1
                    ambiguous_questions.append(q_num)
                    for o in filled:
                        cv2.circle(preview, (o["cx"], o["cy"]), est_r + 5, (0, 165, 255), 3)
                elif (top["fill"] >= 0.42 and (top["fill"] - second["fill"] >= 0.14)) or top["fill"] >= 0.58:
                    chosen_option = top["option"]
                    chosen_pt = (top["cx"], top["cy"])
                elif 0.30 <= top["fill"] < 0.42:
                    # Doubtful light pencil/pen mark -> flag for teacher review
                    ambiguous_questions.append(q_num)
                    cv2.circle(preview, (top["cx"], top["cy"]), est_r + 5, (0, 190, 255), 2)

                detected_answers[q_str] = chosen_option

                correct_ans = str(answer_key.get(q_str, "")).strip().upper()
                q_mark = 0

                if correct_ans in options:
                    corr_idx = options.index(correct_ans)
                    corr_pt = (opt_scores[corr_idx]["cx"], opt_scores[corr_idx]["cy"])
                    if chosen_option == correct_ans:
                        q_mark = positive_marks
                        correct_count += 1
                        cv2.circle(preview, chosen_pt, est_r + 5, (0, 180, 0), 3)
                    elif chosen_option in options:
                        q_mark = -negative_marks if negative_marks else 0
                        wrong_count += 1
                        cv2.circle(preview, chosen_pt, est_r + 5, (0, 0, 225), 3)
                        cv2.circle(preview, corr_pt, est_r + 4, (0, 180, 0), 2)
                    elif chosen_option == "MULTIPLE":
                        q_mark = -negative_marks if negative_marks else 0
                        cv2.circle(preview, corr_pt, est_r + 4, (0, 180, 0), 2)
                    else:
                        unattempted_count += 1
                        cv2.circle(preview, corr_pt, est_r + 3, (140, 140, 140), 1)
                elif chosen_pt is not None:
                    cv2.circle(preview, chosen_pt, est_r + 5, (230, 180, 0), 2)

                if q_num <= 25:
                    maths_marks += q_mark
                elif q_num <= 50:
                    physics_marks += q_mark
                else:
                    chemistry_marks += q_mark

        total_marks = maths_marks + physics_marks + chemistry_marks

        # Crisp status banner at top-right corner of proof image
        badge = f"ID:{student_id_str}  TOTAL:{total_marks}  C:{correct_count} W:{wrong_count}"
        cv2.rectangle(preview, (PAGE_WIDTH - 485, 8), (PAGE_WIDTH - 12, 42), (15, 23, 42), -1)
        cv2.putText(preview, badge, (PAGE_WIDTH - 472, 31), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (110, 231, 183), 2, cv2.LINE_AA)

        _, buffer = cv2.imencode(".jpg", preview, [cv2.IMWRITE_JPEG_QUALITY, 84])
        processed_b64 = base64.b64encode(buffer).decode("utf-8")

        return {
            "success": True,
            "corner_aligned": used_corners,
            "student_id": student_id_str,
            "processed_image": processed_b64,
            "answers": detected_answers,
            "ambiguous_questions": ambiguous_questions,
            "total_questions": 75,
            "correct": correct_count,
            "wrong": wrong_count,
            "multiple": multiple_count,
            "unattempted": unattempted_count,
            "marks": {
                "maths": maths_marks,
                "physics": physics_marks,
                "chemistry": chemistry_marks,
                "total": total_marks,
            },
        }

    except Exception as e:
        return {"error": str(e)}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python omr_scanner.py <image_path> [answer_key_json_or_file]"}))
        sys.exit(1)

    img_file = sys.argv[1]
    key_dict = {}

    if len(sys.argv) >= 3:
        arg = sys.argv[2]
        if os.path.isfile(arg):
            try:
                with open(arg, "r", encoding="utf-8") as f:
                    key_dict = json.load(f)
            except Exception:
                key_dict = {}
        else:
            try:
                key_dict = json.loads(arg)
            except Exception:
                key_dict = {}

    res = process_omr(img_file, key_dict)
    print(json.dumps(res))
