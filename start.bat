@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "" "http://localhost:8000"
  py -m http.server 8000
) else (
  where python >nul 2>nul
  if errorlevel 1 (
    echo Install Python 3 first from python.org, then run this again.
    pause
    exit /b 1
  )
  start "" "http://localhost:8000"
  python -m http.server 8000
)
pause
