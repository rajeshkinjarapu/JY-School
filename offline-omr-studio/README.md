# JY OMR Studio — 100% Offline Windows Desktop Software

Standalone desktop OMR evaluation software built directly on top of the proven `omr_scanner.py` OpenCV engine (`JEE Mains 75Q` and `Board Objective 125Q`).

- **Zero internet required**
- **Zero cloud sync required**
- **Zero external CDN / font / API dependencies**
- **Local SQLite database** stored beside the app (`./data/jy_omr_studio.db`)

## Features
1. **Exams & Answer Keys:** Create offline exams (`JEE_75` 3×25 & `BOARD_OBJECTIVE_125` 5×25), configure `+Marks / -Negative`, click-matrix Answer Key editor, CSV/Excel Key import, automatic score recalculation.
2. **Offline Student Roster:** Import student lists from CSV or `.xlsx` Excel, search, add/edit/delete individually.
3. **High-Speed Batch Scanner:** Drag & Drop images, **Multi-Page PDF**, **ZIP archives**, or **entire folders**. Multi-core parallel scanning (`1–6` threads), live progress bar, `Stop Scan`, and inline manual student matching.
4. **Full-Res Inspector:** Click any scanned sheet to inspect the annotated OpenCV bubble-overlay image alongside `Q1–Q75 / Q1–Q125` detected answers vs master key with manual answer override.
5. **Reports & Analytics:** Auto Rank List, Subject Averages, Question Item Analysis, Styled Multi-Sheet Excel (`.xlsx`) export, CSV export, and A4 Print Report.

## Quick Run (Test Locally)
Double-click `run_dev.bat`.

## Build Portable Windows `.exe`
Double-click `build_exe.bat`.
When complete, copy the entire `dist\JY_OMR_Studio\` folder to any Windows 10/11 PC and run `JY_OMR_Studio.exe`.
