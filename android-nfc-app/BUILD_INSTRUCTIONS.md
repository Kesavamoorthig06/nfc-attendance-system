# NFC Attendance App - Build Instructions

## Prerequisites
1. Install Android Studio: https://developer.android.com/studio
2. Install Java JDK 17 or higher

## Build Steps

### Option 1: Using Android Studio (Recommended)
1. Open Android Studio
2. Click "Open an Existing Project"
3. Navigate to: `c:\Users\viper\OneDrive\Desktop\rfid-detect\android-nfc-app`
4. Wait for Gradle sync to complete
5. Click **Build > Build Bundle(s) / APK(s) > Build APK(s)**
6. APK will be in: `app/build/outputs/apk/debug/app-debug.apk`

### Option 2: Using Command Line (Gradle)
```powershell
cd c:\Users\viper\OneDrive\Desktop\rfid-detect\android-nfc-app
.\gradlew assembleDebug
```

## Install on Phone

### Via ADB:
```powershell
C:\adb\platform-tools\adb.exe install -r app/build/outputs/apk/debug/app-debug.apk
```

### Via File Transfer:
1. Copy `app-debug.apk` to your phone
2. Open file manager, tap the APK
3. Allow "Install from Unknown Sources" if prompted
4. Tap Install

## Setup Backend Connection

**IMPORTANT**: Since your backend runs on `localhost:4000`, you need to setup ADB reverse port forwarding:

```powershell
# Connect phone via USB
C:\adb\platform-tools\adb.exe reverse tcp:4000 tcp:4000
```

This makes your phone's `localhost:4000` point to your PC's backend.

## Usage
1. Open the "NFC Attendance" app on your phone
2. Keep the app open in the background
3. Tap any NFC tag/card/phone
4. The app will automatically:
   - Show the tag UID
   - Send it to your backend at `http://localhost:4000/api/logs`
   - Display a success toast notification

## Troubleshooting

### "NFC Not Available"
- Your phone doesn't have NFC hardware (unlikely for OPPO CPH2569)

### "NFC Disabled"
- Go to Settings > Connected Devices > Connection Preferences > NFC
- Turn on NFC

### "Failed to send"
- Make sure backend is running: `cd backend && npm start`
- Make sure ADB reverse is active: `adb reverse tcp:4000 tcp:4000`
- Check if backend URL is correct in MainActivity.java (line 32)

### Tag detected but not logged
- Check backend logs for errors
- Try tapping the tag again (sometimes first tap wakes NFC)
- Make sure you're tapping close to the NFC antenna (usually top-center of phone back)

## Features
- ✅ Reads ALL NFC tag types (RFID cards, NFC phones, NFC stickers)
- ✅ Extracts tag UID automatically
- ✅ Sends to backend via HTTP POST
- ✅ Works in background (app doesn't need to be in foreground)
- ✅ Shows toast notifications on success/failure
- ✅ Displays last scanned tag

## What It Does
When you tap an NFC tag, the app:
1. Captures the tag UID (unique identifier)
2. Identifies the NFC technology (IsoDep, NfcA, MifareClassic, etc.)
3. POSTs to backend: `POST http://localhost:4000/api/logs`
   ```json
   {
     "tagId": "04A1B2C3D4E5F6",
     "tech": "NfcA",
     "deviceName": "OPPO CPH2569",
     "rawPayload": {
       "source": "android-app",
       "timestamp": 1732556789123
     }
   }
   ```
4. Backend stores it in SQLite
5. Dashboard shows it in real-time

## Next Steps After Install
1. Start backend: `cd backend && npm start`
2. Start dashboard: `cd dashboard && npm run dev`
3. Setup ADB reverse: `adb reverse tcp:4000 tcp:4000`
4. Open NFC Attendance app on phone
5. Tap any NFC card/tag/phone
6. Watch it appear on dashboard! 🎉
