/**
 * One-off seeding helper for the openOTP server store.
 * Creates a dashboard/gateway user whose primary API key matches the key the
 * Android app has stored, plus the device record for the id already saved in
 * the emulator's SharedPreferences (so reconnect/heartbeat/claim succeed).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SERVER_DIR = path.join(__dirname, '..', 'server');
const DATA_DIR = path.join(SERVER_DIR, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const APP_API_KEY = 'sk_bd001e24a56617be70a2c5acde322a70932991f5c5f812ad';
const APP_DEVICE_ID = '80926b21-c46c-47ff-af24-03bfeb5e45b8';

const db = { users: {}, devices: {}, messages: {}, batches: {} };
if (fs.existsSync(DB_FILE)) Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));

const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync('openotp123', salt, 64).toString('hex');
const userId = crypto.randomUUID();

db.users[userId] = {
  id: userId,
  email: 'device@openotp.local',
  salt,
  hash,
  role: 'admin',
  apiKey: APP_API_KEY,
  apiKeys: [],
  enabled: true,
  createdAt: Date.now(),
};

db.devices[APP_DEVICE_ID] = {
  id: APP_DEVICE_ID,
  user: userId,
  name: 'Android Emulator (openotp AVD)',
  brand: 'google',
  manufacturer: 'Google',
  model: 'sdk_gphone64_x86_64',
  os: 'android',
  osVersion: '14',
  osApiLevel: 34,
  appVersionName: '1.0',
  enabled: true,
  lastSeenAt: Date.now(),
  sentSMSCount: 0,
  receivedSMSCount: 0,
  simInfo: null,
  createdAt: Date.now(),
};

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
fs.writeFileSync(DB_FILE, JSON.stringify(db), 'utf8');

console.log('seeded', DB_FILE);
console.log('user   :', userId, db.users[userId].email, 'apiKey=' + APP_API_KEY);
console.log('device :', APP_DEVICE_ID);
