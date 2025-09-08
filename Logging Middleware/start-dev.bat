@echo off
REM Start both backend and frontend servers for development
REM This batch script starts both servers in separate command windows

echo 🚀 Starting Campus Logs MERN Stack Application...

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js first.
    pause
    exit /b 1
)

echo 📊 Checking dependencies...

REM Start backend server
echo 🔧 Preparing Backend Server...
cd backend
if not exist "node_modules" (
    echo 📦 Installing backend dependencies...
    npm install
)

echo 🚀 Starting backend on port 5000...
start "Backend Server" cmd /k "npm run dev"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend server
echo 🎨 Preparing Frontend Server...
cd ..\frontend
if not exist "node_modules" (
    echo 📦 Installing frontend dependencies...
    npm install
)

echo 🚀 Starting frontend on port 3000...
start "Frontend Server" cmd /k "npm start"

REM Display information
echo.
echo ✅ Both servers are starting up!
echo.
echo 📍 Application URLs:
echo    Frontend: http://localhost:3000
echo    Backend API: http://localhost:5000
echo    Health Check: http://localhost:5000/health
echo.
echo ⚡ Both servers will open in separate command windows.
echo    Close the command windows to stop the servers.
echo.
echo 🔧 You can also run them separately:
echo    Backend: cd backend ^&^& npm run dev
echo    Frontend: cd frontend ^&^& npm start
echo.

pause
