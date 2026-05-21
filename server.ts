/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@libsql/client";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialize Turso database client (fallback to simple local file database to guarantee 100% functional stateful storage immediately!)
let dbClient: any = null;

function getDb() {
  if (!dbClient) {
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    const tursoToken = process.env.TURSO_AUTH_TOKEN;

    if (tursoUrl) {
      console.log(`🔌 Securing connection to Turso cloud: ${tursoUrl}`);
      dbClient = createClient({
        url: tursoUrl,
        authToken: tursoToken,
      });
    } else {
      console.log("📂 No Turso cloud parameters found. Provisioning local sandbox SQLite instance (file:securesync.db).");
      dbClient = createClient({
        url: "file:securesync.db",
      });
    }
  }
  return dbClient;
}

// Bootstrap table schemas upon server initialization
async function initDatabase() {
  const db = getDb();
  try {
    // 1. Devices schema
    await db.execute(`
      CREATE TABLE IF NOT EXISTS devices (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        name TEXT,
        type TEXT,
        status TEXT,
        battery INTEGER,
        signal TEXT,
        sensitivity INTEGER,
        last_active TEXT,
        location_name TEXT,
        location_lat REAL,
        location_lng REAL,
        security_pin TEXT,
        is_silent_mode INTEGER,
        sms_notifications INTEGER
      )
    `);

    // 2. Alert logs schema
    await db.execute(`
      CREATE TABLE IF NOT EXISTS alert_logs (
        id TEXT PRIMARY KEY,
        device_id TEXT,
        device_name TEXT,
        timestamp TEXT,
        vibration_level INTEGER,
        status TEXT,
        message TEXT,
        resolved INTEGER,
        resolved_at TEXT
      )
    `);

    console.log("🛡️ SecureSync DB tables verified and initialized successfully.");
  } catch (err) {
    console.error("❌ Database boostrap failure:", err);
  }
}

// Seed helper if DB is fresh
async function seedDefaultDataIfRequired(userId: string) {
  const db = getDb();
  try {
    const existing = await db.execute({
      sql: "SELECT id FROM devices WHERE user_id = ?",
      args: [userId],
    });

    if (existing.rows.length === 0) {
      console.log(`🌱 Seeding initial demonstration DIY nodes for account identity: ${userId}`);
      
      // Default Devices seed
      const devices = [
        {
          id: `${userId}-dev-01`,
          name: "Anti-Theft Backpack",
          type: "backpack",
          status: "ARMED",
          battery: 89,
          signal: "EXCELLENT",
          sensitivity: 60,
          lastActive: "Just now",
          location_name: "Downtown Coffee House",
          location_lat: 37.7749,
          location_lng: -122.4194,
          security_pin: "1234",
          is_silent_mode: 0,
          sms_notifications: 1
        },
        {
          id: `${userId}-dev-02`,
          name: "Commuter Bicycle",
          type: "bicycle",
          status: "DISARMED",
          battery: 45,
          signal: "GOOD",
          sensitivity: 80,
          lastActive: "15m ago",
          location_name: "Campus Bike Rack B-3",
          location_lat: 37.7891,
          location_lng: -122.4014,
          security_pin: "0000",
          is_silent_mode: 0,
          sms_notifications: 1
        },
        {
          id: `${userId}-dev-03`,
          name: "Main Travel Case",
          type: "luggage",
          status: "TRIGGERED",
          battery: 92,
          signal: "POOR",
          sensitivity: 45,
          lastActive: "2m ago",
          location_name: "Union Terminal Transit Hub",
          location_lat: 37.7628,
          location_lng: -122.4349,
          security_pin: "9988",
          is_silent_mode: 0,
          sms_notifications: 1
        }
      ];

      for (const d of devices) {
        await db.execute({
          sql: `
            INSERT INTO devices (
              id, user_id, name, type, status, battery, signal, sensitivity, 
              last_active, location_name, location_lat, location_lng, 
              security_pin, is_silent_mode, sms_notifications
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            d.id, userId, d.name, d.type, d.status, d.battery, d.signal, d.sensitivity,
            d.lastActive, d.location_name, d.location_lat, d.location_lng,
            d.security_pin, d.is_silent_mode, d.sms_notifications
          ]
        });
      }

      // Default Alert Logs seed
      const alerts = [
        {
          id: `seed-alert-01-${userId}`,
          device_id: `${userId}-dev-03`,
          device_name: "Main Travel Case",
          timestamp: "2 minutes ago",
          vibration_level: 88,
          status: "CRITICAL",
          message: "High-magnitude vibration detected on bag! Device movement triggered alarm.",
          resolved: 0
        },
        {
          id: `seed-alert-02-${userId}`,
          device_id: `${userId}-dev-01`,
          device_name: "Anti-Theft Backpack",
          timestamp: "1 hour ago",
          vibration_level: 62,
          status: "WARNING",
          message: "Minor vibration spike recorded. Device stable but alert logs initialized.",
          resolved: 1,
          resolved_at: "58m ago"
        }
      ];

      for (const a of alerts) {
        await db.execute({
          sql: `
            INSERT INTO alert_logs (
              id, device_id, device_name, timestamp, vibration_level, status, message, resolved, resolved_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            a.id, a.device_id, a.device_name, a.timestamp, a.vibration_level, a.status, a.message, a.resolved, a.resolved_at || null
          ]
        });
      }
      console.log(`✅ successfully seeded baseline records for ${userId}`);
    }
  } catch (err) {
    console.warn("⚠️ Data seed skip/warn:", err);
  }
}

// REST API endpoint logic:

// Retrieve security devices
app.get("/api/devices", async (req, res) => {
  const userId = (req.query.userId as string) || "azamishak1224@gmail.com";
  await seedDefaultDataIfRequired(userId);
  
  const db = getDb();
  try {
    const result = await db.execute({
      sql: "SELECT * FROM devices WHERE user_id = ?",
      args: [userId],
    });

    const parsedDevices = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      status: row.status,
      battery: Number(row.battery),
      signal: row.signal,
      sensitivity: Number(row.sensitivity),
      lastActive: row.last_active,
      location: {
        name: row.location_name,
        lat: Number(row.location_lat),
        lng: Number(row.location_lng),
      },
      securityPin: row.security_pin,
      isSilentMode: Boolean(row.is_silent_mode),
      smsNotifications: Boolean(row.sms_notifications),
    }));

    res.json({ success: true, devices: parsedDevices });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update or write sensor devices
app.post("/api/devices", async (req, res) => {
  const userId = (req.body.userId as string) || "azamishak1224@gmail.com";
  const dev = req.body.device;
  if (!dev) {
    res.status(400).json({ success: false, error: "Missing device payload." });
    return;
  }

  const db = getDb();
  try {
    // Insert or Replace syntax
    await db.execute({
      sql: `
        INSERT INTO devices (
          id, user_id, name, type, status, battery, signal, sensitivity, 
          last_active, location_name, location_lat, location_lng, 
          security_pin, is_silent_mode, sms_notifications
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          type = excluded.type,
          status = excluded.status,
          battery = excluded.battery,
          signal = excluded.signal,
          sensitivity = excluded.sensitivity,
          last_active = excluded.last_active,
          location_name = excluded.location_name,
          location_lat = excluded.location_lat,
          location_lng = excluded.location_lng,
          security_pin = excluded.security_pin,
          is_silent_mode = excluded.is_silent_mode,
          sms_notifications = excluded.sms_notifications
      `,
      args: [
        dev.id,
        userId,
        dev.name,
        dev.type,
        dev.status,
        dev.battery,
        dev.signal,
        dev.sensitivity,
        dev.lastActive,
        dev.location?.name || "Downtown",
        dev.location?.lat || 37.7749,
        dev.location?.lng || -122.4194,
        dev.securityPin,
        dev.isSilentMode ? 1 : 0,
        dev.smsNotifications ? 1 : 0,
      ],
    });

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Remove devices
app.delete("/api/devices/:id", async (req, res) => {
  const devId = req.params.id;
  const db = getDb();
  try {
    await db.execute({
      sql: "DELETE FROM devices WHERE id = ?",
      args: [devId],
    });
    // Cascade alerts deletions in memory/storage
    await db.execute({
      sql: "DELETE FROM alert_logs WHERE device_id = ?",
      args: [devId],
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Fetch historical and current log triggers
app.get("/api/alerts", async (req, res) => {
  const userId = (req.query.userId as string) || "azamishak1224@gmail.com";
  const db = getDb();
  try {
    // Collect associated alerts for their registered devices
    const result = await db.execute({
      sql: `
        SELECT alert_logs.* 
        FROM alert_logs 
        JOIN devices ON alert_logs.device_id = devices.id 
        WHERE devices.user_id = ?
        ORDER BY alert_logs.rowid DESC
      `,
      args: [userId],
    });

    const parsedLogs = result.rows.map((row: any) => ({
      id: row.id,
      deviceId: row.device_id,
      deviceName: row.device_name,
      timestamp: row.timestamp,
      vibrationLevel: Number(row.vibration_level),
      status: row.status,
      message: row.message,
      resolved: Boolean(row.resolved),
      resolvedAt: row.resolved_at || undefined,
    }));

    res.json({ success: true, alerts: parsedLogs });
  } catch (err: any) {
    // If table relation is completely fresh, output empty array
    res.json({ success: true, alerts: [] });
  }
});

// Create new dynamic sensor spike log
app.post("/api/alerts", async (req, res) => {
  const alert = req.body.alert;
  if (!alert) {
    res.status(400).json({ success: false, error: "Missing log object." });
    return;
  }

  const db = getDb();
  try {
    await db.execute({
      sql: `
        INSERT INTO alert_logs (
          id, device_id, device_name, timestamp, vibration_level, status, message, resolved, resolved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        alert.id,
        alert.deviceId,
        alert.deviceName,
        alert.timestamp,
        alert.vibrationLevel,
        alert.status,
        alert.message,
        alert.resolved ? 1 : 0,
        alert.resolvedAt || null,
      ],
    });

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Resolve state triggers
app.post("/api/alerts/resolve", async (req, res) => {
  const { alertId, deviceId, resolvedAt } = req.body;
  const db = getDb();
  try {
    if (alertId) {
      await db.execute({
        sql: "UPDATE alert_logs SET resolved = 1, resolved_at = ? WHERE id = ?",
        args: [resolvedAt || "Just now", alertId],
      });
    } else if (deviceId) {
      // Resolve all triggers on single dismount/disarm
      await db.execute({
        sql: "UPDATE alert_logs SET resolved = 1, resolved_at = ? WHERE device_id = ?",
        args: [resolvedAt || "Just now", deviceId],
      });
    } else {
      // Resolve everything unhandled
      await db.execute({
        sql: "UPDATE alert_logs SET resolved = 1, resolved_at = ?",
        args: [resolvedAt || "Just now"],
      });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Flush clear out resolved alerts
app.post("/api/alerts/clear-resolved", async (req, res) => {
  const db = getDb();
  try {
    await db.execute("DELETE FROM alert_logs WHERE resolved = 1");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Boot and mount development server
async function startServer() {
  await initDatabase();

  if (process.env.NODE_ENV !== "production") {
    // Mounting Vite middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Static distribution assets
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`📡 SecureSync Server live operational on http://localhost:${PORT}`);
  });
}

startServer();
