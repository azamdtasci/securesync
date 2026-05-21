/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { SecurityDevice, AlertLog } from "../types";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
  Smartphone,
  Cpu,
  Wifi,
  Keyboard,
  Battery,
  AlertOctagon,
  HelpCircle,
} from "lucide-react";

interface DeviceSimulatorProps {
  device: SecurityDevice;
  onUpdateDevice: (updated: Partial<SecurityDevice>) => void;
  onTriggerAlert: (vibrationLevel: number, message: string) => void;
  onResolveAllForDevice: (deviceId: string) => void;
  mockSmsLogs: string[];
  addMockSmsLog: (message: string) => void;
}

export const DeviceSimulator: React.FC<DeviceSimulatorProps> = ({
  device,
  onUpdateDevice,
  onTriggerAlert,
  onResolveAllForDevice,
  mockSmsLogs,
  addMockSmsLog,
}) => {
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Hardware ready. Online.");
  const [interactiveVibe, setInteractiveVibe] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  // Synced state values
  const isTriggered = device.status === "TRIGGERED";
  const isArmed = device.status === "ARMED";
  const isDisarmed = device.status === "DISARMED";

  // Simulate hardware connection periodic messages
  useEffect(() => {
    const messages = [
      "Securing sensory pathways...",
      `RSSI signal strength at optimal state (-62dBm)`,
      "Hardware accelerometer calibrated to 0-offset.",
      `Vibration baseline stable (current noise: ${(Math.random() * 2).toFixed(1)}%)`,
    ];

    const interval = setInterval(() => {
      if (Math.random() > 0.6) {
        const randMsg = messages[Math.floor(Math.random() * messages.length)];
        setStatusMessage(randMsg);
      }
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  // Web Audio logic to play siren when in TRIGGERED state
  useEffect(() => {
    if (isTriggered && !device.isSilentMode) {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new (window.AudioContext ||
            (window as any).webkitAudioContext)();
        }

        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          ctx.resume();
        }

        // Setup oscillator and gain
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        // Dual sweep siren alert sound
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(1400, ctx.currentTime + 0.5);

        // Siren repetition
        let time = ctx.currentTime;
        for (let i = 0; i < 60; i++) {
          osc.frequency.setValueAtTime(880, time);
          osc.frequency.exponentialRampToValueAtTime(1500, time + 0.3);
          osc.frequency.exponentialRampToValueAtTime(880, time + 0.6);
          time += 0.6;
        }

        gain.gain.setValueAtTime(0.08, ctx.currentTime);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();

        oscRef.current = osc;
        gainRef.current = gain;
      } catch (err) {
        console.warn("AudioContext failed to start or isn't supported inside iframe:", err);
      }
    } else {
      // Clean up audio
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch (_) {}
        oscRef.current = null;
      }
      if (gainRef.current) {
        gainRef.current.disconnect();
        gainRef.current = null;
      }
    }

    return () => {
      if (oscRef.current) {
        try {
          oscRef.current.stop();
        } catch (_) {}
      }
    };
  }, [isTriggered, device.isSilentMode]);

  // Handle PIN entry
  const handlePinAction = (action: "ARM" | "DISARM" | "RESET") => {
    if (action === "ARM") {
      if (pinInput === device.securityPin) {
        onUpdateDevice({ status: "ARMED" });
        setPinInput("");
        setPinError(false);
        setStatusMessage("System Armed via physical PIN Pad.");
        addMockSmsLog(`🔐 SecureSync Device '${device.name}' ARMED successfully with PIN code.`);
      } else {
        setPinError(true);
        setStatusMessage("⚠️ Failure: Incorrect PIN attempt.");
        setTimeout(() => setPinError(false), 2000);
      }
    } else if (action === "DISARM") {
      if (pinInput === device.securityPin) {
        onUpdateDevice({ status: "DISARMED" });
        onResolveAllForDevice(device.id); // resolve alerts when disarmed
        setPinInput("");
        setPinError(false);
        setStatusMessage("System Disarmed via physical PIN Pad.");
        addMockSmsLog(`🔓 SecureSync Device '${device.name}' DISARMED & active alarms cleared successfully.`);
      } else {
        setPinError(true);
        setStatusMessage("⚠️ Failure: Incorrect PIN attempt.");
        setTimeout(() => setPinError(false), 2000);
      }
    } else if (action === "RESET") {
      onUpdateDevice({ status: "DISARMED" });
      onResolveAllForDevice(device.id);
      setPinInput("");
      setPinError(false);
      setStatusMessage("Emergency Reset command issued!");
      addMockSmsLog(`⚠️ EMERGENCY RESET applied for '${device.name}'. Alarms neutralized.`);
    }
  };

  // Drag interaction to simulate manual acceleration/vibrations
  const handleVibeDrag = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setInteractiveVibe(value);

    // Dynamic warning feedback during slider activity
    if (value > 2) {
      setStatusMessage(`Interactive Vibration event: ${value}% magnitude detected.`);
    }

    // Trigger alert if armed and exceeds threshold
    if (value >= device.sensitivity) {
      if (device.status === "ARMED") {
        onUpdateDevice({ status: "TRIGGERED" });
        onTriggerAlert(
          value,
          `Sensory spike of ${value}% crossed configured hardware limit (${device.sensitivity}%)!`
        );
        addMockSmsLog(
          `🚨 SecureSync CRITICAL: Motion / Vibration detected on '${device.name}' near '${device.location.name}'! (Sensory Level: ${value}%).`
        );
        setStatusMessage("💥 CRITICAL TRIGGER: Vibration threshold crossed! High sirens active!");
      }
    }
  };

  // Reset slider to baseline on mouseUp
  const handleVibeRelease = () => {
    setInteractiveVibe(0);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
      <div>
        {/* Device Status Banner */}
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            <h4 className="font-semibold text-slate-100 text-sm">Hardware Simulation Panel</h4>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
              <Battery className={`w-4 h-4 ${device.battery < 25 ? "text-rose-400 fill-rose-400 animate-pulse" : "text-emerald-400 fill-emerald-500/10"}`} />
              {device.battery}%
            </span>
            <span className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
              <Wifi className="w-4 h-4 text-emerald-400" />
              {device.signal}
            </span>
          </div>
        </div>

        {/* Physical Board Layout */}
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 relative overflow-hidden mb-6">
          {/* Subtle printed circuits in background */}
          <div className="absolute inset-0 opacity-5 pointer-events-none md:block hidden">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <path d="M 0,20 L 100,20 L 120,40 L 400,40" stroke="#10b981" strokeWidth="2" fill="none" />
              <path d="M 50,80 L 150,80 L 170,100 Q 200,120 250,100" stroke="#10b981" strokeWidth="1.5" fill="none" />
              <circle cx="120" cy="40" r="4" fill="#10b981" />
              <circle cx="170" cy="100" r="4" fill="#3b82f6" />
            </svg>
          </div>

          <div className="flex items-start justify-between relative z-10">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 block mb-1">
                Active Module
              </span>
              <h5 className="font-bold text-slate-100 tracking-tight text-lg">
                ESP32-Sensory-V4
              </h5>
              <p className="text-xs text-slate-400 mt-0.5 max-w-[200px] leading-relaxed">
                Hardware vibration anti-theft node connected viz UART logic.
              </p>
            </div>

            {/* Simulated Colored LEDs */}
            <div className="flex gap-2">
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono text-slate-500 uppercase mb-1">PWR</span>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgb(16,185,129)]"></div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono text-slate-500 uppercase mb-1">LNK</span>
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgb(59,130,246)] animate-pulse"></div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono text-slate-500 uppercase mb-1">ALM</span>
                <div
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                    isTriggered
                      ? "bg-rose-500 shadow-[0_0_12px_rgb(244,63,94)] animate-ping"
                      : "bg-slate-800"
                  }`}
                ></div>
              </div>
            </div>
          </div>

          {/* Device Diagnostic Screen */}
          <div className="mt-4 p-3 bg-slate-900 border border-slate-800/80 rounded-lg">
            <div className="flex items-center gap-2 text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
              Virtual LCD Printout
            </div>
            <p className="font-mono text-xs text-slate-300 truncate">
              &gt; {statusMessage}
            </p>
          </div>

          {/* Tactile Sensor Vibration trigger pad */}
          <div className="mt-4">
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="tactile-accelerometer-slider" className="text-xs font-mono text-slate-400 uppercase">
                Tactile Accelerometer Pad
              </label>
              <span className="text-[10px] font-mono text-rose-400 uppercase">
                Active test
              </span>
            </div>

            <div className="relative group">
              <input
                id="tactile-accelerometer-slider"
                type="range"
                min="0"
                max="100"
                value={interactiveVibe}
                onChange={handleVibeDrag}
                onMouseUp={handleVibeRelease}
                onTouchEnd={handleVibeRelease}
                className="w-full h-8 bg-slate-900 rounded-lg cursor-ew-resize appearance-none border border-slate-800 accent-indigo-500 hover:border-slate-700 transition-all p-1"
              />
              <div className="absolute inset-0 flex items-center justify-between px-3 pointer-events-none text-[10px] font-mono text-slate-500 uppercase">
                <span>◀ Slide or Click to shake device</span>
                <span className="text-slate-300 bg-slate-950 px-1 border border-slate-800 rounded font-semibold">
                  {interactiveVibe}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Custom Security Pin & Audio Controller */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SMS Simulation Visual Cabinet */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
            <div className="flex items-center gap-2 mb-2">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <label htmlFor="sms-viewer-pane" className="font-semibold text-slate-200 text-xs">Simulated Owner SMS Logs</label>
            </div>
            <div id="sms-viewer-pane" className="h-28 overflow-y-auto font-mono text-[10px] text-emerald-400 bg-emerald-950/20 border border-emerald-900/30 rounded p-2 flex flex-col gap-2">
              {mockSmsLogs.length === 0 ? (
                <p className="text-slate-500 italic text-center my-auto font-sans text-xs">
                  No SMS triggers yet. Trigger an alarm above to see mobile alert simulation.
                </p>
              ) : (
                mockSmsLogs.map((msg, idx) => (
                  <div key={idx} className="border-b border-emerald-900/30 pb-1.5 last:border-0 last:pb-0">
                    <span className="text-slate-500 block text-[9px] mb-0.5">Mobile SMS Payload:</span>
                    {msg}
                  </div>
                ))
              )}
            </div>
            <button
              id="clear-sms-btn"
              onClick={() => {
                // Clear simulated sms logs
                window.location.hash = ""; // harmless action
                addMockSmsLog(""); // triggers standard reset
              }}
              className="mt-2 text-[10px] text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
            >
              Clear SMS Sandbox
            </button>
          </div>

          {/* Secure Pin/Keypad Module */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-slate-200 text-xs flex items-center gap-1.5">
                  <Keyboard className="w-4 h-4 text-indigo-400" />
                  Visual PIN Keypad
                </span>
                <span className="text-[9px] font-mono text-slate-500">
                  PIN: {device.securityPin}
                </span>
              </div>

              <input
                id="pin-code-input"
                type="password"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setPinInput(val);
                }}
                className={`w-full py-1.5 px-3 bg-slate-900 border text-center font-mono font-bold tracking-widest text-slate-200 text-sm rounded transition-all focus:outline-none focus:ring-1 ${
                  pinError
                    ? "border-rose-500 focus:ring-rose-500 text-rose-400 animate-bounce"
                    : "border-slate-800 focus:ring-indigo-500 focus:border-indigo-500"
                }`}
                placeholder="EXP CODE"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                id="keypad-arm-btn"
                disabled={isArmed || isTriggered}
                onClick={() => handlePinAction("ARM")}
                className={`py-1.5 px-2 text-[10px] font-mono font-bold rounded flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                  isArmed
                    ? "bg-emerald-950/20 border-emerald-800/30 text-emerald-500 cursor-not-allowed"
                    : "bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                ARM
              </button>
              <button
                id="keypad-disarm-btn"
                disabled={isDisarmed}
                onClick={() => handlePinAction("DISARM")}
                className={`py-1.5 px-2 text-[10px] font-mono font-bold rounded flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                  isDisarmed
                    ? "bg-slate-950 border-slate-900 text-slate-600 cursor-not-allowed"
                    : "bg-indigo-950/40 hover:bg-indigo-900/50 border-indigo-500/30 text-indigo-300"
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                DISARM
              </button>
            </div>

            {/* Emergency override triggers */}
            {(isTriggered || isArmed) && (
              <button
                id="keypad-reset-btn"
                onClick={() => handlePinAction("RESET")}
                className="mt-2 w-full py-1 text-[9px] font-mono font-bold text-center border border-rose-800/40 bg-rose-950/20 text-rose-400 hover:bg-rose-900/30 rounded transition-all cursor-pointer"
              >
                📟 OVERRIDE SIREN
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Silent mode, SMS notifications switch */}
      <div className="mt-5 pt-4 border-t border-slate-850 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            id="vibe-mute-btn"
            onClick={() => onUpdateDevice({ isSilentMode: !device.isSilentMode })}
            className={`p-2 rounded-lg border transition-all cursor-pointer ${
              device.isSilentMode
                ? "bg-rose-950/40 border-rose-800/30 text-rose-400 hover:bg-rose-900/30"
                : "bg-slate-800 border-slate-700 text-slate-300 hover:text-white"
            }`}
            title={device.isSilentMode ? "Sound muted" : "Sound enabled"}
          >
            {device.isSilentMode ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <div>
            <span className="text-xs font-semibold text-slate-200 block">
              Audio Siren Status
            </span>
            <span className="text-[10px] text-slate-400 block font-mono">
              {device.isSilentMode ? "Muted (Silent Warning Logged)" : "Siren Enabled (Decibel Alert Wave)"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-xs font-semibold text-slate-200">
              SMS Gateway
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {device.smsNotifications ? "Enabled (Sandbox)" : "Off"}
            </span>
          </div>
          <button
            id="sms-notifications-toggle-btn"
            onClick={() => onUpdateDevice({ smsNotifications: !device.smsNotifications })}
            className={`w-10 h-6 flex items-center rounded-full p-1 transition-all cursor-pointer ${
              device.smsNotifications ? "bg-emerald-500" : "bg-slate-800"
            }`}
          >
            <div
              className={`bg-slate-950 w-4 h-4 rounded-full shadow-md transform transition-transform ${
                device.smsNotifications ? "translate-x-4" : "translate-x-0"
              }`}
            ></div>
          </button>
        </div>
      </div>
    </div>
  );
};
