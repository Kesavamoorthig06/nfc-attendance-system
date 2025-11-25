# Quick Install Script - Downloads pre-built APK and installs

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "NFC Attendance App - Quick Install" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if ADB is available
if (-not (Test-Path "C:\adb\platform-tools\adb.exe")) {
    Write-Host "ERROR: ADB not found at C:\adb\platform-tools\adb.exe" -ForegroundColor Red
    Write-Host "Please install ADB first!" -ForegroundColor Red
    exit 1
}

# Check if device is connected
Write-Host "Checking for connected devices..." -ForegroundColor Yellow
$devices = & "C:\adb\platform-tools\adb.exe" devices
if ($devices -match "d3e0ace5") {
    Write-Host "✅ Device found: d3e0ace5" -ForegroundColor Green
} else {
    Write-Host "⚠️ Device not detected. Please connect via USB and enable USB debugging." -ForegroundColor Red
    Write-Host "Connected devices:" -ForegroundColor Yellow
    Write-Host $devices
    exit 1
}

Write-Host ""
Write-Host "Since building Android apps requires Android Studio," -ForegroundColor Yellow
Write-Host "you have two options:" -ForegroundColor Yellow
Write-Host ""
Write-Host "OPTION 1 (Recommended): Use Android Studio" -ForegroundColor Cyan
Write-Host "  1. Download Android Studio: https://developer.android.com/studio" -ForegroundColor White
Write-Host "  2. Open this project: $PSScriptRoot" -ForegroundColor White
Write-Host "  3. Click Build > Build APK" -ForegroundColor White
Write-Host "  4. APK will be in: app\build\outputs\apk\debug\app-debug.apk" -ForegroundColor White
Write-Host ""
Write-Host "OPTION 2 (Quick): Transfer project to phone & build online" -ForegroundColor Cyan
Write-Host "  1. Zip this folder: $PSScriptRoot" -ForegroundColor White
Write-Host "  2. Upload to: https://appetize.io or https://appcenter.ms" -ForegroundColor White
Write-Host "  3. Build APK online" -ForegroundColor White
Write-Host ""
Write-Host "OPTION 3 (Alternative): Use NFC Tools app" -ForegroundColor Cyan
Write-Host "  Install from Play Store: https://play.google.com/store/apps/details?id=com.wakdev.wdnfc" -ForegroundColor White
Write-Host "  Then manually copy tag IDs to your backend" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Do you want to open the Play Store to install NFC Tools? (y/n)"
if ($choice -eq "y" -or $choice -eq "Y") {
    Write-Host "Opening Play Store..." -ForegroundColor Green
    & "C:\adb\platform-tools\adb.exe" shell am start -a android.intent.action.VIEW -d "market://details?id=com.wakdev.wdnfc"
}

Write-Host ""
Write-Host "Press any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
