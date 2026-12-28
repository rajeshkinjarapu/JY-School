@echo off
title JY OMR Studio - Windows EXE Builder
cd /d "%~dp0"

echo [1/3] Checking Python environment...
where python >nul 2>nul
if errorlevel 1 (
    echo ERROR: Python 3.10+ is required. Install from https://www.python.org/
    pause
    exit /b 1
)

if not exist ".venv\Scripts\python.exe" (
    echo Creating local virtual environment .venv ...
    python -m venv .venv
)

call ".venv\Scripts\activate.bat"
echo [2/3] Installing dependencies...
python -m pip install --upgrade pip
pip install -r requirements.txt

echo [3/3] Building standalone Windows EXE (JY_OMR_Studio.exe)...
if not exist "..\backend\scripts\omr_scanner.py" (
    echo ERROR: Missing ..\backend\scripts\omr_scanner.py
    pause
    exit /b 1
)

pyinstaller --noconfirm --clean ^
    --onedir ^
    --windowed ^
    --name "JY_OMR_Studio" ^
    --add-data "ui;ui" ^
    --add-data "..\backend\scripts\omr_scanner.py;." ^
    --hidden-import "cv2" ^
    --hidden-import "numpy" ^
    --hidden-import "fitz" ^
    --hidden-import "openpyxl" ^
    --hidden-import "webview" ^
    app.py

echo.
echo ================================================================
echo BUILD COMPLETE!
echo Portable App Folder: %~dp0dist\JY_OMR_Studio\
echo Run File:            %~dp0dist\JY_OMR_Studio\JY_OMR_Studio.exe
echo Copy the entire dist\JY_OMR_Studio folder to ANY Windows PC!
echo ================================================================
pause
