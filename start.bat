@echo off
echo =====================================================================
echo  Starting BakiBahi (बाक़ीबही) - Voice-First Intelligent Ledger
echo  Designed for Kirana & Small Businesses in India
echo =====================================================================
echo.
cd /d "%~dp0backend"
echo Starting FastAPI Backend + Frontend at http://127.0.0.1:8000 ...
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
pause
