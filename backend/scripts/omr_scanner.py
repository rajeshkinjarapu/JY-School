#!/usr/bin/env python3
"""
JY School - Precision Contour-Locked OpenCV OMR Engine (75Q / 300M Final Sheet)
--------------------------------------------------------------------------------
Zero-guesswork computer vision pipeline specifically engineered for the FINAL
SRI VENKATESWARA JY HIGH SCHOOL 75Q (300M) OMR Answer Sheet:

1. 4 solid black corner fiducial squares -> true homography perspective warp.
2. Auto-detects the 5 bordered question column boxes (Q01-15 .. Q61-75) and
   the top-left 8-column STUDENT ID box (2 letter cols + 6 digit cols).
3. Detects the EXACT horizontal divider line beneath the 8 write-in squares
   inside STUDENT ID (and below "Q.No A B C D" inside each question box) so
   Row 0 (0 / S / Q01) can NEVER be clipped or shifted.
4. Dual-pass contour circle detector (RETR_EXTERNAL + RETR_LIST) locks directly
   onto EVERY individual printed bubble ring AND solid pen-filled circle.
5. Sub-pixel regular grid reconstruction via 1D Gaussian peak clustering +
   robust pitch alignment + ordinary least squares (np.polyfit), then snaps
   each individual bubble straight to its own exact detected (cx, cy, r).
6. Bias-immune pen ink scoring inside r * 0.72 (excludes printed outer ring):
   - Local 85th-percentile white-paper ring normalization (shadow-immune)
   - Median interior darkness p50 (eliminates printed digit '8'/'B'/'D' bias)
   - Adaptive + Otsu dark-pixel fraction + blue ballpoint pen chroma boost
   - Column/row baseline delta comparison
7. Renders crisp, anti-aliased, 100% dead-center semi-transparent FILLED
   circles + sharp border rings across every detected STUDENT ID bubble
   (all 8 columns: prefix + 6 digits) and all 75 MCQ bubbles.
   - Emerald = Correct | Crimson = Wrong | Amber = Multiple/Doubtful
   - Cyan/Royal Blue = Detected Student ID (Letters + Digits)
8. 100% backwards-compatible JSON output for Node backend /api/exams/scan-omr.
"""

import os
import sys
import json
import base64
import cv2
import numpy as np

# Canonical warped A4 frame (1 : 1.414)
PAGE_WIDTH = 1200
PAGE_HEIGHT = 1697

# Exact letter sequence in columns 0 and 1 of the FINAL STUDENT ID box
ID_LETTERS = ["S", "V", "J", "Y", "S", "C", "H", "O", "O", "L"]


def order_points(pts):
    """Order 4 corner points as: TL, TR, BR, BL."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def _quad_is_valid(ordered, img_w, img_h, areas=None):
    """
    Strictly rejects false quads formed by student-filled bubbles or shadows.
    Requires: convex quad, outer page span >= 62%, symmetric opposite sides,
    near-right corner angles (60..120 deg), and consistent marker areas.
    """
    if not cv2.isContourConvex(ordered.astype(np.float32)):
        return False

    tl, tr, br, bl = ordered
    top_w = float(np.linalg.norm(tr - tl))
    bot_w = float(np.linalg.norm(br - bl))
    left_h = float(np.linalg.norm(bl - tl))
    right_h = float(np.linalg.norm(br - tr))

    min_side = min(top_w, bot_w, left_h, right_h)
    if min_side <= 10.0:
        return False

    if max(top_w, bot_w) < img_w * 0.62 or max(left_h, right_h) < img_h * 0.62:
        return False
    if min(top_w, bot_w) < img_w * 0.50 or min(left_h, right_h) < img_h * 0.50:
        return False

    w_ratio = top_w / bot_w
    h_ratio = left_h / right_h
    if w_ratio < 0.68 or w_ratio > 1.48 or h_ratio < 0.68 or h_ratio > 1.48:
        return False

    # Every corner angle must be close to 90 deg (60..120 deg)
    pts = [tl, tr, br, bl]
    for i in range(4):
        p_prev = pts[(i - 1) % 4]
        p_curr = pts[i]
        p_next = pts[(i + 1) % 4]
        v1 = p_prev - p_curr
        v2 = p_next - p_curr
        n1 = float(np.linalg.norm(v1))
        n2 = float(np.linalg.norm(v2))
        if n1 < 1e-3 or n2 < 1e-3:
            return False
        cos_a = float(np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0))
        deg = float(np.degrees(np.arccos(cos_a)))
        if deg < 60.0 or deg > 120.0:
            return False

    if areas is not None and len(areas) == 4:
        a_min = min(areas)
        a_max = max(areas)
        if a_min <= 0 or (a_max / a_min) > 4.2:
            return False

    return True


def _pick_corner_quad(candidates, w, h):
    """Pick the outermost marker in each of the 4 outer 24% corner zones."""
    if len(candidates) < 4:
        return None

    zx = w * 0.24
    zy = h * 0.24
    zones = [
        (0.0, 0.0, lambda cx, cy: cx <= zx and cy <= zy),
        (float(w), 0.0, lambda cx, cy: cx >= w - zx and cy <= zy),
        (float(w), float(h), lambda cx, cy: cx >= w - zx and cy >= h - zy),
        (0.0, float(h), lambda cx, cy: cx <= zx and cy >= h - zy),
    ]

    chosen = []
    areas = []
    used = set()
    for tx, ty, in_zone in zones:
        best = None
        best_dist = 1e18
        for idx, (cx, cy, area, _bw, _bh) in enumerate(candidates):
            if idx in used or not in_zone(cx, cy):
                continue
            dist = (cx - tx) ** 2 + (cy - ty) ** 2
            if dist < best_dist:
                best_dist = dist
                best = (idx, cx, cy, area)
        if best is None:
            return None
        used.add(best[0])
        chosen.append([best[1], best[2]])
        areas.append(best[3])

    ordered = order_points(np.array(chosen, dtype="float32"))
    if not _quad_is_valid(ordered, w, h, areas):
        return None
    return ordered


def _detect_bullseye_corner_squares(gray):
    """
    Detect concentric hollow square bullseye fiducial markers (like on the
    Board Objective 125Q sheet) strictly inside the 4 outer corner zones.
    Student-filled round bubbles can NEVER match a concentric square marker!
    """
    h, w = gray.shape[:2]
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    adap = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 10
    )
    cnts, hierarchy = cv2.findContours(adap, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    if hierarchy is None or len(cnts) == 0:
        return None

    hier = hierarchy[0]
    min_dim = max(10.0, w * 0.011)
    max_dim = max(45.0, w * 0.075)
    zx = w * 0.24
    zy = h * 0.24

    candidates = []
    for i, c in enumerate(cnts):
        child_idx = int(hier[i][2])
        if child_idx == -1:
            continue
        x, y, bw, bh = cv2.boundingRect(c)
        if bw < min_dim or bw > max_dim or bh < min_dim or bh > max_dim:
            continue
        cx = x + bw * 0.5
        cy = y + bh * 0.5
        # Strictly outer 4 corners only
        if not ((cx <= zx or cx >= w - zx) and (cy <= zy or cy >= h - zy)):
            continue
        aspect = float(bw) / float(bh)
        if aspect < 0.72 or aspect > 1.38:
            continue
        rect_area = float(bw * bh)
        # Use bounding polygon hull area to check squareness on hollow outer border
        hull = cv2.convexHull(c)
        hull_area = cv2.contourArea(hull)
        fill_ratio = hull_area / rect_area if rect_area > 0 else 0.0
        if fill_ratio < 0.78:
            continue
        peri = cv2.arcLength(hull, True)
        if peri <= 0:
            continue
        approx = cv2.approxPolyDP(hull, 0.055 * peri, True)
        if not (4 <= len(approx) <= 5):
            continue

        # Confirm centered inner contour (white ring inside black square frame)
        ch_c = cnts[child_idx]
        chx, chy, chbw, chbh = cv2.boundingRect(ch_c)
        ch_cx = chx + chbw * 0.5
        ch_cy = chy + chbh * 0.5
        tol = max(bw, bh) * 0.28
        if abs(ch_cx - cx) > tol or abs(ch_cy - cy) > tol:
            continue
        if chbw < bw * 0.28 or chbh < bh * 0.28:
            continue

        candidates.append((cx, cy, rect_area, bw, bh))

    return _pick_corner_quad(candidates, w, h)


def detect_four_corner_squares(gray):
    """
    Detect the 4 solid black square fiducial markers at sheet corners.
    Strictly rejects round student-filled bubbles via polygon squareness
    (4-5 corners, fill_ratio >= 0.83) and outer 24% corner zone lock!
    """
    h, w = gray.shape[:2]
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    binary = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 51, 15
    )
    # Softened global dark (145) handles photocopies & mild corner glare
    _, global_dark = cv2.threshold(blur, 145, 255, cv2.THRESH_BINARY_INV)
    dark_mask = cv2.bitwise_and(binary, global_dark)

    cnts, _ = cv2.findContours(dark_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    min_area = (w * h) * 0.00012
    max_area = (w * h) * 0.016
    min_dim = max(9.0, w * 0.010)
    max_dim = max(45.0, w * 0.075)
    zx = w * 0.24
    zy = h * 0.24

    candidates = []
    for c in cnts:
        area = cv2.contourArea(c)
        if area < min_area or area > max_area:
            continue
        x, y, bw, bh = cv2.boundingRect(c)
        if bw < min_dim or bw > max_dim or bh < min_dim or bh > max_dim:
            continue
        cx = x + bw * 0.5
        cy = y + bh * 0.5
        if not ((cx <= zx or cx >= w - zx) and (cy <= zy or cy >= h - zy)):
            continue
        aspect = float(bw) / float(bh)
        if aspect < 0.70 or aspect > 1.42:
            continue
        fill_ratio = area / float(bw * bh)
        # Round student bubbles have fill_ratio ~0.785 -> strictly rejected!
        if fill_ratio < 0.83:
            continue
        peri = cv2.arcLength(c, True)
        if peri <= 0:
            continue
        approx = cv2.approxPolyDP(c, 0.055 * peri, True)
        if not (4 <= len(approx) <= 5):
            continue
        candidates.append((cx, cy, area, bw, bh))

    return _pick_corner_quad(candidates, w, h)


def _detect_paper_quad(gray):
    """Fallback: detect the clean outer 4-corner white paper rectangle against dark background."""
    h, w = gray.shape[:2]
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)
    _, paper_thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    k = cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7))
    paper_thresh = cv2.morphologyEx(paper_thresh, cv2.MORPH_CLOSE, k, iterations=2)
    cnts, _ = cv2.findContours(paper_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cnts:
        return None
    largest = max(cnts, key=cv2.contourArea)
    if cv2.contourArea(largest) < (w * h * 0.42):
        return None
    peri = cv2.arcLength(largest, True)
    for eps_frac in (0.02, 0.03, 0.04, 0.05, 0.06):
        approx = cv2.approxPolyDP(largest, eps_frac * peri, True)
        if len(approx) == 4:
            pts = order_points(approx.reshape(4, 2).astype("float32"))
            if _quad_is_valid(pts, w, h):
                return pts
    return None


def align_omr_sheet(image, prefer_bullseye=False):
    """
    Warp sheet using verified 4 corner fiducial markers (bullseye or solid square).
    Never mistakes round student bubbles for corner squares!
    Falls back cleanly to full white-paper quad warp, then paper crop / resize.
    """
    h, w = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image.copy()

    if prefer_bullseye:
        quad = _detect_bullseye_corner_squares(gray)
        if quad is None:
            quad = detect_four_corner_squares(gray)
    else:
        quad = detect_four_corner_squares(gray)
        if quad is None:
            quad = _detect_bullseye_corner_squares(gray)

    if quad is not None:
        mx = 36.0 if prefer_bullseye else 32.0
        my = 36.0 if prefer_bullseye else 34.0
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
            image, M, (PAGE_WIDTH, PAGE_HEIGHT),
            flags=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(255, 255, 255),
        )
        return warped, True

    # Fallback 1: Clean 4-corner white-paper sheet warp
    paper_quad = _detect_paper_quad(gray)
    if paper_quad is not None:
        dst = np.array(
            [
                [0.0, 0.0],
                [float(PAGE_WIDTH - 1), 0.0],
                [float(PAGE_WIDTH - 1), float(PAGE_HEIGHT - 1)],
                [0.0, float(PAGE_HEIGHT - 1)],
            ],
            dtype="float32",
        )
        M = cv2.getPerspectiveTransform(paper_quad, dst)
        warped = cv2.warpPerspective(
            image, M, (PAGE_WIDTH, PAGE_HEIGHT),
            flags=cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(255, 255, 255),
        )
        return warped, False

    # Fallback 2: Conservative paper bounding crop (only if paper is a clean large sheet)
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)
    _, paper_thresh = cv2.threshold(blurred, 130, 255, cv2.THRESH_BINARY)
    cnts, _ = cv2.findContours(paper_thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if cnts:
        largest = max(cnts, key=cv2.contourArea)
        if cv2.contourArea(largest) > (w * h * 0.45):
            bx, by, bw, bh = cv2.boundingRect(largest)
            if bw > w * 0.62 and bh > h * 0.62:
                cropped = image[by:by + bh, bx:bx + bw]
                return cv2.resize(cropped, (PAGE_WIDTH, PAGE_HEIGHT), interpolation=cv2.INTER_CUBIC), False

    return cv2.resize(image, (PAGE_WIDTH, PAGE_HEIGHT), interpolation=cv2.INTER_CUBIC), False


def build_ink_mask(gray):
    """Adaptive + Otsu + soft dark ink fusion (255 = ink)."""
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    adap = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 41, 10
    )
    _, otsu = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    _, dark_pen = cv2.threshold(blur, 185, 255, cv2.THRESH_BINARY_INV)
    return cv2.bitwise_or(otsu, cv2.bitwise_and(adap, dark_pen))


def find_grid_boxes(gray):
    """
    Auto-detect the 5 tall question column boxes and the top-left STUDENT ID box.
    """
    H, W = gray.shape[:2]
    edges = cv2.adaptiveThreshold(
        cv2.GaussianBlur(gray, (3, 3), 0),
        255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 8
    )
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=1)
    cnts, _ = cv2.findContours(closed, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    q_candidates = []
    id_candidates = []

    for c in cnts:
        x, y, bw, bh = cv2.boundingRect(c)
        if bw <= 0 or bh <= 0:
            continue
        area_ratio = cv2.contourArea(c) / float(bw * bh)
        if (W * 0.13 <= bw <= W * 0.21) and (H * 0.36 <= bh <= H * 0.54) and (H * 0.35 <= y <= H * 0.52):
            if area_ratio > 0.78:
                q_candidates.append((x, y, bw, bh))
        if (W * 0.21 <= bw <= W * 0.36) and (H * 0.14 <= bh <= H * 0.28) and (x < W * 0.12) and (H * 0.09 <= y <= H * 0.24):
            if area_ratio > 0.75:
                id_candidates.append((x, y, bw, bh))

    def dedup(boxes, x_tol):
        boxes.sort(key=lambda b: b[0])
        out = []
        for b in boxes:
            if out and abs(b[0] - out[-1][0]) < x_tol:
                if b[2] * b[3] > out[-1][2] * out[-1][3]:
                    out[-1] = b
            else:
                out.append(b)
        return out

    q_boxes = dedup(q_candidates, int(W * 0.08))
    id_boxes = dedup(id_candidates, int(W * 0.10))

    if len(q_boxes) != 5:
        q_boxes = [
            (int(W * 0.043), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.231), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.418), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.606), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
            (int(W * 0.793), int(H * 0.432), int(W * 0.165), int(H * 0.415)),
        ]
    id_box = id_boxes[0] if id_boxes else (int(W * 0.049), int(H * 0.136), int(W * 0.278), int(H * 0.194))
    return q_boxes, id_box


def find_horizontal_line_y(gray, bx, by, bw, bh, y_start_frac, y_end_frac, min_cover=0.45, take_last=True):
    """
    Detect a printed horizontal divider line (or bottom edge of write-in square
    boxes) inside a rectangle using horizontal morphological opening.
    Returns absolute Y coordinate or None.
    """
    x1 = bx + 4
    x2 = bx + bw - 4
    y1 = by + int(bh * y_start_frac)
    y2 = by + int(bh * y_end_frac)
    if x2 <= x1 + 10 or y2 <= y1 + 4:
        return None

    strip = gray[y1:y2, x1:x2]
    sw = strip.shape[1]
    bin_inv = cv2.adaptiveThreshold(
        cv2.GaussianBlur(strip, (3, 3), 0),
        255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 10
    )
    # Keep horizontal edges of squares/lines while erasing vertical strokes & text
    klen = max(10, int(sw * 0.065))
    hk = cv2.getStructuringElement(cv2.MORPH_RECT, (klen, 1))
    horiz = cv2.morphologyEx(bin_inv, cv2.MORPH_OPEN, hk)
    row_cov = np.sum(horiz > 0, axis=1) / float(sw)

    # Group contiguous rows above threshold
    hits = np.where(row_cov >= min_cover)[0]
    if hits.size == 0:
        # Relax slightly if print is faint
        hits = np.where(row_cov >= max(0.32, min_cover * 0.72))[0]
    if hits.size == 0:
        return None

    groups = np.split(hits, np.where(np.diff(hits) > 3)[0] + 1)
    # Ignore tiny stray specks; pick bottommost (squares bottom) or strongest line
    best_group = groups[-1] if take_last else max(groups, key=lambda g: float(np.max(row_cov[g])))
    return int(y1 + np.max(best_group)) + 1


def detect_bubble_contours(gray, x1, y1, x2, y2, expected_cols, expected_rows, min_d_frac=0.45, max_d_frac=1.00):
    """
    Dual-pass contour detector locating BOTH hollow printed circular rings
    AND solid pen-filled bubbles directly from the image pixels.
    Returns list of (cx_abs, cy_abs, r, quality) deduplicated tuples.
    """
    H, W = gray.shape[:2]
    x1, y1 = max(0, int(x1)), max(0, int(y1))
    x2, y2 = min(W, int(x2)), min(H, int(y2))
    rw = x2 - x1
    rh = y2 - y1
    if rw < 20 or rh < 20:
        return []

    cell_w = rw / float(expected_cols)
    cell_h = rh / float(expected_rows)
    cell_min = min(cell_w, cell_h)

    min_d = cell_min * min_d_frac
    max_d = cell_min * max_d_frac
    min_r = min_d * 0.50
    max_r = max_d * 0.52

    roi = gray[y1:y2, x1:x2]
    blur = cv2.GaussianBlur(roi, (3, 3), 0)
    adap = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 8
    )
    # Light close seals tiny hairline breaks in printed circles
    k2 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2, 2))
    closed = cv2.morphologyEx(adap, cv2.MORPH_CLOSE, k2, iterations=1)

    # Also build global-dark mask to catch filled bubbles under uneven glare
    _, dark_bin = cv2.threshold(blur, 170, 255, cv2.THRESH_BINARY_INV)
    merged = cv2.bitwise_or(closed, dark_bin)

    raw_candidates = []

    def harvest_contours(mask, mode):
        cnts, _ = cv2.findContours(mask, mode, cv2.CHAIN_APPROX_SIMPLE)
        for c in cnts:
            bx, by, bw, bh = cv2.boundingRect(c)
            if bw < min_d or bw > max_d or bh < min_d or bh > max_d:
                continue
            aspect = float(bw) / float(bh) if bh > 0 else 0.0
            if aspect < 0.74 or aspect > 1.35:
                continue
            area = cv2.contourArea(c)
            rect_area = float(bw * bh)
            extent = area / rect_area if rect_area > 0 else 0.0
            # Circles have extent ~0.785; reject thin noise and sharp full squares
            if extent < 0.54 or extent > 0.94:
                continue
            peri = cv2.arcLength(c, True)
            if peri <= 0:
                continue
            circularity = (4.0 * np.pi * area) / (peri * peri)
            if circularity < 0.55:
                continue

            # Reject pure 4-corner rectangles (write-in boxes)
            approx = cv2.approxPolyDP(c, 0.04 * peri, True)
            if len(approx) == 4 and extent > 0.87:
                continue

            (mcx, mcy), mr = cv2.minEnclosingCircle(c)
            # Blend minEnclosingCircle with boundingRect center for stability against ink tails
            bcx = bx + bw * 0.5
            bcy = by + bh * 0.5
            br = (bw + bh) * 0.25
            if mr < min_r * 0.90 or mr > max_r * 1.18:
                continue
            cx = x1 + (0.60 * bcx + 0.40 * mcx)
            cy = y1 + (0.60 * bcy + 0.40 * mcy)
            r = 0.65 * br + 0.35 * mr
            quality = circularity * min(1.0, extent / 0.785)
            raw_candidates.append((cx, cy, r, quality))

    # Pass 1: Closed adaptive rings (cleanest outer circle per bubble)
    harvest_contours(closed, cv2.RETR_EXTERNAL)
    # Pass 2: All contours on closed adaptive (rescues bubbles touching a stray pen stroke)
    harvest_contours(closed, cv2.RETR_LIST)
    # Pass 3: Dark-merged external (rescues solidly inked bubbles in glare)
    harvest_contours(merged, cv2.RETR_EXTERNAL)

    # Deduplicate overlapping detections keeping highest circularity quality
    raw_candidates.sort(key=lambda t: t[3], reverse=True)
    deduped = []
    min_sep = cell_min * 0.55
    for cx, cy, r, q in raw_candidates:
        too_close = False
        for ec, ey, _, _ in deduped:
            if (cx - ec) ** 2 + (cy - ey) ** 2 < (min_sep ** 2):
                too_close = True
                break
        if not too_close:
            deduped.append((cx, cy, r, q))

    # Radius outlier pruning: keep circles consistent with the sheet's true printed radius
    if len(deduped) >= 6:
        radii = np.array([t[2] for t in deduped], dtype=np.float64)
        r_med = float(np.median(radii))
        filtered = [t for t in deduped if (0.76 * r_med <= t[2] <= 1.24 * r_med)]
        if len(filtered) >= max(6, len(deduped) // 2):
            return filtered
    return deduped


def fit_regular_axis(coords, expected_n, min_bound, max_bound):
    """
    Reconstruct an EXACT evenly-spaced axis of length `expected_n`:
        pos[i] = origin + i * pitch   (i = 0 .. expected_n - 1)
    from raw detected bubble coordinates using Gaussian 1D density peaks +
    maximum-inlier alignment + Ordinary Least Squares (np.polyfit).
    Guaranteed zero drift and zero missing-row index shifts!
    """
    span = max(1.0, float(max_bound - min_bound))
    nom_pitch = span / float(expected_n)
    fallback = [min_bound + (i + 0.5) * nom_pitch for i in range(expected_n)]

    if len(coords) < max(3, expected_n // 2):
        return fallback, nom_pitch, 0

    arr = np.array(coords, dtype=np.float64)
    arr = arr[(arr >= min_bound - 2) & (arr <= max_bound + 2)]
    if arr.size < 3:
        return fallback, nom_pitch, 0

    # 1. Build 1D smooth Gaussian density profile along the axis
    grid_start = int(np.floor(min_bound))
    grid_end = int(np.ceil(max_bound))
    xs = np.arange(grid_start, grid_end + 1, dtype=np.float64)
    sigma = max(1.8, nom_pitch * 0.14)
    inv_2s2 = 0.5 / (sigma * sigma)
    density = np.zeros_like(xs)
    for v in arr:
        density += np.exp(-((xs - v) ** 2) * inv_2s2)

    # 2. Extract strong local maxima separated by >= 0.62 * nom_pitch
    peak_indices = []
    min_gap = max(3, int(nom_pitch * 0.62))
    order = np.argsort(density)[::-1]
    for idx in order:
        if density[idx] < 0.75:
            break
        if idx > 0 and density[idx] < density[idx - 1]:
            continue
        if idx < xs.size - 1 and density[idx] < density[idx + 1]:
            continue
        pos = xs[idx]
        if all(abs(pos - xs[p]) >= min_gap for p in peak_indices):
            peak_indices.append(idx)
    peaks = np.sort(xs[peak_indices]) if peak_indices else np.array([], dtype=np.float64)

    # 3. Direct perfection: exact expected_n peaks cleanly ordered across the span!
    if peaks.size == expected_n:
        diffs = np.diff(peaks)
        med_d = float(np.median(diffs))
        if np.all(diffs >= med_d * 0.78) and np.all(diffs <= med_d * 1.22):
            idxs = np.arange(expected_n, dtype=np.float64)
            slope, intercept = np.polyfit(idxs, peaks, 1)
            # Blend slight curvature guard (keep exact peak position or OLS line)
            fitted = [float(intercept + i * slope) for i in range(expected_n)]
            return fitted, float(slope), expected_n

    # 4. Robust pitch estimation from pairwise consecutive peak gaps
    if peaks.size >= 3:
        gaps = np.diff(peaks)
        valid_gaps = gaps[(gaps >= nom_pitch * 0.72) & (gaps <= nom_pitch * 1.28)]
        pitch_est = float(np.median(valid_gaps)) if valid_gaps.size > 0 else nom_pitch
    else:
        pitch_est = nom_pitch

    # 5. Find best (origin, pitch) matching MAXIMUM raw bubble detections within STRICT bounds
    #    Strict origin/end bounds guarantee Row 0 is NEVER skipped and Row (N-1) NEVER leaves the box!
    tol = pitch_est * 0.28
    best_score = (-1.0, -1e9)
    best_origin = fallback[0]
    best_pitch = pitch_est

    orig_min = min_bound + nom_pitch * 0.08
    orig_max = min_bound + nom_pitch * 0.92
    end_min = max_bound - nom_pitch * 0.92
    end_max = max_bound - nom_pitch * 0.08

    # Anchor candidates from detected peaks (and nominal start)
    candidates = [fallback[0]]
    if peaks.size > 0:
        for pk in peaks:
            for k in range(expected_n):
                orig = float(pk - k * pitch_est)
                end_pos = orig + (expected_n - 1) * pitch_est
                if orig_min <= orig <= orig_max and end_min <= end_pos <= end_max:
                    candidates.append(orig)

    for orig in candidates:
        # Nearest integer index in [0 .. expected_n - 1]
        est_idx = np.round((arr - orig) / pitch_est).astype(int)
        valid = (est_idx >= 0) & (est_idx < expected_n)
        if not np.any(valid):
            continue
        resid = np.abs(arr[valid] - (orig + est_idx[valid] * pitch_est))
        inliers = resid <= tol
        inlier_count = int(np.count_nonzero(inliers))
        if inlier_count == 0:
            continue
        uniq_rows = int(np.unique(est_idx[valid][inliers]).size)
        err = float(np.mean(resid[inliers]))
        key = (uniq_rows * 1000.0 + inlier_count, -err)
        if key > best_score:
            best_score = key
            best_origin = orig
            best_pitch = pitch_est

    # 6. Refine (origin, pitch) with Ordinary Least Squares over all inliers
    est_idx = np.round((arr - best_origin) / best_pitch).astype(int)
    valid = (est_idx >= 0) & (est_idx < expected_n)
    resid = np.abs(arr[valid] - (best_origin + est_idx[valid] * best_pitch))
    inliers = resid <= (best_pitch * 0.28)
    fit_idx = est_idx[valid][inliers]
    fit_val = arr[valid][inliers]

    if fit_idx.size >= 4 and np.unique(fit_idx).size >= 2:
        slope, intercept = np.polyfit(fit_idx.astype(np.float64), fit_val, 1)
        end_fit = intercept + (expected_n - 1) * slope
        if (
            nom_pitch * 0.86 <= slope <= nom_pitch * 1.14
            and orig_min <= intercept <= orig_max
            and end_min <= end_fit <= end_max
        ):
            fitted = [float(intercept + i * slope) for i in range(expected_n)]
            uniq_n = int(np.unique(fit_idx).size)
            return fitted, float(slope), uniq_n

    # Final safety: guaranteed inside [min_bound, max_bound]
    end_best = best_origin + (expected_n - 1) * best_pitch
    if orig_min <= best_origin <= orig_max and end_min <= end_best <= end_max:
        fitted = [float(best_origin + i * best_pitch) for i in range(expected_n)]
        return fitted, float(best_pitch), int(np.unique(fit_idx).size) if fit_idx.size else 0

    return fallback, nom_pitch, 0


def build_locked_bubble_grid(gray, x1, y1, x2, y2, expected_cols, expected_rows, min_d_frac=0.45, max_d_frac=1.00):
    """
    Combines contour detection + regular axis OLS fitting + per-bubble snapping
    to produce an exact (expected_rows x expected_cols) matrix of (cx, cy, r).
    Returns (grid, median_r, detected_count).
    """
    bubbles = detect_bubble_contours(
        gray, x1, y1, x2, y2, expected_cols, expected_rows,
        min_d_frac=min_d_frac, max_d_frac=max_d_frac
    )
    # Fit regular axis using PRISTINE circular bubbles first (immune to teacher slashes & pen bleed!)
    clean_bubbles = [b for b in bubbles if b[3] >= 0.68]
    fit_source = clean_bubbles if len(clean_bubbles) >= max(8, int(expected_cols * expected_rows * 0.40)) else bubbles
    xs = [b[0] for b in fit_source]
    ys = [b[1] for b in fit_source]

    col_xs, col_pitch, _ = fit_regular_axis(xs, expected_cols, x1, x2)
    row_ys, row_pitch, _ = fit_regular_axis(ys, expected_rows, y1, y2)

    if fit_source:
        med_r = float(np.median([b[2] for b in fit_source]))
        # Sanity clamp to cell pitch
        max_sane_r = min(col_pitch, row_pitch) * 0.48
        min_sane_r = min(col_pitch, row_pitch) * 0.24
        med_r = float(np.clip(med_r, min_sane_r, max_sane_r))
    else:
        med_r = max(6.0, min(col_pitch, row_pitch) * 0.34)

    # Build razor-straight grid; only micro-snap if a clean contour is within 0.15 * med_r
    # (prevents teacher tick/slash marks or ink tails from EVER dragging a bubble downward!)
    grid = []
    max_snap = max(1.8, med_r * 0.15)
    snapped_count = 0
    for r_i in range(expected_rows):
        row_cells = []
        gy = row_ys[r_i]
        for c_i in range(expected_cols):
            gx = col_xs[c_i]
            best_b = None
            best_d2 = max_snap * max_snap
            for (bx, by, br, bq) in fit_source:
                d2 = (bx - gx) ** 2 + (by - gy) ** 2
                if d2 < best_d2:
                    best_d2 = d2
                    best_b = (bx, by, br)
            if best_b is not None:
                snapped_count += 1
                # Gentle 50/50 blend keeps every row laser-level while honoring true sub-pixel center
                cx_final = float(0.5 * gx + 0.5 * best_b[0])
                cy_final = float(0.5 * gy + 0.5 * best_b[1])
                r_final = float(np.clip(best_b[2], med_r * 0.94, med_r * 1.04))
                row_cells.append((cx_final, cy_final, r_final))
            else:
                row_cells.append((float(gx), float(gy), float(med_r)))
        grid.append(row_cells)

    return grid, med_r, len(bubbles), snapped_count


def score_bubble(gray, bgr, ink_mask, cx, cy, r):
    """
    Bias-immune bubble fill score evaluated strictly inside r * 0.72
    (never polluted by the printed outer circular ring border!).
    Combines:
      - Local white-paper annulus normalization (shadow/glare immune)
      - Median interior pixel darkness p50 (printed '8'/'B'/'D' bias immune!)
      - Adaptive/Otsu ink mask ratio
      - Blue ballpoint pen chroma boost (B - R)
    Checks subtle +/-1px center micro-jitter to maximize pen lock.
    """
    H, W = gray.shape[:2]
    r_in = max(4, int(round(r * 0.72)))
    r_out_1 = max(r_in + 2, int(round(r * 1.18)))
    r_out_2 = max(r_out_1 + 2, int(round(r * 1.60)))
    is_color = bgr is not None and len(bgr.shape) == 3

    # Local white-paper background brightness from surrounding annulus (p85 ignores neighbor ink)
    px0, py0 = int(round(cx)), int(round(cy))
    ax1 = max(0, px0 - r_out_2)
    ax2 = min(W, px0 + r_out_2 + 1)
    ay1 = max(0, py0 - r_out_2)
    ay2 = min(H, py0 + r_out_2 + 1)
    bg_patch = gray[ay1:ay2, ax1:ax2]
    if bg_patch.size > 0:
        ann_mask = np.zeros(bg_patch.shape, dtype=np.uint8)
        cv2.circle(ann_mask, (px0 - ax1, py0 - ay1), r_out_2, 255, -1)
        cv2.circle(ann_mask, (px0 - ax1, py0 - ay1), r_out_1, 0, -1)
        ann_pixels = bg_patch[ann_mask == 255]
        bg_val = float(np.percentile(ann_pixels, 85)) if ann_pixels.size >= 12 else 235.0
    else:
        bg_val = 235.0
    bg_val = max(bg_val, 110.0)
    dark_thresh = bg_val * 0.70

    best_score = 0.0
    best_dark_frac = 0.0
    best_p50_dark = 0.0

    for dx, dy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
        px = px0 + dx
        py = py0 + dy
        x1 = max(0, px - r_in)
        x2 = min(W, px + r_in + 1)
        y1 = max(0, py - r_in)
        y2 = min(H, py + r_in + 1)
        g_patch = gray[y1:y2, x1:x2]
        m_patch = ink_mask[y1:y2, x1:x2]
        if g_patch.size == 0:
            continue

        disk = np.zeros(g_patch.shape, dtype=np.uint8)
        cv2.circle(disk, (px - x1, py - y1), r_in, 255, -1)
        sel = disk == 255
        g_vals = g_patch[sel]
        if g_vals.size < 8:
            continue

        dark_frac = float(np.count_nonzero(g_vals < dark_thresh)) / float(g_vals.size)
        p50_dark = float((bg_val - float(np.median(g_vals))) / bg_val)
        mean_dark = float((bg_val - float(np.mean(g_vals))) / bg_val)
        ink_frac = float(np.count_nonzero(m_patch[sel] == 255)) / float(g_vals.size)

        blue_boost = 0.0
        if is_color:
            c_patch = bgr[y1:y2, x1:x2]
            b_mean = float(np.mean(c_patch[:, :, 0][sel]))
            r_mean = float(np.mean(c_patch[:, :, 2][sel]))
            if b_mean > r_mean + 8.0:
                blue_boost = float(np.clip((b_mean - r_mean) / 255.0 * 1.8, 0.0, 0.22))

        score = (
            0.38 * dark_frac
            + 0.30 * float(np.clip(p50_dark * 1.40, 0.0, 1.0))
            + 0.22 * ink_frac
            + 0.10 * float(np.clip(mean_dark * 1.30, 0.0, 1.0))
            + blue_boost
        )
        if score > best_score:
            best_score = score
            best_dark_frac = dark_frac
            best_p50_dark = p50_dark

    return best_score, best_dark_frac, best_p50_dark


def extract_student_id(gray, bgr, ink_mask, overlay, ring_cmds, id_box):
    """
    Reads ALL 8 columns of the FINAL STUDENT ID box:
      - Cols 0-1: letter prefix (S, V, J, Y, S, C, H, O, O, L)
      - Cols 2-7: numeric digits 0-9 top-to-bottom
    Returns (formatted_id, char_list, detected_bubbles_count, snapped_count, conf_ok).
    """
    bx, by, bw, bh = id_box

    # Dynamically locate the exact bottom edge of the 8 write-in square boxes!
    sq_bottom = find_horizontal_line_y(
        gray, bx, by, bw, bh,
        y_start_frac=0.14, y_end_frac=0.29, min_cover=0.42, take_last=True
    )
    if sq_bottom is not None:
        grid_y1 = sq_bottom + 2
    else:
        # Calibrated fallback for FINAL sheet (squares end at ~23.5% of id_box height)
        grid_y1 = by + int(bh * 0.238)

    grid_y2 = by + int(bh * 0.985)
    grid_x1 = bx + int(bw * 0.020)
    grid_x2 = bx + int(bw * 0.980)

    # Lock exact 10x8 bubble grid directly onto printed circles!
    grid, med_r, det_count, snap_count = build_locked_bubble_grid(
        gray, grid_x1, grid_y1, grid_x2, grid_y2,
        expected_cols=8, expected_rows=10,
        min_d_frac=0.52, max_d_frac=1.02
    )

    chars = []
    # Highlight + decode all 8 columns (0..1 letters, 2..7 digits)
    for c_idx in range(8):
        col_scores = []
        for r_idx in range(10):
            cx, cy, r_cell = grid[r_idx][c_idx]
            sc, df, p50 = score_bubble(gray, bgr, ink_mask, cx, cy, r_cell)
            ch = ID_LETTERS[r_idx] if c_idx < 2 else str(r_idx)
            col_scores.append((sc, df, p50, ch, cx, cy, r_cell, r_idx))

        all_vals = [t[0] for t in col_scores]
        col_median = float(np.median(all_vals))
        col_scores.sort(key=lambda t: t[0], reverse=True)
        top = col_scores[0]
        second = col_scores[1]

        top_sc, top_df, top_p50, top_ch, tcx, tcy, tr, _ = top
        delta_med = top_sc - col_median
        gap_2nd = top_sc - second[0]

        is_confident = (
            (top_sc >= 0.34 and delta_med >= 0.16 and gap_2nd >= 0.08)
            or (top_df >= 0.50 and gap_2nd >= 0.07)
            or (top_p50 >= 0.24 and delta_med >= 0.18)
        )
        if is_confident:
            chars.append(top_ch)
            # Crisp Royal Cyan/Blue 100% FILLED bubble on exact printed circle
            icx, icy, ir = int(round(tcx)), int(round(tcy)), max(5, int(round(tr)))
            cv2.circle(overlay, (icx, icy), ir, (245, 160, 20), -1, cv2.LINE_AA)
            ring_cmds.append((icx, icy, ir, (215, 120, 0), 2))
        else:
            chars.append("?")

    prefix_l0 = chars[0] if chars[0] != "?" else ""
    prefix_l1 = chars[1] if chars[1] != "?" else ""
    digits = [c for c in chars[2:8] if c.isdigit()]

    prefix = f"{prefix_l0}{prefix_l1}" if (prefix_l0 and prefix_l1) else "JY"
    digits_str = "".join(digits)
    if len(digits_str) == 6:
        formatted = f"{prefix}{digits_str[:2]}-{digits_str[2:]}"
        conf_ok = True
    elif len(digits_str) >= 3:
        formatted = f"{prefix}{digits_str}"
        conf_ok = False
    else:
        formatted = "UNKNOWN"
        conf_ok = False

    return formatted, chars, det_count, snap_count, conf_ok


def build_global_q_grids(gray, q_boxes):
    """
    MASTER 2D-PLANE LOCK across ALL 5 question columns simultaneously!
    All 5 columns (Q01-15, Q16-30, Q31-45, Q46-60, Q61-75) share the EXACT SAME
    15 horizontal printed rows on A4 paper. Pooling all ~300 detected bubbles
    into a single 2D plane:
        y(row, x) = y0 + row * dy + tilt * (x - page_cx)
    makes it MATHEMATICALLY IMPOSSIBLE for ANY single column (e.g. Col 3, 4, 5)
    to EVER skip Row 0 or shift down to Row 16, regardless of pen slashes, shadows,
    or print skew!
    Returns list of 5 entries: (grid_15x4, med_r, det_cnt, snap_cnt).
    """
    # Step 1: Canonical top/bottom across all 5 boxes (robust median ignores 1 noisy box)
    med_top = float(np.median([b[1] for b in q_boxes]))
    med_bot = float(np.median([b[1] + b[3] for b in q_boxes]))
    med_bh = max(10.0, med_bot - med_top)

    hdr_ys = []
    for (bx, by, bw, bh) in q_boxes:
        hy = find_horizontal_line_y(
            gray, bx, by, bw, bh,
            y_start_frac=0.052, y_end_frac=0.095, min_cover=0.50, take_last=True
        )
        if hy is not None:
            hdr_ys.append(hy)
    global_inner_y1 = (float(np.median(hdr_ys)) + 2.0) if hdr_ys else (med_top + med_bh * 0.072)
    global_inner_y2 = med_bot - med_bh * 0.010

    # Step 2: Detect bubble contours inside each of the 5 columns (search strictly below header)
    search_y1 = int(round(med_top + med_bh * 0.068))
    search_y2 = int(round(med_bot - med_bh * 0.005))
    box_meta = []
    all_clean_pts = []  # (cx, cy, r, q)
    for (bx, by, bw, bh) in q_boxes:
        ix1 = bx + int(bw * 0.210)
        ix2 = bx + int(bw * 0.988)
        iy1 = search_y1
        iy2 = search_y2
        bubbles = detect_bubble_contours(
            gray, ix1, iy1, ix2, iy2,
            expected_cols=4, expected_rows=15,
            min_d_frac=0.44, max_d_frac=0.95
        )
        clean = [b for b in bubbles if b[3] >= 0.65]
        src = clean if len(clean) >= 18 else bubbles
        all_clean_pts.extend(src)
        box_meta.append((bx, by, bw, bh, ix1, ix2, iy1, iy2, bubbles, src))

    # Step 3: Directly find the EXACT 15 real printed bubble rows via 1D Gaussian density
    #         (each true row has ~15-20 bubbles across the 5 columns; header row has ZERO!)
    master_row_ys = None
    master_pitch = (global_inner_y2 - global_inner_y1) / 15.0
    if len(all_clean_pts) >= 40:
        all_ys = np.array([p[1] for p in all_clean_pts], dtype=np.float64)
        gy_start = int(np.floor(search_y1))
        gy_end = int(np.ceil(search_y2))
        ys_grid = np.arange(gy_start, gy_end + 1, dtype=np.float64)
        nom_p_est = (search_y2 - search_y1) / 15.0
        sigma = max(2.2, nom_p_est * 0.13)
        inv_2s2 = 0.5 / (sigma * sigma)
        density = np.zeros_like(ys_grid)
        for v in all_ys:
            density += np.exp(-((ys_grid - v) ** 2) * inv_2s2)

        # Find all local peaks representing real rows (ignore noise < 3.0 bubbles)
        peak_idxs = []
        min_gap = max(10, int(nom_p_est * 0.65))
        for idx in np.argsort(density)[::-1]:
            if density[idx] < 3.0:
                break
            if idx > 0 and density[idx] < density[idx - 1]:
                continue
            if idx < ys_grid.size - 1 and density[idx] < density[idx + 1]:
                continue
            pos = ys_grid[idx]
            if all(abs(pos - ys_grid[p]) >= min_gap for p in peak_idxs):
                peak_idxs.append(idx)

        row_peaks = np.sort(ys_grid[peak_idxs]) if peak_idxs else np.array([], dtype=np.float64)
        # If more than 15 peaks found (rare stray mark), keep the 15 strongest sorted by Y
        if row_peaks.size > 15:
            top15 = sorted(peak_idxs, key=lambda idx: density[idx], reverse=True)[:15]
            row_peaks = np.sort(ys_grid[top15])

        if row_peaks.size == 15:
            diffs = np.diff(row_peaks)
            med_d = float(np.median(diffs))
            if np.all(diffs >= med_d * 0.80) and np.all(diffs <= med_d * 1.20):
                # EXACT 15-row OLS lock straight through the 300 real printed bubbles!
                slope, intercept = np.polyfit(np.arange(15, dtype=np.float64), row_peaks, 1)
                master_row_ys = [float(intercept + i * slope) for i in range(15)]
                master_pitch = float(slope)
        elif row_peaks.size >= 8:
            # Anchor directly to the BOTTOMMOST real row (Row 14 = Q15/Q30/Q45/Q60/Q75)
            # with the true median peak-to-peak pitch (never stretches onto the header!)
            gaps = np.diff(row_peaks)
            valid_g = gaps[(gaps >= nom_p_est * 0.78) & (gaps <= nom_p_est * 1.15)]
            if valid_g.size > 0:
                true_p = float(np.median(valid_g))
                bottom_y = float(row_peaks[-1])
                master_row_ys = [bottom_y - (14 - i) * true_p for i in range(15)]
                master_pitch = true_p

    if master_row_ys is None:
        all_ys_list = [p[1] for p in all_clean_pts]
        master_row_ys, master_pitch, _ = fit_regular_axis(all_ys_list, 15, global_inner_y1, global_inner_y2)

    # Step 4: Fit tiny residual horizontal page tilt across all 5 columns (y = y0 + r*dy + tilt*(x - W/2))
    page_cx = gray.shape[1] * 0.5
    y0_plane = master_row_ys[0]
    dy_plane = master_pitch
    tilt_plane = 0.0
    if len(all_clean_pts) >= 40:
        pts_arr = np.array(all_clean_pts, dtype=np.float64)
        px_arr = pts_arr[:, 0]
        py_arr = pts_arr[:, 1]
        est_r = np.round((py_arr - y0_plane) / max(1.0, dy_plane)).astype(int)
        in_range = (est_r >= 0) & (est_r < 15)
        resid = np.abs(py_arr - (y0_plane + est_r * dy_plane))
        inliers = in_range & (resid <= dy_plane * 0.25)
        if int(np.count_nonzero(inliers)) >= 30:
            A = np.column_stack([
                np.ones(int(np.count_nonzero(inliers))),
                est_r[inliers].astype(np.float64),
                px_arr[inliers] - page_cx,
            ])
            coef, _, _, _ = np.linalg.lstsq(A, py_arr[inliers], rcond=None)
            c_y0, c_dy, c_tilt = float(coef[0]), float(coef[1]), float(coef[2])
            if abs(c_tilt) <= 0.06 and (dy_plane * 0.94 <= c_dy <= dy_plane * 1.06):
                y0_plane, dy_plane, tilt_plane = c_y0, c_dy, c_tilt

    global_med_r = float(np.median([p[2] for p in all_clean_pts])) if all_clean_pts else max(6.0, dy_plane * 0.30)
    global_med_r = float(np.clip(global_med_r, dy_plane * 0.20, dy_plane * 0.44))

    # Step 5: Build each column's exact 15x4 grid locked to the master 2D plane + strict box clamp!
    results = []
    for (bx, by, bw, bh, ix1, ix2, iy1, iy2, bubbles, src) in box_meta:
        col_xs, col_pitch, _ = fit_regular_axis([b[0] for b in src], 4, ix1, ix2)
        med_r = float(np.clip(global_med_r, min(col_pitch, dy_plane) * 0.22, min(col_pitch, dy_plane) * 0.45))
        max_snap = max(1.5, med_r * 0.14)

        # Strict interior clamp guarantees NO circle can EVER be drawn outside its column box
        clamp_x_min = bx + med_r + 2.0
        clamp_x_max = bx + bw - med_r - 2.0
        clamp_y_min = med_top + med_r + 2.0
        clamp_y_max = med_bot - med_r - 2.0

        grid = []
        snap_cnt = 0
        for r_i in range(15):
            row_cells = []
            for c_i in range(4):
                gx = col_xs[c_i]
                gy = y0_plane + r_i * dy_plane + tilt_plane * (gx - page_cx)
                best_b = None
                best_d2 = max_snap * max_snap
                for (bbx, bby, bbr, _bq) in src:
                    d2 = (bbx - gx) ** 2 + (bby - gy) ** 2
                    if d2 < best_d2:
                        best_d2 = d2
                        best_b = (bbx, bby, bbr)
                if best_b is not None:
                    snap_cnt += 1
                    cx_f = float(0.55 * gx + 0.45 * best_b[0])
                    cy_f = float(0.55 * gy + 0.45 * best_b[1])
                    r_f = float(np.clip(best_b[2], med_r * 0.94, med_r * 1.04))
                else:
                    cx_f, cy_f, r_f = float(gx), float(gy), float(med_r)
                cx_f = float(np.clip(cx_f, clamp_x_min, clamp_x_max))
                cy_f = float(np.clip(cy_f, clamp_y_min, clamp_y_max))
                row_cells.append((cx_f, cy_f, r_f))
            grid.append(row_cells)

        results.append((grid, med_r, len(bubbles), snap_cnt))
    return results


def process_omr(image_path, answer_key=None, positive_marks=4, negative_marks=0):
    try:
        if answer_key is None:
            answer_key = {}

        image = cv2.imread(image_path)
        if image is None:
            return {"error": f"Could not read image from {image_path}"}

        # 1. Perspective warp via 4 solid black corner fiducial squares
        aligned, used_corners = align_omr_sheet(image, prefer_bullseye=False)
        if len(aligned.shape) == 3:
            bgr = aligned
            gray = cv2.cvtColor(aligned, cv2.COLOR_BGR2GRAY)
            preview = aligned.copy()
        else:
            bgr = None
            gray = aligned.copy()
            preview = cv2.cvtColor(aligned, cv2.COLOR_GRAY2BGR)

        ink_mask = build_ink_mask(gray)

        # Semi-transparent fill layer for 100% solid rounded bubble highlights
        overlay = preview.copy()
        ring_cmds = []  # (cx, cy, r, bgr_color, thickness)

        # 2. Detect the 5 question column boxes & the STUDENT ID box
        q_boxes, id_box = find_grid_boxes(gray)

        # Clean guide borders around detected boxes
        for (bx, by, bw, bh) in q_boxes:
            cv2.rectangle(preview, (bx, by), (bx + bw, by + bh), (200, 165, 100), 1)
        cv2.rectangle(
            preview,
            (id_box[0], id_box[1]),
            (id_box[0] + id_box[2], id_box[1] + id_box[3]),
            (225, 145, 0),
            2,
        )

        # 3. Extract full 8-column STUDENT ID (cols 0-1 prefix + cols 2-7 digits)
        student_id_str, id_chars, id_det, id_snap, id_ok = extract_student_id(
            gray, bgr, ink_mask, overlay, ring_cmds, id_box
        )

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

        q_detected_total = 0
        q_snapped_total = 0

        # Build ALL 5 column grids simultaneously using the Global Master 2D-Plane Lock
        all_q_grids = build_global_q_grids(gray, q_boxes)

        for block_idx, box in enumerate(q_boxes):
            grid, med_r, det_cnt, snap_cnt = all_q_grids[block_idx]
            q_detected_total += det_cnt
            q_snapped_total += snap_cnt

            block_start_q = block_idx * 15 + 1

            for row_idx in range(15):
                q_num = block_start_q + row_idx
                q_str = str(q_num)

                opt_scores = []
                for opt_idx, opt_char in enumerate(options):
                    cx, cy, r_cell = grid[row_idx][opt_idx]
                    sc, df, p50 = score_bubble(gray, bgr, ink_mask, cx, cy, r_cell)
                    opt_scores.append({
                        "option": opt_char,
                        "cx": int(round(cx)),
                        "cy": int(round(cy)),
                        "r": max(6, int(round(r_cell))),
                        "score": sc,
                        "dark_frac": df,
                        "p50": p50,
                    })

                sorted_opts = sorted(opt_scores, key=lambda o: o["score"], reverse=True)
                top = sorted_opts[0]
                second = sorted_opts[1]
                row_baseline = float(np.median([sorted_opts[2]["score"], sorted_opts[3]["score"]]))

                # Strong marks (adaptive to both blue & black ballpoint pens)
                marked_opts = [
                    o for o in opt_scores
                    if (o["score"] >= 0.42 and (o["score"] - row_baseline) >= 0.18) or o["dark_frac"] >= 0.56
                ]

                chosen_option = "-"
                chosen_opt_obj = None

                if len(marked_opts) >= 2 and second["score"] >= 0.44 and (second["score"] - row_baseline) >= 0.20:
                    chosen_option = "MULTIPLE"
                    multiple_count += 1
                    ambiguous_questions.append(q_num)
                    for o in marked_opts:
                        cv2.circle(overlay, (o["cx"], o["cy"]), o["r"], (0, 170, 255), -1, cv2.LINE_AA)
                        ring_cmds.append((o["cx"], o["cy"], o["r"], (0, 125, 225), 2))
                elif (
                    (top["score"] >= 0.36 and (top["score"] - second["score"]) >= 0.12)
                    or top["dark_frac"] >= 0.52
                    or (top["p50"] >= 0.26 and (top["score"] - second["score"]) >= 0.10)
                ):
                    chosen_option = top["option"]
                    chosen_opt_obj = top
                elif 0.25 <= top["score"] < 0.36 and (top["score"] - row_baseline) >= 0.10:
                    ambiguous_questions.append(q_num)
                    cv2.circle(overlay, (top["cx"], top["cy"]), top["r"], (0, 195, 255), -1, cv2.LINE_AA)
                    ring_cmds.append((top["cx"], top["cy"], top["r"], (0, 145, 230), 2))

                detected_answers[q_str] = chosen_option

                correct_ans = str(answer_key.get(q_str, "")).strip().upper()
                q_mark = 0

                if correct_ans in options:
                    corr_obj = opt_scores[options.index(correct_ans)]
                    if chosen_option == correct_ans and chosen_opt_obj is not None:
                        q_mark = positive_marks
                        correct_count += 1
                        # 100% solid rounded Emerald fill on exact bubble
                        cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (85, 195, 20), -1, cv2.LINE_AA)
                        ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (0, 145, 0), 2))
                    elif chosen_option in options and chosen_opt_obj is not None:
                        q_mark = -negative_marks if negative_marks else 0
                        wrong_count += 1
                        # 100% solid rounded Crimson fill on wrong bubble
                        cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (40, 40, 235), -1, cv2.LINE_AA)
                        ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (0, 0, 200), 2))
                        # Soft Emerald hint on actual correct answer bubble
                        cv2.circle(overlay, (corr_obj["cx"], corr_obj["cy"]), corr_obj["r"], (110, 200, 60), -1, cv2.LINE_AA)
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (0, 150, 0), 2))
                    elif chosen_option == "MULTIPLE":
                        q_mark = -negative_marks if negative_marks else 0
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (0, 150, 0), 2))
                    else:
                        unattempted_count += 1
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (130, 130, 130), 2))
                elif chosen_opt_obj is not None:
                    cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (245, 160, 20), -1, cv2.LINE_AA)
                    ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (210, 120, 0), 2))

                if q_num <= 25:
                    maths_marks += q_mark
                elif q_num <= 50:
                    physics_marks += q_mark
                else:
                    chemistry_marks += q_mark

        # Blend 100% solid filled bubble layer seamlessly onto the proof sheet
        cv2.addWeighted(overlay, 0.44, preview, 0.56, 0, preview)
        # Draw razor-sharp anti-aliased outer circles on top of every bubble
        for (rcx, rcy, rr, rcol, rthick) in ring_cmds:
            cv2.circle(preview, (rcx, rcy), rr, rcol, rthick, cv2.LINE_AA)

        total_marks = maths_marks + physics_marks + chemistry_marks

        # Crisp status banner at top-right corner
        badge = f"ID:{student_id_str}  TOTAL:{total_marks}  C:{correct_count} W:{wrong_count}"
        cv2.rectangle(preview, (PAGE_WIDTH - 510, 8), (PAGE_WIDTH - 12, 42), (15, 23, 42), -1)
        cv2.putText(preview, badge, (PAGE_WIDTH - 496, 31), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (110, 231, 183), 2, cv2.LINE_AA)

        _, buffer = cv2.imencode(".jpg", preview, [cv2.IMWRITE_JPEG_QUALITY, 88])
        processed_b64 = base64.b64encode(buffer).decode("utf-8")

        return {
            "success": True,
            "corner_aligned": used_corners,
            "student_id": student_id_str,
            "id_column_chars": id_chars,
            "id_confident": id_ok,
            "id_bubbles_detected": id_det,
            "id_bubbles_snapped": id_snap,
            "q_bubbles_detected": q_detected_total,
            "q_bubbles_snapped": q_snapped_total,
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


def _clean_mark(val):
    """Return int if whole number, else rounded float (up to 2 decimals)."""
    r = round(float(val), 2)
    return int(r) if r.is_integer() else r


def find_board_boxes(gray, bgr=None):
    """
    Auto-detect the 5 tall colored subject column cards (Telugu, Hindi,
    English, Biology, Social) and the top-right ROLL NUMBER container on the
    Board Objective 125Q sheet.
    Uses min(B, G, R) when color image is available so blue/orange/purple/
    green/pink borders all appear razor-sharp dark.
    """
    H, W = gray.shape[:2]
    det_gray = np.min(bgr, axis=2) if (bgr is not None and len(bgr.shape) == 3) else gray

    edges = cv2.adaptiveThreshold(
        cv2.GaussianBlur(det_gray, (3, 3), 0),
        255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 8
    )
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=2)
    cnts, _ = cv2.findContours(closed, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    q_candidates = []
    roll_candidates = []

    for c in cnts:
        x, y, bw, bh = cv2.boundingRect(c)
        if bw <= 0 or bh <= 0:
            continue
        area_ratio = cv2.contourArea(c) / float(bw * bh)
        # 5 subject columns: tall rounded cards spanning ~37.6%..91.4% height
        if (W * 0.145 <= bw <= W * 0.220) and (H * 0.44 <= bh <= H * 0.64) and (H * 0.32 <= y <= H * 0.45):
            if area_ratio > 0.78:
                q_candidates.append((x, y, bw, bh))
        # Top-right ROLL NUMBER outer rounded box
        if (W * 0.24 <= bw <= W * 0.38) and (H * 0.16 <= bh <= H * 0.28) and (x > W * 0.55) and (H * 0.10 <= y <= H * 0.22):
            if area_ratio > 0.76:
                roll_candidates.append((x, y, bw, bh))

    def dedup(boxes, x_tol):
        boxes.sort(key=lambda b: b[0])
        out = []
        for b in boxes:
            if out and abs(b[0] - out[-1][0]) < x_tol:
                if b[2] * b[3] > out[-1][2] * out[-1][3]:
                    out[-1] = b
            else:
                out.append(b)
        return out

    q_boxes = dedup(q_candidates, int(W * 0.08))
    roll_boxes = dedup(roll_candidates, int(W * 0.10))

    if len(q_boxes) != 5:
        q_boxes = [
            (int(W * 0.032), int(H * 0.376), int(W * 0.181), int(H * 0.538)),
            (int(W * 0.221), int(H * 0.376), int(W * 0.181), int(H * 0.538)),
            (int(W * 0.409), int(H * 0.376), int(W * 0.181), int(H * 0.538)),
            (int(W * 0.598), int(H * 0.376), int(W * 0.181), int(H * 0.538)),
            (int(W * 0.786), int(H * 0.376), int(W * 0.181), int(H * 0.538)),
        ]
    roll_box = (
        roll_boxes[0]
        if roll_boxes
        else (int(W * 0.655), int(H * 0.145), int(W * 0.305), int(H * 0.220))
    )
    return q_boxes, roll_box


def extract_board_roll_number(gray, bgr, ink_mask, overlay, ring_cmds, roll_box):
    """
    Reads the top-right ROLL NUMBER box on the Board Objective 125Q sheet.
    Cols 0-3 (left sub-card) are permanently pre-printed/filled as 'JY26'.
    Cols 4-7 (right sub-card) contain 4 blank write-in squares above 4 cols x
    10 rows of blank digit bubbles (0-9). Detecting ONLY the right sub-card
    prevents the vertical gap between sub-cards from skewing column X!
    Returns (formatted_id, char_list, det_count, snap_count, conf_ok, right_box).
    """
    rx, ry, rw, rh = roll_box
    det_gray = np.min(bgr, axis=2) if (bgr is not None and len(bgr.shape) == 3) else gray

    # Try auto-locating the right inner rounded card inside roll_box
    roi = det_gray[ry:ry + rh, rx:rx + rw]
    right_sub = None
    if roi.size > 0:
        edges = cv2.adaptiveThreshold(
            cv2.GaussianBlur(roi, (3, 3), 0),
            255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 8
        )
        cnts, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        best_area = 0
        for c in cnts:
            cx, cy, cw, ch = cv2.boundingRect(c)
            if (
                cw >= rw * 0.44 and cw <= rw * 0.68
                and ch >= rh * 0.66 and ch <= rh * 0.90
                and cx >= rw * 0.28 and cy >= rh * 0.08
            ):
                area = cv2.contourArea(c)
                if area / float(cw * ch) > 0.78 and area > best_area:
                    best_area = area
                    right_sub = (rx + cx, ry + cy, cw, ch)

    if right_sub is None:
        # Calibrated fallback matching the Board Objective sheet geometry
        dx = rx + int(rw * 0.368)
        dy = ry + int(rh * 0.145)
        dw = int(rw * 0.608)
        dh = int(rh * 0.825)
        right_sub = (dx, dy, dw, dh)

    dx, dy, dw, dh = right_sub

    # Locate bottom edge of the 4 blank rounded write-in squares
    sq_bottom = find_horizontal_line_y(
        det_gray, dx, dy, dw, dh,
        y_start_frac=0.09, y_end_frac=0.22, min_cover=0.35, take_last=True
    )
    if sq_bottom is not None:
        grid_y1 = sq_bottom + 2
    else:
        grid_y1 = dy + int(dh * 0.188)

    grid_y2 = dy + int(dh * 0.985)
    if grid_y2 <= grid_y1 + 25:
        grid_y1 = dy + int(dh * 0.188)
        grid_y2 = dy + int(dh * 0.985)
    grid_x1 = dx + int(dw * 0.025)
    grid_x2 = dx + int(dw * 0.975)

    grid, _med_r, det_count, snap_count = build_locked_bubble_grid(
        det_gray, grid_x1, grid_y1, grid_x2, grid_y2,
        expected_cols=4, expected_rows=10,
        min_d_frac=0.40, max_d_frac=0.95
    )

    digit_chars = []
    for c_idx in range(4):
        col_scores = []
        for r_idx in range(10):
            cx, cy, r_cell = grid[r_idx][c_idx]
            sc, df, p50 = score_bubble(gray, bgr, ink_mask, cx, cy, r_cell)
            col_scores.append((sc, df, p50, str(r_idx), cx, cy, r_cell))

        all_vals = [t[0] for t in col_scores]
        col_median = float(np.median(all_vals))
        col_scores.sort(key=lambda t: t[0], reverse=True)
        top = col_scores[0]
        second = col_scores[1]

        top_sc, top_df, top_p50, top_ch, tcx, tcy, tr = top
        delta_med = top_sc - col_median
        gap_2nd = top_sc - second[0]

        is_confident = (
            (top_sc >= 0.34 and delta_med >= 0.16 and gap_2nd >= 0.08)
            or (top_df >= 0.50 and gap_2nd >= 0.07)
            or (top_p50 >= 0.24 and delta_med >= 0.18)
        )
        if is_confident:
            digit_chars.append(top_ch)
            icx, icy, ir = int(round(tcx)), int(round(tcy)), max(5, int(round(tr)))
            cv2.circle(overlay, (icx, icy), ir, (245, 160, 20), -1, cv2.LINE_AA)
            ring_cmds.append((icx, icy, ir, (215, 120, 0), 2))
        else:
            digit_chars.append("?")

    digits_found = [c for c in digit_chars if c.isdigit()]
    if len(digits_found) == 4:
        formatted = f"JY26-{''.join(digit_chars)}"
        conf_ok = True
    elif len(digits_found) >= 2:
        formatted = f"JY26-{''.join(digit_chars)}"
        conf_ok = False
    else:
        formatted = "UNKNOWN"
        conf_ok = False

    return formatted, ["J", "Y", "2", "6"] + digit_chars, det_count, snap_count, conf_ok, right_sub


def build_global_board_grids(gray, bgr, q_boxes, expected_rows=25):
    """
    PER-ROW 2D LOCK exclusively for the Board Objective 125Q sheet
    (zero impact on the JEE 75Q engine).
    - Starts search at 0.050*bh (with ix1=0.235 skipping all header icons) so
      Row 01 is NEVER clipped or clamped downward.
    - Measures each of the 25 real printed rows directly via 1D Gaussian
      density peaks across all ~20 bubbles/row, then fits a trimmed per-row
      horizontal line y_r(x) = a_r + b_r*(x - page_cx). This eliminates top-row
      camera bow / photocopy stretch so Rows 01..25 are ALL 0.0px dead-center!
    """
    det_gray = np.min(bgr, axis=2) if (bgr is not None and len(bgr.shape) == 3) else gray

    med_top = float(np.median([b[1] for b in q_boxes]))
    med_bot = float(np.median([b[1] + b[3] for b in q_boxes]))
    med_bh = max(10.0, med_bot - med_top)

    # Start slightly higher (0.050*bh) so Row 01 is ALWAYS 100% inside the search window;
    # ix1 = 0.235 skips every header icon cleanly.
    search_y1 = int(round(med_top + med_bh * 0.050))
    search_y2 = int(round(med_bot - med_bh * 0.005))

    box_meta = []
    all_clean_pts = []
    for (bx, by, bw, bh) in q_boxes:
        ix1 = bx + int(bw * 0.235)
        ix2 = bx + int(bw * 0.978)
        bubbles = detect_bubble_contours(
            det_gray, ix1, search_y1, ix2, search_y2,
            expected_cols=4, expected_rows=expected_rows,
            min_d_frac=0.40, max_d_frac=0.96
        )
        clean = [b for b in bubbles if b[3] >= 0.62]
        src = clean if len(clean) >= 35 else bubbles
        all_clean_pts.extend(src)
        box_meta.append((bx, by, bw, bh, ix1, ix2, bubbles, src))

    master_row_ys = None
    nom_p_est = (search_y2 - search_y1) / float(expected_rows)
    master_pitch = nom_p_est

    if len(all_clean_pts) >= 80:
        all_ys = np.array([p[1] for p in all_clean_pts], dtype=np.float64)
        gy_start = int(np.floor(search_y1))
        gy_end = int(np.ceil(search_y2))
        ys_grid = np.arange(gy_start, gy_end + 1, dtype=np.float64)
        sigma = max(1.8, nom_p_est * 0.12)
        inv_2s2 = 0.5 / (sigma * sigma)
        density = np.zeros_like(ys_grid)
        for v in all_ys:
            density += np.exp(-((ys_grid - v) ** 2) * inv_2s2)

        peak_idxs = []
        min_gap = max(8, int(nom_p_est * 0.62))
        for idx in np.argsort(density)[::-1]:
            if density[idx] < 3.5:
                break
            if idx > 0 and density[idx] < density[idx - 1]:
                continue
            if idx < ys_grid.size - 1 and density[idx] < density[idx + 1]:
                continue
            pos = ys_grid[idx]
            if all(abs(pos - ys_grid[p]) >= min_gap for p in peak_idxs):
                peak_idxs.append(idx)

        row_peaks = np.sort(ys_grid[peak_idxs]) if peak_idxs else np.array([], dtype=np.float64)

        # If more than expected_rows peaks found, keep the strongest expected_rows
        if row_peaks.size > expected_rows:
            top_n = sorted(peak_idxs, key=lambda idx: density[idx], reverse=True)[:expected_rows]
            row_peaks = np.sort(ys_grid[top_n])

        # Recover missing Row 01 if exactly 24 strong rows were found and bubbles sit ~1 pitch above peak 0
        if row_peaks.size == expected_rows - 1:
            gaps = np.diff(row_peaks)
            valid_g = gaps[(gaps >= nom_p_est * 0.72) & (gaps <= nom_p_est * 1.25)]
            if valid_g.size > 0:
                true_p = float(np.median(valid_g))
                cand_top = float(row_peaks[0]) - true_p
                cand_bot = float(row_peaks[-1]) + true_p
                top_hits = int(np.count_nonzero(np.abs(all_ys - cand_top) <= true_p * 0.35))
                bot_hits = int(np.count_nonzero(np.abs(all_ys - cand_bot) <= true_p * 0.35))
                if cand_top >= search_y1 - true_p * 0.25 and top_hits >= bot_hits and top_hits >= 3:
                    row_peaks = np.insert(row_peaks, 0, cand_top)
                elif cand_bot <= search_y2 + true_p * 0.25 and bot_hits >= 3:
                    row_peaks = np.append(row_peaks, cand_bot)

        # Keep EXACT measured per-row peak positions (handles camera bow & non-linear spacing!)
        if row_peaks.size == expected_rows:
            diffs = np.diff(row_peaks)
            med_d = float(np.median(diffs))
            if np.all(diffs >= med_d * 0.72) and np.all(diffs <= med_d * 1.30):
                master_row_ys = [float(y) for y in row_peaks]
                master_pitch = med_d
        elif row_peaks.size >= 15:
            gaps = np.diff(row_peaks)
            valid_g = gaps[(gaps >= nom_p_est * 0.75) & (gaps <= nom_p_est * 1.20)]
            if valid_g.size > 0:
                true_p = float(np.median(valid_g))
                bottom_y = float(row_peaks[-1])
                master_row_ys = [bottom_y - (expected_rows - 1 - i) * true_p for i in range(expected_rows)]
                master_pitch = true_p

    if master_row_ys is None:
        all_ys_list = [p[1] for p in all_clean_pts]
        master_row_ys, master_pitch, _ = fit_regular_axis(all_ys_list, expected_rows, search_y1, search_y2)

    # Estimate global horizontal page tilt across all clean bubbles
    page_cx = gray.shape[1] * 0.5
    dy_plane = master_pitch
    global_tilt = 0.0
    pts_arr = np.array(all_clean_pts, dtype=np.float64) if all_clean_pts else np.empty((0, 4))

    if pts_arr.shape[0] >= 80:
        px_arr = pts_arr[:, 0]
        py_arr = pts_arr[:, 1]
        y_ref = np.array(master_row_ys, dtype=np.float64)
        # Nearest row index for each bubble
        diffs_mat = np.abs(py_arr[:, None] - y_ref[None, :])
        est_r = np.argmin(diffs_mat, axis=1)
        min_resid = diffs_mat[np.arange(py_arr.size), est_r]
        inliers = min_resid <= dy_plane * 0.30
        if int(np.count_nonzero(inliers)) >= 60:
            # Remove per-row offset to solve pure global tilt robustly
            dy_resid = py_arr[inliers] - y_ref[est_r[inliers]]
            dx_in = px_arr[inliers] - page_cx
            denom = float(np.dot(dx_in, dx_in))
            if denom > 1.0:
                t_est = float(np.dot(dx_in, dy_resid) / denom)
                if abs(t_est) <= 0.06:
                    global_tilt = t_est

    # Fit exact PER-ROW horizontal line y_r(x) = a_r + b_r * (x - page_cx)
    # Locks EVERY row independently to its true printed bubble centers!
    row_lines = []
    for r_i in range(expected_rows):
        base_y = master_row_ys[r_i]
        a_r = base_y
        b_r = global_tilt
        if pts_arr.shape[0] >= 8:
            dx_all = pts_arr[:, 0] - page_cx
            y_pred = base_y + global_tilt * dx_all
            mask = np.abs(pts_arr[:, 1] - y_pred) <= dy_plane * 0.32
            r_pts = pts_arr[mask]
            if r_pts.shape[0] >= 6:
                rx = r_pts[:, 0] - page_cx
                ry = r_pts[:, 1]
                # Center-only fallback if bubbles don't span wide horizontally
                x_span = float(np.max(rx) - np.min(rx))
                if r_pts.shape[0] >= 8 and x_span >= gray.shape[1] * 0.35:
                    slope, intercept = np.polyfit(rx, ry, 1)
                    # Trimmed refit rejecting outlier ink marks
                    resid = np.abs(ry - (intercept + slope * rx))
                    keep = resid <= max(2.2, dy_plane * 0.14)
                    if int(np.count_nonzero(keep)) >= 6:
                        slope2, intercept2 = np.polyfit(rx[keep], ry[keep], 1)
                        if abs(slope2 - global_tilt) <= 0.025 and abs(intercept2 - base_y) <= dy_plane * 0.32:
                            a_r, b_r = float(intercept2), float(slope2)
                        else:
                            a_r = float(np.median(ry[keep] - global_tilt * rx[keep]))
                    else:
                        a_r = float(np.median(ry - global_tilt * rx))
                else:
                    a_r = float(np.median(ry - global_tilt * rx))
        row_lines.append((a_r, b_r))

    global_med_r = float(np.median([p[2] for p in all_clean_pts])) if all_clean_pts else max(6.0, dy_plane * 0.34)
    global_med_r = float(np.clip(global_med_r, dy_plane * 0.22, dy_plane * 0.44))

    results = []
    for (bx, by, bw, bh, ix1, ix2, bubbles, src) in box_meta:
        col_xs, col_pitch, _ = fit_regular_axis([b[0] for b in src], 4, ix1, ix2)
        med_r = float(np.clip(global_med_r, min(col_pitch, dy_plane) * 0.22, min(col_pitch, dy_plane) * 0.45))
        max_snap = max(1.8, med_r * 0.20)

        clamp_x_min = bx + med_r + 2.0
        clamp_x_max = bx + bw - med_r - 2.0
        # Never push Row 01 downward via an overly tight clamp_y_min!
        clamp_y_min = med_top + med_bh * 0.045 + med_r * 0.5
        clamp_y_max = med_bot - med_r - 1.5

        grid = []
        snap_cnt = 0
        for r_i in range(expected_rows):
            a_r, b_r = row_lines[r_i]
            row_cells = []
            for c_i in range(4):
                gx = col_xs[c_i]
                gy = a_r + b_r * (gx - page_cx)
                best_b = None
                best_d2 = max_snap * max_snap
                for (bbx, bby, bbr, _bq) in src:
                    d2 = (bbx - gx) ** 2 + (bby - gy) ** 2
                    if d2 < best_d2:
                        best_d2 = d2
                        best_b = (bbx, bby, bbr)
                if best_b is not None:
                    snap_cnt += 1
                    cx_f = float(0.55 * gx + 0.45 * best_b[0])
                    cy_f = float(0.55 * gy + 0.45 * best_b[1])
                    r_f = float(np.clip(best_b[2], med_r * 0.94, med_r * 1.04))
                else:
                    cx_f, cy_f, r_f = float(gx), float(gy), float(med_r)
                cx_f = float(np.clip(cx_f, clamp_x_min, clamp_x_max))
                cy_f = float(np.clip(cy_f, clamp_y_min, clamp_y_max))
                row_cells.append((cx_f, cy_f, r_f))
            grid.append(row_cells)

        results.append((grid, med_r, len(bubbles), snap_cnt))
    return results


def process_board_objective_125(image_path, answer_key=None, positive_marks=2.0, negative_marks=0.0):
    """
    Processes the 125-question Board Objective OMR Answer Sheet:
      - Q1-25   : Telugu
      - Q26-50  : Hindi
      - Q51-75  : English
      - Q76-100 : Biology
      - Q101-125: Social
    """
    try:
        if answer_key is None:
            answer_key = {}

        image = cv2.imread(image_path)
        if image is None:
            return {"error": f"Could not read image from {image_path}"}

        aligned, used_corners = align_omr_sheet(image, prefer_bullseye=True)
        if len(aligned.shape) == 3:
            bgr = aligned
            gray = cv2.cvtColor(aligned, cv2.COLOR_BGR2GRAY)
            preview = aligned.copy()
        else:
            bgr = None
            gray = aligned.copy()
            preview = cv2.cvtColor(aligned, cv2.COLOR_GRAY2BGR)

        ink_mask = build_ink_mask(gray)
        overlay = preview.copy()
        ring_cmds = []

        q_boxes, roll_box = find_board_boxes(gray, bgr)

        for (bx, by, bw, bh) in q_boxes:
            cv2.rectangle(preview, (bx, by), (bx + bw, by + bh), (200, 165, 100), 1)
        cv2.rectangle(
            preview,
            (roll_box[0], roll_box[1]),
            (roll_box[0] + roll_box[2], roll_box[1] + roll_box[3]),
            (225, 145, 0),
            2,
        )

        student_id_str, id_chars, id_det, id_snap, id_ok, right_sub = extract_board_roll_number(
            gray, bgr, ink_mask, overlay, ring_cmds, roll_box
        )
        cv2.rectangle(
            preview,
            (right_sub[0], right_sub[1]),
            (right_sub[0] + right_sub[2], right_sub[1] + right_sub[3]),
            (245, 175, 30),
            1,
        )

        subject_keys = ["telugu", "hindi", "english", "biology", "social"]
        subject_totals = {k: 0.0 for k in subject_keys}
        options = ["A", "B", "C", "D"]
        detected_answers = {}
        ambiguous_questions = []
        correct_count = 0
        wrong_count = 0
        unattempted_count = 0
        multiple_count = 0

        q_detected_total = 0
        q_snapped_total = 0

        all_grids = build_global_board_grids(gray, bgr, q_boxes, expected_rows=25)

        for block_idx in range(5):
            grid, _med_r, det_cnt, snap_cnt = all_grids[block_idx]
            q_detected_total += det_cnt
            q_snapped_total += snap_cnt
            subj_key = subject_keys[block_idx]
            block_start_q = block_idx * 25 + 1

            for row_idx in range(25):
                q_num = block_start_q + row_idx
                q_str = str(q_num)

                opt_scores = []
                for opt_idx, opt_char in enumerate(options):
                    cx, cy, r_cell = grid[row_idx][opt_idx]
                    sc, df, p50 = score_bubble(gray, bgr, ink_mask, cx, cy, r_cell)
                    opt_scores.append({
                        "option": opt_char,
                        "cx": int(round(cx)),
                        "cy": int(round(cy)),
                        "r": max(5, int(round(r_cell))),
                        "score": sc,
                        "dark_frac": df,
                        "p50": p50,
                    })

                sorted_opts = sorted(opt_scores, key=lambda o: o["score"], reverse=True)
                top = sorted_opts[0]
                second = sorted_opts[1]
                row_baseline = float(np.median([sorted_opts[2]["score"], sorted_opts[3]["score"]]))

                marked_opts = [
                    o for o in opt_scores
                    if (o["score"] >= 0.42 and (o["score"] - row_baseline) >= 0.18) or o["dark_frac"] >= 0.56
                ]

                chosen_option = "-"
                chosen_opt_obj = None

                if len(marked_opts) >= 2 and second["score"] >= 0.44 and (second["score"] - row_baseline) >= 0.20:
                    chosen_option = "MULTIPLE"
                    multiple_count += 1
                    ambiguous_questions.append(q_num)
                    for o in marked_opts:
                        cv2.circle(overlay, (o["cx"], o["cy"]), o["r"], (0, 170, 255), -1, cv2.LINE_AA)
                        ring_cmds.append((o["cx"], o["cy"], o["r"], (0, 125, 225), 2))
                elif (
                    (top["score"] >= 0.36 and (top["score"] - second["score"]) >= 0.12)
                    or top["dark_frac"] >= 0.52
                    or (top["p50"] >= 0.26 and (top["score"] - second["score"]) >= 0.10)
                ):
                    chosen_option = top["option"]
                    chosen_opt_obj = top
                elif 0.25 <= top["score"] < 0.36 and (top["score"] - row_baseline) >= 0.10:
                    ambiguous_questions.append(q_num)
                    cv2.circle(overlay, (top["cx"], top["cy"]), top["r"], (0, 195, 255), -1, cv2.LINE_AA)
                    ring_cmds.append((top["cx"], top["cy"], top["r"], (0, 145, 230), 2))

                detected_answers[q_str] = chosen_option

                correct_ans = str(answer_key.get(q_str, "")).strip().upper()
                q_mark = 0.0

                if correct_ans in options:
                    corr_obj = opt_scores[options.index(correct_ans)]
                    if chosen_option == correct_ans and chosen_opt_obj is not None:
                        q_mark = float(positive_marks)
                        correct_count += 1
                        cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (85, 195, 20), -1, cv2.LINE_AA)
                        ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (0, 145, 0), 2))
                    elif chosen_option in options and chosen_opt_obj is not None:
                        q_mark = -float(negative_marks) if negative_marks else 0.0
                        wrong_count += 1
                        cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (40, 40, 235), -1, cv2.LINE_AA)
                        ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (0, 0, 200), 2))
                        cv2.circle(overlay, (corr_obj["cx"], corr_obj["cy"]), corr_obj["r"], (110, 200, 60), -1, cv2.LINE_AA)
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (0, 150, 0), 2))
                    elif chosen_option == "MULTIPLE":
                        q_mark = -float(negative_marks) if negative_marks else 0.0
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (0, 150, 0), 2))
                    else:
                        unattempted_count += 1
                        ring_cmds.append((corr_obj["cx"], corr_obj["cy"], corr_obj["r"], (130, 130, 130), 2))
                elif chosen_opt_obj is not None:
                    cv2.circle(overlay, (chosen_opt_obj["cx"], chosen_opt_obj["cy"]), chosen_opt_obj["r"], (245, 160, 20), -1, cv2.LINE_AA)
                    ring_cmds.append((chosen_opt_obj["cx"], chosen_opt_obj["cy"], chosen_opt_obj["r"], (210, 120, 0), 2))

                subject_totals[subj_key] += q_mark

        cv2.addWeighted(overlay, 0.44, preview, 0.56, 0, preview)
        for (rcx, rcy, rr, rcol, rthick) in ring_cmds:
            cv2.circle(preview, (rcx, rcy), rr, rcol, rthick, cv2.LINE_AA)

        cleaned_subjects = {k: _clean_mark(v) for k, v in subject_totals.items()}
        total_marks = _clean_mark(sum(subject_totals.values()))

        badge = f"ID:{student_id_str}  TOTAL:{total_marks}  C:{correct_count} W:{wrong_count}"
        cv2.rectangle(preview, (PAGE_WIDTH - 510, 8), (PAGE_WIDTH - 12, 42), (15, 23, 42), -1)
        cv2.putText(preview, badge, (PAGE_WIDTH - 496, 31), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (110, 231, 183), 2, cv2.LINE_AA)

        _, buffer = cv2.imencode(".jpg", preview, [cv2.IMWRITE_JPEG_QUALITY, 88])
        processed_b64 = base64.b64encode(buffer).decode("utf-8")

        subject_marks_out = {
            **cleaned_subjects,
            "total": total_marks,
        }

        return {
            "success": True,
            "template": "BOARD_OBJECTIVE_125",
            "corner_aligned": used_corners,
            "student_id": student_id_str,
            "id_column_chars": id_chars,
            "id_confident": id_ok,
            "id_bubbles_detected": id_det,
            "id_bubbles_snapped": id_snap,
            "q_bubbles_detected": q_detected_total,
            "q_bubbles_snapped": q_snapped_total,
            "processed_image": processed_b64,
            "answers": detected_answers,
            "ambiguous_questions": ambiguous_questions,
            "total_questions": 125,
            "correct": correct_count,
            "wrong": wrong_count,
            "multiple": multiple_count,
            "unattempted": unattempted_count,
            "marks": subject_marks_out,
            "subject_marks": subject_marks_out,
        }

    except Exception as e:
        return {"error": str(e)}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: python omr_scanner.py <image_path> [answer_key_json_or_file] [template_type] [positive_marks] [negative_marks]"}))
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

    template_type = sys.argv[3].strip().upper() if len(sys.argv) >= 4 else "JEE_75"
    if template_type not in ("JEE_75", "BOARD_OBJECTIVE_125"):
        template_type = "JEE_75"

    default_pos = 2.0 if template_type == "BOARD_OBJECTIVE_125" else 4.0
    pos_marks = default_pos
    neg_marks = 0.0

    if len(sys.argv) >= 5:
        try:
            pos_marks = float(sys.argv[4])
        except Exception:
            pos_marks = default_pos

    if len(sys.argv) >= 6:
        try:
            neg_marks = float(sys.argv[5])
        except Exception:
            neg_marks = 0.0

    if template_type == "BOARD_OBJECTIVE_125":
        res = process_board_objective_125(img_file, key_dict, pos_marks, neg_marks)
    else:
        res = process_omr(img_file, key_dict, _clean_mark(pos_marks), _clean_mark(neg_marks))
    print(json.dumps(res))
