/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { SecurityDevice, DeviceStatus } from "../types";
import {
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Sliders,
  Battery,
  MapPin,
  Trash2,
  Wrench,
  AlertOctagon,
} from "lucide-react";

interface DeviceListProps {
  devices: SecurityDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  onAddDevice: (newDevice: SecurityDevice) => void;
  onRemoveDevice: (deviceId: string) => void;
  onArmDevice: (deviceId: string, isArm: boolean) => void;
}

export const DeviceList: React.FC<DeviceListProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  onAddDevice,
  onRemoveDevice,
  onArmDevice,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<SecurityDevice["type"]>("backpack");
  const [newSensitivity, setNewSensitivity] = useState(50);
  const [newPin, setNewPin] = useState("1234");
  const [newLocation, setNewLocation] = useState("Downtown Co-Working Hub");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const newDevice: SecurityDevice = {
      id: `dev-${Date.now()}`,
      name: newName,
      type: newType,
      status: "DISARMED",
      battery: 100, // new device fully charged
      signal: "EXCELLENT",
      sensitivity: newSensitivity,
      lastActive: "Just added",
      location: {
        lat: 37.7749 + (Math.random() - 0.5) * 0.04,
        lng: -122.4194 + (Math.random() - 0.5) * 0.04,
        name: newLocation || "Registered Home Lab",
      },
      securityPin: newPin || "1234",
      isSilentMode: false,
      smsNotifications: true,
    };

    onAddDevice(newDevice);
    setNewName("");
    setNewType("backpack");
    setNewSensitivity(50);
    setNewPin("1234");
    setNewLocation("Downtown Co-Working Hub");
    setShowAddForm(false);
  };

  const statusBadge = (status: DeviceStatus) => {
    switch (status) {
      case "ARMED":
        return (
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-950/40 border border-emerald-800/40 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Armed
          </span>
        );
      case "TRIGGERED":
        return (
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-950/40 border border-rose-800/40 text-rose-400 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Triggered
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-800/40 border border-slate-700/40 text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
            Disarmed
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col h-full justify-between">
      <div>
        {/* Title */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-slate-100 text-base">Registered Nodes</h3>
            <p className="text-xs text-slate-400">Manage hardware status and thresholds</p>
          </div>
          <button
            id="toggle-add-device-form-btn"
            onClick={() => setShowAddForm(!showAddForm)}
            className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300 transition-all cursor-pointer"
            title="Register DIY device node"
          >
            <Plus className={`w-4 h-4 transform transition-transform ${showAddForm ? "rotate-45" : ""}`} />
          </button>
        </div>

        {/* Add Device Inline Form */}
        {showAddForm && (
          <form
            id="add-device-form"
            onSubmit={handleSubmit}
            className="p-4 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs flex flex-col gap-3 animate-fadeIn"
          >
            <h4 className="font-bold text-slate-200 text-xs">Provision New Sensory Node</h4>
            
            <div>
              <label htmlFor="new-device-name" className="block text-slate-400 mb-1 font-mono">Device Title</label>
              <input
                id="new-device-name"
                type="text"
                placeholder="e.g. anti-theft Messenger Bag"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="new-device-type" className="block text-slate-400 mb-1 font-mono">Sensory Type</label>
                <select
                  id="new-device-type"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 focus:outline-none"
                >
                  <option value="backpack">Backpack</option>
                  <option value="luggage">Luggage</option>
                  <option value="bicycle">Bicycle Lock</option>
                  <option value="vault">Safe/Vault</option>
                  <option value="other">Other Node</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-device-pin" className="block text-slate-400 mb-1 font-mono">Keypad PIN</label>
                <input
                  id="new-device-pin"
                  type="text"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="1234"
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 focus:outline-none text-center font-mono tracking-wider"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="new-device-sensitivity" className="block text-slate-400 mb-1 font-mono">Sensitivity ({newSensitivity}%)</label>
                <input
                  id="new-device-sensitivity"
                  type="range"
                  min="5"
                  max="95"
                  value={newSensitivity}
                  onChange={(e) => setNewSensitivity(Number(e.target.value))}
                  className="w-full accent-indigo-500 mt-1"
                />
              </div>

              <div>
                <label htmlFor="new-device-location" className="block text-slate-400 mb-1 font-mono">Asset Location</label>
                <input
                  id="new-device-location"
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Workspace, Office"
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <button
              id="confirm-add-device-btn"
              type="submit"
              className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded transition-all cursor-pointer"
            >
              Initialize Node & Arm State
            </button>
          </form>
        )}

        {/* Devices list and interactive statuses */}
        <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
          {devices.map((dev) => {
            const isSelected = dev.id === selectedDeviceId;
            return (
              <div
                key={dev.id}
                onClick={() => onSelectDevice(dev.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-indigo-950/30 border-indigo-500/50 shadow-md shadow-indigo-950/20"
                    : "bg-slate-950/80 border-slate-800/80 hover:bg-slate-900/60 hover:border-slate-800"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                      {dev.name}
                    </span>
                  </div>
                  {statusBadge(dev.status)}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-450 font-mono mt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" />
                    {dev.location.name}
                  </span>
                  <span className="flex items-center gap-1">
                    <Battery className="w-3.5 h-3.5 text-slate-500" />
                    {dev.battery}%
                  </span>
                </div>

                {/* Micro Actions inline */}
                <div className="border-t border-slate-850/50 mt-2.5 pt-2 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                    <Sliders className="w-3 h-3" /> Sensitivity: {dev.sensitivity}%
                  </span>

                  <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                    {dev.status === "ARMED" ? (
                      <button
                        id={`disarm-inline-btn-${dev.id}`}
                        onClick={() => onArmDevice(dev.id, false)}
                        className="text-[10px] font-mono font-medium text-amber-400 hover:text-amber-300 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Unlock className="w-3 h-3" /> Disarm
                      </button>
                    ) : dev.status === "DISARMED" ? (
                      <button
                        id={`arm-inline-btn-${dev.id}`}
                        onClick={() => onArmDevice(dev.id, true)}
                        className="text-[10px] font-mono font-medium text-emerald-450 hover:text-emerald-350 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Arm Node
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-rose-400 flex items-center gap-1">
                        <AlertOctagon className="w-3 h-3 animate-bounce" /> Alarm Active
                      </span>
                    )}

                    {/* Trash capability except for core defaults */}
                    {devices.length > 1 && (
                      <button
                        id={`remove-device-btn-${dev.id}`}
                        onClick={() => onRemoveDevice(dev.id)}
                        className="p-1 rounded text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Dismount node from SecureSync"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-850 text-[10px] flex items-center justify-between text-slate-500">
        <span>Ready: {devices.filter(d => d.status === "ARMED").length} nodes armed</span>
        <span>SecureSync protocol v1.2</span>
      </div>
    </div>
  );
};
