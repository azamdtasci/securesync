/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { SecurityDevice, AlertLog, VibrationReading } from "./types";
import { DashboardMetrics } from "./components/DashboardMetrics";
import { DeviceList } from "./components/DeviceList";
import { DeviceSimulator } from "./components/DeviceSimulator";
import { VibrationChart } from "./components/VibrationChart";
import { DeviceLocationMap } from "./components/DeviceLocationMap";
import { AlertLogList } from "./components/AlertLogList";
import { LoginSim } from "./components/LoginSim";
import { useUser, useAuth, SignOutButton } from "@clerk/clerk-react";
import {
  Shield,
  Activity,
  Cpu,
  Map,
  ShieldAlert,
  HelpCircle,
  X,
  LogOut,
  User,
  Database,
} from "lucide-react";

interface AppContentProps {
  isClerkActive: boolean;
  onLogoutBypass?: () => void;
  bypassUserEmail?: string;
}

export default function AppContent({
  isClerkActive,
  onLogoutBypass,
  bypassUserEmail,
}: AppContentProps) {
  // Obtain Clerk authentication if active
  const { isLoaded: isClerkLoaded, isSignedIn: isClerkSignedIn, user: clerkUser } = isClerkActive ? useUser() : { isLoaded: true, isSignedIn: false, user: null };
  const { signOut: clerkSignOut } = isClerkActive ? useAuth() : { signOut: () => {} };

  // Calculate active target user
  const activeUserEmail = isClerkActive && clerkUser
    ? clerkUser.primaryEmailAddress?.emailAddress || "clerk-user@securesync.internal"
    : bypassUserEmail || "guest-admin@securesync.internal";

  const [devices, setDevices] = useState<SecurityDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [logs, setLogs] = useState<AlertLog[]>([]);
  const [dbMode, setDbMode] = useState<"TURSO" | "SQLITE">("SQLITE");
  const [isSyncing, setIsSyncing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Live real-time vibration streaming variables
  const [vibeData, setVibeData] = useState<VibrationReading[]>([]);
  const [currentVibration, setCurrentVibration] = useState(0);
  const vibrationSpikeRef = useRef<number>(0);

  // SMS Notification simulation container
  const [mockSmsLogs, setMockSmsLogs] = useState<string[]>([
    "📂 SecureSync Database Hub connected.",
  ]);

  // Geolocation states
  const [currentUserLocation, setCurrentUserLocation] = useState<GeolocationCoordinates | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState(false);

  // Modal explanation overlay
  const [showExplanation, setShowExplanation] = useState(false);

  // Get active selected device
  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];

  // Load state from backend API (Turso or local SQLite fallback)
  const fetchTelemetryData = async (userId: string) => {
    setIsLoading(true);
    try {
      const devRes = await fetch(`/api/devices?userId=${encodeURIComponent(userId)}`);
      const devData = await devRes.json();
      if (devData.success) {
        setDevices(devData.devices);
        if (devData.devices.length > 0) {
          setSelectedDeviceId(devData.devices[0].id);
        }
      }

      const alertRes = await fetch(`/api/alerts?userId=${encodeURIComponent(userId)}`);
      const alertData = await alertRes.json();
      if (alertData.success) {
        setLogs(alertData.alerts);
      }

      // Check the environment configuration via custom ping header to identify current driver
      const configRes = await fetch("/api/devices?userId=test");
      // If we got true response, check if turso url variable exists
      const isTurso = ((import.meta as any).env?.VITE_TURSO_DATABASE_URL) || (typeof process !== "undefined" && process?.env?.TURSO_DATABASE_URL);
      setDbMode(isTurso ? "TURSO" : "SQLITE");

    } catch (err) {
      console.error("Failed to fetch dashboard data from secure Turso proxy API:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Sync telemetry queries to Database service
  useEffect(() => {
    if (activeUserEmail) {
      fetchTelemetryData(activeUserEmail);
    }
  }, [activeUserEmail]);

  // Initialize and run the 20Hz vibration simulator stream
  useEffect(() => {
    if (!selectedDevice) return;

    // Generate initial flat readings
    const initialRecords: VibrationReading[] = Array.from({ length: 25 }, (_, i) => ({
      time: `${i * 2}s`,
      value: Math.random() * 2,
      threshold: selectedDevice.sensitivity,
    }));
    setVibeData(initialRecords);

    const interval = setInterval(() => {
      let nextVibe = Math.random() * 2; // steady micro-noise

      if (vibrationSpikeRef.current > 0) {
        nextVibe = vibrationSpikeRef.current;
        // Exponential decay so the vibration spike returns to baseline gracefully
        vibrationSpikeRef.current = vibrationSpikeRef.current * 0.45;
        if (vibrationSpikeRef.current < 2) {
          vibrationSpikeRef.current = 0;
        }
      }

      setCurrentVibration(nextVibe);

      // Append point to sliding buffer
      setVibeData((prev) => {
        if (prev.length === 0) return [];
        const sliced = prev.slice(1);
        const lastItem = prev[prev.length - 1];
        const nextTimeNum = lastItem ? Number(lastItem.time.replace("s", "")) + 2 : 0;
        return [
          ...sliced,
          {
            time: `${nextTimeNum}s`,
            value: nextVibe,
            threshold: selectedDevice.sensitivity,
          },
        ];
      });
    }, 280);

    return () => clearInterval(interval);
  }, [selectedDeviceId, selectedDevice?.sensitivity]);

  // Save/Update device to DB endpoint
  const saveDeviceToDb = async (updatedDev: SecurityDevice) => {
    setIsSyncing(true);
    try {
      await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: activeUserEmail,
          device: updatedDev,
        }),
      });
    } catch (err) {
      console.warn("DB update failed:", err);
    } finally {
      setTimeout(() => setIsSyncing(false), 200);
    }
  };

  // Handle triggered sensory alerts from either the slider or spike buttons
  const handleTriggerAlert = async (vibrationLevel: number, message: string) => {
    if (!selectedDevice) return;

    const newLog: AlertLog = {
      id: `alert-${Date.now()}`,
      deviceId: selectedDevice.id,
      deviceName: selectedDevice.name,
      timestamp: "Just now",
      vibrationLevel,
      status: "CRITICAL",
      message,
      resolved: false,
    };

    setLogs((prev) => [newLog, ...prev]);

    // Send payload to Turso Backend API
    try {
      await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alert: newLog }),
      });
    } catch (err) {
      console.warn("Database failed to append warning log:", err);
    }
  };

  // Add message to Simulated SMS Gateway
  const addMockSmsLog = (message: string) => {
    if (message === "") {
      setMockSmsLogs([]);
      return;
    }
    setMockSmsLogs((prev) => [message, ...prev.slice(0, 8)]);
  };

  // Resolve specific alert log
  const handleResolveLog = async (logId: string) => {
    setLogs((prev) =>
      prev.map((log) =>
        log.id === logId
          ? { ...log, resolved: true, resolvedAt: "Just now" }
          : log
      )
    );

    try {
      await fetch("/api/alerts/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId: logId, resolvedAt: "Just now" }),
      });
    } catch (e) {}
  };

  // Resolve all logs for a target device when disarmed
  const handleResolveAllForDevice = async (deviceId: string) => {
    setLogs((prev) =>
      prev.map((log) =>
        log.deviceId === deviceId && !log.resolved
          ? { ...log, resolved: true, resolvedAt: "Just now" }
          : log
      )
    );

    try {
      await fetch("/api/alerts/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, resolvedAt: "Just now" }),
      });
    } catch (e) {}
  };

  // Resolve all alerts universally
  const handleResolveAll = async () => {
    setLogs((prev) =>
      prev.map((log) =>
        log.resolved ? log : { ...log, resolved: true, resolvedAt: "Just now" }
      )
    );

    try {
      await fetch("/api/alerts/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolvedAt: "Just now" }),
      });
    } catch (e) {}
  };

  // Flush resolved elements
  const handleClearResolved = async () => {
    setLogs((prev) => prev.filter((log) => !log.resolved));

    try {
      await fetch("/api/alerts/clear-resolved", {
        method: "POST",
      });
    } catch (e) {}
  };

  // Trigger high spike event manually (used by buttons)
  const handleSimulateVibration = async (amount: number) => {
    if (!selectedDevice) return;

    vibrationSpikeRef.current = amount;
    setCurrentVibration(amount);

    if (amount >= selectedDevice.sensitivity) {
      if (selectedDevice.status === "ARMED") {
        const triggeredDev: SecurityDevice = { ...selectedDevice, status: "TRIGGERED" };
        
        // Optimistic UI updates
        setDevices((prev) =>
          prev.map((d) => (d.id === selectedDevice.id ? triggeredDev : d))
        );

        handleTriggerAlert(
          Math.round(amount),
          `High impact vibration (${Math.round(amount)}%) captured on accelerometer channel.`
        );

        addMockSmsLog(
          `🚨 SecureSync ALERT: Excessive vibration detected on '${selectedDevice.name}' near '${selectedDevice.location.name}'! Mag: ${Math.round(amount)}%.`
        );

        saveDeviceToDb(triggeredDev);
      }
    }
  };

  // Register newly designed hardware node
  const handleAddDevice = async (newDev: SecurityDevice) => {
    setDevices((prev) => [...prev, newDev]);
    setSelectedDeviceId(newDev.id);
    addMockSmsLog(`🔧 Custom IoT Node initialized successfully: '${newDev.name}' registered to tracking cluster.`);

    setIsSyncing(true);
    try {
      await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: activeUserEmail,
          device: newDev,
        }),
      });
    } catch (err) {
      console.warn(err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Dismount device node
  const handleRemoveDevice = async (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    setLogs((prev) => prev.filter((l) => l.deviceId !== deviceId));
    if (selectedDeviceId === deviceId) {
      const remaining = devices.filter((d) => d.id !== deviceId);
      if (remaining.length > 0) {
        setSelectedDeviceId(remaining[0].id);
      }
    }

    try {
      await fetch(`/api/devices/${deviceId}`, {
        method: "DELETE",
      });
    } catch (e) {}
  };

  // Toggle arming switch from device list or dashboard
  const handleArmDevice = (deviceId: string, isArm: boolean) => {
    const target = devices.find((d) => d.id === deviceId);
    if (!target) return;

    const updated: SecurityDevice = { ...target, status: isArm ? "ARMED" : "DISARMED" };

    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? updated : d))
    );

    const stateName = isArm ? "ARMED" : "DISARMED";
    addMockSmsLog(`🔐 Node Update: '${target.name}' transitioned to State: ${stateName}.`);
    
    if (!isArm) {
      handleResolveAllForDevice(deviceId);
    }

    saveDeviceToDb(updated);
  };

  // Edit selected device details directly
  const handleUpdateDevice = (updatedFields: Partial<SecurityDevice>) => {
    if (!selectedDevice) return;
    const updated: SecurityDevice = { ...selectedDevice, ...updatedFields };

    setDevices((prev) =>
      prev.map((d) => (d.id === selectedDevice.id ? updated : d))
    );

    saveDeviceToDb(updated);
  };

  // Trigger real browser Geolocation permissions API query
  const handleTriggerLocateUser = () => {
    setIsLocatingUser(true);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your current browser container.");
      setIsLocatingUser(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCurrentUserLocation(position.coords);
        setIsLocatingUser(false);
        addMockSmsLog(
          `🛰️ GPS Tether Secured. Developer console coordinate anchored at: Lat ${position.coords.latitude.toFixed(
            4
          )}, Lng ${position.coords.longitude.toFixed(4)}.`
        );
      },
      (error) => {
        console.warn("Geolocation request rejected by user or sandboxed iframe:", error);
        setIsLocatingUser(false);
        setTimeout(() => {
          setCurrentUserLocation({
            latitude: 37.7749,
            longitude: -122.4194,
            accuracy: 10,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          });
          addMockSmsLog("🛰️ GPS Simulated Anchor (fallback): Lat 37.7749, Lng -122.4194 successfully synched.");
        }, 800);
      }
    );
  };

  const handleSignOutAction = () => {
    if (isClerkActive) {
      clerkSignOut();
    } else if (onLogoutBypass) {
      onLogoutBypass();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 font-mono gap-4">
        <div className="relative">
          <span className="absolute -inset-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 animate-pulse" />
          <div className="p-3 bg-slate-900 border border-indigo-505 rounded-xl text-indigo-400">
            <Cpu className="w-6 h-6 animate-spin" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-slate-200 font-sans font-semibold text-sm">Synchronizing Telemetry Channels</p>
          <p className="text-[10px] text-slate-500 mt-1 max-w-xs uppercase tracking-widest leading-relaxed">Securing database connection and mapping active DIY alert nodes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30 overflow-x-hidden">
      
      {/* Navigation and Top Bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400">
              <Shield className="w-5.5 h-5.5 fill-indigo-400/5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-semibold text-lg text-slate-100 tracking-tight">
                  SecureSync
                </h1>
                <span className="text-[9px] uppercase font-mono tracking-widest bg-emerald-950/40 border border-emerald-800/30 text-emerald-400 px-1.5 py-0.5 rounded font-bold">
                  SQL Enabled
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-550 text-slate-500">DIY SECURITY TRACKING SUITE</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Database indicator */}
            <div className="hidden lg:flex items-center gap-1 px-3 py-1.5 bg-slate-900 border border-slate-800 text-slate-400 rounded-lg font-mono text-xs">
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              <span>DB:</span>
              <span className={`font-bold ${dbMode === "TURSO" ? "text-emerald-400" : "text-amber-400"}`}>
                {dbMode === "TURSO" ? "Turso Cloud" : "Local SQLite"}
              </span>
              {isSyncing && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping ml-1" />
              )}
            </div>

            {/* Authenticated label */}
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono py-1.5 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-300">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span className="max-w-[170px] truncate" title={activeUserEmail}>
                {activeUserEmail}
              </span>
            </div>

            <button
              id="how-it-works-info-btn"
              onClick={() => setShowExplanation(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold bg-slate-905 hover:bg-slate-900 border border-slate-800 text-slate-300 rounded-lg hover:text-white transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              SYSTEM OVERVIEW
            </button>

            <button
              id="sys-log-out-btn"
              onClick={handleSignOutAction}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold bg-rose-950/20 hover:bg-rose-900/30 border border-rose-800/30 text-rose-300 hover:text-rose-100 rounded-lg transition-all cursor-pointer"
              title="Disconnect secure terminal session"
            >
              <LogOut className="w-4 h-4" />
              SESSION OUT
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        
        {/* Dynamic Concept Explanation Block */}
        {showExplanation && (
          <div className="p-5 bg-gradient-to-r from-indigo-950/25 via-slate-900/60 to-slate-900/40 border border-indigo-500/20 rounded-2xl relative select-none animate-fadeIn">
            <button
              id="close-explanation-btn"
              onClick={() => setShowExplanation(false)}
              className="absolute top-3 right-3 p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
              <div className="p-3.5 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/20 self-start">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h2 className="font-display font-bold text-slate-100 text-sm tracking-wide uppercase">
                  SecureSync DIY Hardware Framework + SQL Storage
                </h2>
                <div className="text-xs text-slate-300 leading-relaxed mt-1 flex flex-col gap-1.5">
                  <p>
                    Your DIY hardware nodes transmit raw trigger events. SecureSync automatically parses accelerometer data and writes telemetry readings dynamically into a structural **libSQL / Turso** database.
                  </p>
                  <p>
                    <strong>Database Sync Status:</strong> Each configuration update, new device register, or vibration hazard event is committed in real-time. If you define a `TURSO_DATABASE_URL` token in your workspace configurations, it links instantly to your cloud database. Otherwise, it seamlessly hosts a fully persistent local SQLite instance on the workspace disk.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Stat cards */}
        <section id="system-dashboard-metrics">
          <DashboardMetrics devices={devices} logs={logs} />
        </section>

        {/* Primary Middle Split: Live Wave Feed & Local Simulator controls */}
        {selectedDevice ? (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <VibrationChart
                data={vibeData}
                threshold={selectedDevice.sensitivity}
                currentValue={currentVibration}
                isArmed={selectedDevice.status === "ARMED"}
                onSimulateVibration={handleSimulateVibration}
              />
            </div>

            <div className="lg:col-span-1">
              <DeviceSimulator
                device={selectedDevice}
                onUpdateDevice={handleUpdateDevice}
                onTriggerAlert={handleTriggerAlert}
                onResolveAllForDevice={handleResolveAllForDevice}
                mockSmsLogs={mockSmsLogs}
                addMockSmsLog={addMockSmsLog}
              />
            </div>
          </section>
        ) : (
          <div className="text-center p-8 bg-slate-900 border border-slate-800 rounded-xl">
            <p className="text-slate-400">Initialize a new DIY node below to activate virtual accelerometer live stream feeds.</p>
          </div>
        )}

        {/* Bottom Split Layout: Devices list, Maps, Alert audit stream */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <DeviceList
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              onSelectDevice={setSelectedDeviceId}
              onAddDevice={handleAddDevice}
              onRemoveDevice={handleRemoveDevice}
              onArmDevice={handleArmDevice}
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <DeviceLocationMap
              devices={devices}
              selectedDeviceId={selectedDeviceId}
              onSelectDevice={setSelectedDeviceId}
              currentUserLocation={currentUserLocation}
              onTriggerLocateUser={handleTriggerLocateUser}
              isLocatingUser={isLocatingUser}
            />
          </div>
        </section>

        <section id="alert-logs-feed-section">
          <AlertLogList
            logs={logs}
            onResolveLog={handleResolveLog}
            onResolveAll={handleResolveAll}
            onClearResolved={handleClearResolved}
          />
        </section>

      </main>

      {/* Modern Aesthetic Footer */}
      <footer className="border-t border-slate-905 bg-slate-950 mt-12 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-mono">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>SecureSync Database Gateway: {dbMode === "TURSO" ? "Turso cloud replication" : "Direct file-system SQLite storage active"}</span>
          </div>
          <div>
            <span>© 2026 SecureSync. Real-time SQL database telemetry solution.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
