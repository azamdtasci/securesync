/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import { createClient } from "@libsql/client";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;
const DEFAULT_USER_ID = "demo@securesync.local";

// Uses Turso when configured, otherwise a local SQLite file
let dbClient: any = null;

function getDb() {
  if (!dbClient) {
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    const tursoToken = process.env.TURSO_AUTH_TOKEN;

    if (tursoUrl) {
      console.log(`Connecting to database: ${tursoUrl}`);
      dbClient = createClient({
        url: tursoUrl,
        authToken: tursoToken,
      });
    } else {
      console.log("TURSO_DATABASE_URL not set, using local file securesync.db");
      dbClient = createClient({
        url: "file:securesync.db",
      });
    }
  }
  return dbClient;
}

// Create tables from database/schema.sql
async function initDatabase() {
  const db = getDb();
  try {
    const schemaPath = path.join(process.cwd(), "database", "schema.sql");
    await db.executeMultiple(fs.readFileSync(schemaPath, "utf-8"));

    console.log("Database tables ready");
  } catch (err) {
    console.error("Database setup failed:", err);
  }
}

// Add sample devices for a user who has none
async function seedDefaultDataIfRequired(userId: string) {
  const db = getDb();
  try {
    const existing = await db.execute({
      sql: "SELECT id FROM devices WHERE user_id = ?",
      args: [userId],
    });

    if (existing.rows.length === 0) {
      console.log(`Adding sample data for ${userId}`);
      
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
    }
  } catch (err) {
    console.warn("Could not add sample data:", err);
  }
}

// API routes

// List devices
app.get("/api/devices", async (req, res) => {
  const userId = (req.query.userId as string) || DEFAULT_USER_ID;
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

// Create or update a device
app.post("/api/devices", async (req, res) => {
  const userId = (req.body.userId as string) || DEFAULT_USER_ID;
  const dev = req.body.device;
  if (!dev) {
    res.status(400).json({ success: false, error: "Missing device payload." });
    return;
  }

  const db = getDb();
  try {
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

// Delete a device and its alerts
app.delete("/api/devices/:id", async (req, res) => {
  const devId = req.params.id;
  const db = getDb();
  try {
    await db.execute({
      sql: "DELETE FROM devices WHERE id = ?",
      args: [devId],
    });
    await db.execute({
      sql: "DELETE FROM alert_logs WHERE device_id = ?",
      args: [devId],
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// List alerts
app.get("/api/alerts", async (req, res) => {
  const userId = (req.query.userId as string) || DEFAULT_USER_ID;
  const db = getDb();
  try {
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
    res.json({ success: true, alerts: [] });
  }
});

// Create an alert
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

// Resolve one alert, all alerts for a device, or all alerts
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
      await db.execute({
        sql: "UPDATE alert_logs SET resolved = 1, resolved_at = ? WHERE device_id = ?",
        args: [resolvedAt || "Just now", deviceId],
      });
    } else {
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

// Delete resolved alerts
app.post("/api/alerts/clear-resolved", async (req, res) => {
  const db = getDb();
  try {
    await db.execute("DELETE FROM alert_logs WHERE resolved = 1");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

async function startServer() {
  await initDatabase();

  if (process.env.NODE_ENV !== "production") {
    // Development: serve the client through Vite
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve the built client
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SecureSync running on http://localhost:${PORT}`);
  });
}

startServer();
