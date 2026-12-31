@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"

set "APP_FILE=app.py"
set "APP_PORT=8501"
if /i "%~1"=="admin" (
    set "APP_FILE=admin.py"
    set "APP_PORT=8502"
)

echo.
echo   OnEnglish  http://localhost:%APP_PORT%
echo.
python -c "from importlib.metadata import version; from packaging.version import Version; import sys; sys.exit(0 if Version('1.54') <= Version(version('streamlit')) < Version('2') else 1)" >nul 2>nul
if errorlevel 1 (
    echo   필요한 패키지를 설치합니다. 잠시 기다려 주세요.
    python -m pip install -r requirements.txt
    if errorlevel 1 (
        echo   설치에 실패했습니다. Python 설치와 인터넷 연결을 확인해 주세요.
        pause
        exit /b 1
    )
)

if not exist ".streamlit\secrets.toml" (
    if "%APP_FILE%"=="admin.py" (
        if not defined ADMIN_PASSWORD echo   관리자 로그인은 ADMIN_PASSWORD 설정이 필요합니다.
    ) else (
        echo   API 키 없이도 체험 대화를 이용할 수 있어요.
    )
)

rem Reopen an already running local server without interrupting other students.
python -c "import sys, urllib.request as u, webbrowser as w; url='http://localhost:%APP_PORT%/'; ok=u.urlopen(url+'_stcore/health',timeout=1).read(8)==b'ok'; sys.exit(0 if ok and w.open(url) else 1)" >nul 2>nul
if not errorlevel 1 exit /b 0
python -m streamlit run %APP_FILE% --server.address localhost --server.port %APP_PORT% --server.headless=false
echo.
echo   OnEnglish가 종료되었습니다.
pause
