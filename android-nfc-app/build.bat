@echo off
echo ========================================
echo NFC Attendance App - Quick Build Script
echo ========================================
echo.

echo Checking if Android Studio is installed...
if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" (
    set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
    echo Found Android Studio Java
) else if exist "%LOCALAPPDATA%\Android\Sdk\platforms" (
    echo Android SDK found
) else (
    echo ERROR: Android Studio not found!
    echo Please install Android Studio from: https://developer.android.com/studio
    echo.
    pause
    exit /b 1
)

echo.
echo Building APK...
echo This will take 2-3 minutes on first build...
echo.

cd /d "%~dp0"

if not exist "gradlew.bat" (
    echo Installing Gradle Wrapper...
    gradle wrapper --gradle-version 8.0
)

echo.
echo Running Gradle build...
call gradlew.bat assembleDebug

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo ✅ BUILD SUCCESSFUL!
    echo ========================================
    echo.
    echo APK Location:
    echo %~dp0app\build\outputs\apk\debug\app-debug.apk
    echo.
    echo To install on phone:
    echo C:\adb\platform-tools\adb.exe install -r app\build\outputs\apk\debug\app-debug.apk
    echo.
) else (
    echo.
    echo ========================================
    echo ❌ BUILD FAILED
    echo ========================================
    echo.
    echo Please install Android Studio and try again:
    echo https://developer.android.com/studio
    echo.
)

pause
