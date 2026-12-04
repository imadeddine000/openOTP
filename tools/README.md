# tools/ — emulator smoke-test helpers

Small, throwaway helpers used to run the openOTP Android gateway on the local
emulator against a locally-running server. Nothing here is required to build or
run openOTP in production.

## seed-db.js

Preloads `server/data/db.json` (create-on-first-run, git-ignored) with:

- one dashboard/gateway user (`device@openotp.local`, role `admin`) whose
  primary API key matches the key already stored in the app's
  SharedPreferences, so the app can authenticate without being reconfigured;
- the matching `devices` record for the device id stored by the app.

Run it **before** starting the server (the store reads the JSON file at boot):

```bash
node tools/seed-db.js
```

## Screenshots

Captured from the `openotp` AVD (Android 14, `sdk_gphone64_x86_64`) while
verifying the gateway end to end, in chronological order:

| File | What it shows |
| --- | --- |
| `01-sim-cards-page.png` | SIM Cards tab — the emulator's T-Mobile SIM detected via `SubscriptionManager` |
| `02-gateway-stale-config.png` | Gateway tab before reconfiguration — stale server URL from a previous session |
| `03-gateway-url-updated.png` | Server URL repointed at `http://10.0.2.2:3001/` (emulator alias for the host) |
| `04-gateway-registered.png` | Device successfully registered against the local server |
| `05-gateway-final.png` | Final connected state with the new device id and the activity log |

## How the run was performed

```bash
# 1. server (port 3001)
node tools/seed-db.js
PORT=3001 node server/src/index.js

# 2. emulator
%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe -avd openotp
adb wake + unlock, then launch the installed app
adb shell am start -n com.otpsystem.app/.MainActivity

# 3. permissions the UI requests at first launch
adb shell pm grant com.otpsystem.app android.permission.SEND_SMS
adb shell pm grant com.otpsystem.app android.permission.RECEIVE_SMS
adb shell pm grant com.otpsystem.app android.permission.POST_NOTIFICATIONS

# 4. queue an SMS through the client API; the app polls every 15s, sends it
curl -X POST http://localhost:3001/api/v1/messages \
  -H "x-api-key: <client api key>" -H 'Content-Type: application/json' \
  -d '{"to":"+15551234567","message":"openOTP emulator smoke test"}'
```

The queued message ends up `delivered` once the device reports back through
`PATCH /gateway/devices/:id/sms-status`.
