-- SecureSync database schema (SQLite / libSQL / Turso)
-- server.ts runs this file on startup. It is safe to run more than once.

-- Devices registered by each user
CREATE TABLE IF NOT EXISTS devices (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL,             -- email of the owner
  name              TEXT NOT NULL,
  type              TEXT NOT NULL CHECK (type IN ('backpack', 'luggage', 'bicycle', 'vault', 'other')),
  status            TEXT NOT NULL DEFAULT 'DISARMED' CHECK (status IN ('ARMED', 'DISARMED', 'TRIGGERED')),
  battery           INTEGER DEFAULT 100,       -- percent, 0 to 100
  signal            TEXT,                      -- EXCELLENT, GOOD, POOR, DISCONNECTED
  sensitivity       INTEGER DEFAULT 50,        -- vibration level that triggers the alarm
  last_active       TEXT,
  location_name     TEXT,
  location_lat      REAL,
  location_lng      REAL,
  security_pin      TEXT,                      -- 4-digit arm/disarm code
  is_silent_mode    INTEGER DEFAULT 0,         -- 0 = false, 1 = true
  sms_notifications INTEGER DEFAULT 1          -- 0 = false, 1 = true
);

-- Vibration alerts raised by the devices
CREATE TABLE IF NOT EXISTS alert_logs (
  id              TEXT PRIMARY KEY,
  device_id       TEXT NOT NULL,
  device_name     TEXT,
  timestamp       TEXT,
  vibration_level INTEGER,                     -- percent, 0 to 100
  status          TEXT NOT NULL CHECK (status IN ('CRITICAL', 'WARNING', 'SYSTEM')),
  message         TEXT,
  resolved        INTEGER DEFAULT 0,           -- 0 = open, 1 = resolved
  resolved_at     TEXT,
  FOREIGN KEY (device_id) REFERENCES devices (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_devices_user_id ON devices (user_id);
CREATE INDEX IF NOT EXISTS idx_alert_logs_device_id ON alert_logs (device_id);
