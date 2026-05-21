/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { SecurityDevice, AlertLog, VibrationReading } from "./types";
import { INITIAL_DEVICES, INITIAL_ALERTS } from "./data";
import { DashboardMetrics } from "./components/DashboardMetrics";
import { DeviceList } from "./components/DeviceList";
import { DeviceSimulator } from "./components/DeviceSimulator";
import { VibrationChart } from "./components/VibrationChart";
import { DeviceLocationMap } from "./components/DeviceLocationMap";
import { AlertLogList } from "./components/AlertLogList";
import { LoginSim } from "./components/LoginSim";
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
} from "lucide-react";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  const [devices, setDevices] = useState<SecurityDevice[]>(INITIAL_DEVICES);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("dev-01");
  const [logs, setLogs] = useState<AlertLog[]>(INITIAL_ALERTS);

  // Live real-time vibration streaming variables
  const [vibeData, setVibeData] = useState<VibrationReading[]>([]);
  const [currentVibration, setCurrentVibration] = useState(0);
  const vibrationSpikeRef = useRef<number>(0);

  // SMS Notification simulation container
  const [mockSmsLogs, setMockSmsLogs] = useState<string[]>([
    "📂 SecureSync SMS Sandbox Initialized. System connected.",
    "⚠️ ALERT: Travel Case triggered movement warning at 12:37:12.",
  ]);

  // Geolocation states
  const [currentUserLocation, setCurrentUserLocation] = useState<GeolocationCoordinates | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState(false);

  // Modal explanation overlay
  const [showExplanation, setShowExplanation] = useState(false);

  // Get active selected device
  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];

  // Initialize and run the 20Hz vibration simulator stream
  useEffect(() => {
    // Generate initial flat readings
    const initialRecords: VibrationReading[] = Array.from({ length: 25 }, (_, i) => ({
      time: `${i * 2}s`,
      value: Math.random() * 2,
      threshold: selectedDevice?.sensitivity ?? 50,
    }));
    setVibeData(initialRecords);

    const interval = setInterval(() => {
      // Periodic background updates to chart
      // Check if there is an active user mechanical bump trigger overriding baseline noise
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
        const sliced = prev.slice(1); // maintain 25 entries sliding
        const nextTimeNum = Number(prev[prev.length - 1].time.replace("s", "")) + 2;
        return [
          ...sliced,
          {
            time: `${nextTimeNum}s`,
            value: nextVibe,
            threshold: selectedDevice?.sensitivity ?? 50,
          },
        ];
      });
    }, 280);

    return () => clearInterval(interval);
  }, [selectedDeviceId, selectedDevice?.sensitivity]);

  // Handle triggered sensory alerts from either the slider or spike buttons
  const handleTriggerAlert = (vibrationLevel: number, message: string) => {
    // Append a fresh alert log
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
  };

  // Add message to Simulated SMS Gateway
  const addMockSmsLog = (message: string) => {
    // Treat empty string message as clear request
    if (message === "") {
      setMockSmsLogs([]);
      return;
    }
    setMockSmsLogs((prev) => [message, ...prev.slice(0, 8)]); // clamp to last 8 notifications
  };

  // Resolve specific alert log
  const handleResolveLog = (logId: string) => {
    setLogs((prev) =>
      prev.map((log) =>
        log.id === logId
          ? { ...log, resolved: true, resolvedAt: "Just now" }
          : log
      )
    );
  };

  // Resolve all logs for a target device when disarmed
  const handleResolveAllForDevice = (deviceId: string) => {
    setLogs((prev) =>
      prev.map((log) =>
        log.deviceId === deviceId && !log.resolved
          ? { ...log, resolved: true, resolvedAt: "Just now" }
          : log
      )
    );
  };

  // Resolve all alerts universally
  const handleResolveAll = () => {
    setLogs((prev) =>
      prev.map((log) =>
        log.resolved ? log : { ...log, resolved: true, resolvedAt: "Just now" }
      )
    );
  };

  // Flush resolved elements
  const handleClearResolved = () => {
    setLogs((prev) => prev.filter((log) => !log.resolved));
  };

  // Trigger high spike event manually (used by buttons)
  const handleSimulateVibration = (amount: number) => {
    // Feed spike reference to streaming tick
    vibrationSpikeRef.current = amount;
    setCurrentVibration(amount);

    if (amount >= selectedDevice.sensitivity) {
      if (selectedDevice.status === "ARMED") {
        // Shift device state
        setDevices((prev) =>
          prev.map((d) =>
            d.id === selectedDevice.id ? { ...d, status: "TRIGGERED" } : d
          )
        );

        handleTriggerAlert(
          Math.round(amount),
          `High impact vibration (${Math.round(amount)}%) captured on accelerometer channel.`
        );

        addMockSmsLog(
          `🚨 SecureSync ALERT: Excessive vibration detected on '${selectedDevice.name}' near '${selectedDevice.location.name}'! Mag: ${Math.round(amount)}%.`
        );
      }
    }
  };

  // Register newly designed hardware node
  const handleAddDevice = (newDev: SecurityDevice) => {
    setDevices((prev) => [...prev, newDev]);
    setSelectedDeviceId(newDev.id); // set newly added dev as active target
    addMockSmsLog(`🔧 Custom IoT Node initialized successfully: '${newDev.name}' registered to tracking cluster.`);
  };

  // Dismount device node
  const handleRemoveDevice = (deviceId: string) => {
    setDevices((prev) => prev.filter((d) => d.id !== deviceId));
    setLogs((prev) => prev.filter((l) => l.deviceId !== deviceId));
    if (selectedDeviceId === deviceId) {
      // Reset selection to default
      const remaining = devices.filter((d) => d.id !== deviceId);
      if (remaining.length > 0) {
        setSelectedDeviceId(remaining[0].id);
      }
    }
  };

  // Toggle arming switch from device list or dashboard
  const handleArmDevice = (deviceId: string, isArm: boolean) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? { ...d, status: isArm ? "ARMED" : "DISARMED" }
          : d
      )
    );

    const devObj = devices.find((d) => d.id === deviceId);
    if (devObj) {
      const stateName = isArm ? "ARMED" : "DISARMED";
      addMockSmsLog(`🔐 Node Update: '${devObj.name}' transitioned to State: ${stateName}.`);
      if (!isArm) {
        // auto-resolve current device warnings if we disarm
        handleResolveAllForDevice(deviceId);
      }
    }
  };

  // Edit selected device details directly
  const handleUpdateDevice = (updatedFields: Partial<SecurityDevice>) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === selectedDevice.id ? { ...d, ...updatedFields } : d
      )
    );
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
        // Map user's context in simulated SMS
        addMockSmsLog(
          `🛰️ GPS Tether Secured. Developer console coordinate anchored at: Lat ${position.coords.latitude.toFixed(
            4
          )}, Lng ${position.coords.longitude.toFixed(4)}.`
        );
      },
      (error) => {
        console.warn("Geolocation request rejected by user or sandboxed iframe:", error);
        setIsLocatingUser(false);
        // Fallback to simulated location sync for full demo fidelity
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

  if (!isLoggedIn) {
    return (
      <LoginSim
        onLoginSuccess={(email) => {
          setIsLoggedIn(true);
          setUserEmail(email);
        }}
        defaultEmail="azamishak1224@gmail.com"
      />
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
              <h1 className="font-display font-semibold text-lg text-slate-100 tracking-tight flex items-center gap-1.5">
                SecureSync
                <span className="text-[9px] uppercase font-mono tracking-widest bg-slate-900 border border-slate-800 text-slate-400 px-1 rounded-sm mt-0.5 font-bold">
                  v1.2 IoT
                </span>
              </h1>
              <p className="text-[10px] font-mono text-slate-500">DIY VIBRATION SECURITY SYSTEM</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono py-1.5 px-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-300">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span>{userEmail}</span>
            </div>

            <button
              id="how-it-works-info-btn"
              onClick={() => setShowExplanation(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold bg-slate-905 hover:bg-slate-900 border border-slate-800 text-slate-305 text-slate-300 rounded-lg hover:text-white transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-indigo-400" />
              SYSTEM OVERVIEW
            </button>

            <button
              id="sys-log-out-btn"
              onClick={() => {
                setIsLoggedIn(false);
                setUserEmail("");
              }}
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
        
        {/* Dynamic Concept Explanation Block (Dismissable or Triggered Modal) */}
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
                  SecureSync DIY Hardware Framework
                </h2>
                <div className="text-xs text-slate-300 leading-relaxed mt-1 flex flex-col gap-1">
                  <p>
                    DIY anti-theft items (such as vibration-sensing bags or computer locks) consist of an accelerometer chip linked to a micro-controller (like ESP32/Arduino) sending telemetry signals.
                  </p>
                  <p>
                    <strong>How to test this UI:</strong> Toggle nodes in the list. Use the <strong>Tactile Accelerometer Pad</strong> inside the hardware simulator to drag-shake or trigger sudden bump events. If the node is <strong>Armed</strong> and vibration crosses your configured <strong>Sensitivity Limit</strong>, an immediate critical siren triggers on-screen alongside mock push alerts!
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
            <span>SecureSync Gateway Online | Standard Sandbox Sync Protocol</span>
          </div>
          <div>
            <span>© 2026 SecureSync. Verified security telemetry solution.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
