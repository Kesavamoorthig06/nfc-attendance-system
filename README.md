# NFC Log Dashboard

A minimal end-to-end setup for capturing NFC scans from an Android device (connected over USB/ADB) and storing the readings in a database-backed log service. The dashboard is built in React (Vite) and the backend is Node.js + SQLite.

## Project Layout

```
rfid-detect/
├── backend/          # Node.js REST API + SQLite storage
└── dashboard/        # React dashboard (Vite)
```

Backend listens on **port 4000** by default. The dashboard runs on **port 5173** when using `npm run dev`.

---

## Prerequisites

- Node.js 18+
- npm 9+
- Android device with:
  - NFC hardware
  - Android 13 or newer
  - Chrome 89+
  - Developer Options + USB debugging enabled
- USB cable to connect the phone to the development machine
- Optional: SQLite CLI if you want to inspect the database directly

---

## Installation

From the project root:

```powershell
# Install backend dependencies
cd backend
npm install

# Install dashboard dependencies
cd ..\dashboard
npm install
```

---

## Running the Services

### 1. Start the backend (port 4000)

```powershell
cd backend
npm start
```

On first run, a SQLite file is created at `backend/data/nfc_logs.sqlite` and the `logs` table is bootstrapped automatically.

### 2. Start the dashboard (port 5173)

```powershell
cd dashboard
npm run dev
```

The Vite dev server prints the local and network URLs. The dashboard expects the backend on `http://localhost:4000` by default.

---

## Bridge Phone ↔ PC with ADB

To allow the Android device to reach localhost services running on your PC, use **ADB reverse port forwarding** while the phone is connected via USB.

```powershell
# List devices (make sure your phone is authorized)
adb devices

# Expose backend port 4000 to the device
adb reverse tcp:4000 tcp:4000

# Expose dashboard port 5173 to the device
adb reverse tcp:5173 tcp:5173
```

After running the above, open Chrome **on the phone** and visit:

- `http://localhost:5173` for the dashboard
- The dashboard will send API calls to `http://localhost:4000`

Keep the USB connection active while testing. You can use `chrome://inspect` in desktop Chrome to mirror the phone’s browser and view console logs.

---

## Using the Dashboard

1. Open the dashboard in Chrome on the Android device (after ADB reverse).
2. Tap **Start NFC Listening**.
   - The browser requests permission to access the NFC hardware.
   - Once granted, it enters continuous listening mode.
3. Tap NFC tags to the back of the phone.
   - Each detection is sent to the backend and stored.
   - The log table refreshes automatically (or via the **Refresh Logs** button).
4. Use the **Clear Logs** button to wipe the database (for test resets).

### Log Schema

Each record stored in SQLite contains:

| Column       | Description                             |
|--------------|-----------------------------------------|
| `id`         | Auto-increment primary key              |
| `tag_id`     | Parsed tag identifier / payload string  |
| `tech`       | Reported NFC record type (if available) |
| `device_name`| Browser UA string (simple fingerprint)  |
| `raw_payload`| JSON string of decoded NDEF records     |
| `created_at` | UTC timestamp (server generated)        |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Web NFC not supported` message | Verify you are using Chrome on Android 13+ and the phone has NFC hardware. |
| Phone can’t reach dashboard/backend | Re-run the `adb reverse` commands; ensure USB debugging is allowed. |
| Backend port already in use | Stop other Node instances: `Get-Process node | Stop-Process -Force`. |
| Need to inspect database | `sqlite3 backend/data/nfc_logs.sqlite "SELECT * FROM logs;"` |

---

## Next Steps

- Add authentication or tagging metadata.
- Stream updates over WebSockets for instant updates.
- Export logs as CSV from the dashboard.
- Integrate with a larger attendance or access-control system.

Enjoy building! 📡
