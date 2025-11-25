@echo off
echo ========================================
echo Installing NFC Attendance App on Phone
echo ========================================
echo.

set APK_PATH=%~dp0app\build\outputs\apk\debug\app-debug.apk

if not exist "%APK_PATH%" (
    echo ERROR: APK not found!
    echo Please build the app first by running: build.bat
    echo.
    pause
    exit /b 1
)

echo Checking ADB connection...
C:\adb\platform-tools\adb.exe devices

echo.
echo Installing app...
C:\adb\platform-tools\adb.exe install -r "%APK_PATH%"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo ✅ APP INSTALLED SUCCESSFULLY!
    echo ========================================
    echo.
    echo Setting up port forwarding...
    C:\adb\platform-tools\adb.exe reverse tcp:4000 tcp:4000
    echo.
    echo Next steps:
    echo 1. Open "NFC Attendance" app on your phone
    echo 2. Make sure backend is running: cd backend ^&^& npm start
    echo 3. Tap any NFC tag/card
    echo 4. Watch it appear on dashboard!
    echo.
) else (
    echo.
    echo ========================================
    echo ❌ INSTALLATION FAILED
    echo ========================================
    echo.
    echo Troubleshooting:
    echo 1. Make sure USB debugging is enabled
    echo 2. Check if phone is connected: adb devices
    echo 3. Allow "Install from Unknown Sources" on phone
    echo.
)

pause
