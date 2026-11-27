@echo off
echo =====================================================================
echo  Starting BakiBahi in Full-Stack Dev Mode (FastAPI + Vite)
echo =====================================================================
echo.
start "BakiBahi Backend" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
timeout /t 2 >nul
start "BakiBahi Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo Both servers started!
echo Frontend: http://localhost:5173
echo Backend API: http://127.0.0.1:8000
