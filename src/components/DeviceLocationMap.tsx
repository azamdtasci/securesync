/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { SecurityDevice } from "../types";
import { MapPin, Target, RefreshCw, Compass, AlertCircle } from "lucide-react";

interface DeviceLocationMapProps {
  devices: SecurityDevice[];
  selectedDeviceId: string;
  onSelectDevice: (deviceId: string) => void;
  currentUserLocation: GeolocationCoordinates | null;
  onTriggerLocateUser: () => void;
  isLocatingUser: boolean;
}

export const DeviceLocationMap: React.FC<DeviceLocationMapProps> = ({
  devices,
  selectedDeviceId,
  onSelectDevice,
  currentUserLocation,
  onTriggerLocateUser,
  isLocatingUser,
}) => {
  const [mapScale, setMapScale] = useState(1);
  const selectedDev = devices.find((d) => d.id === selectedDeviceId);

  // Map representation helper coordinates
  // Convert lat/lng coordinates to relative % for the visual canvas grid representation
  const getMapCoordinates = (lat: number, lng: number) => {
    // Standard mock geographic center of the coordinate points
    const centerLat = 37.7749;
    const centerLng = -122.4194;

    // Relative scales
    const x = 50 + (lng - centerLng) * 1200;
    const y = 50 - (lat - centerLat) * 1200;

    // Clamp values so they don't render off-canvas
    const clampedX = Math.max(10, Math.min(90, x));
    const clampedY = Math.max(10, Math.min(80, y));

    return { x: clampedX, y: clampedY };
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col h-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-slate-100 text-base flex items-center gap-1.5">
            <Compass className="w-5 h-5 text-indigo-400 animate-spin-slow" />
            Asset Telemetry & Tracking Map
          </h3>
          <p className="text-xs text-slate-400">
            Real-time visual monitoring of DIY sensory tracking nodes
          </p>
        </div>

        <button
          id="locate-user-browser-gps-btn"
          onClick={onTriggerLocateUser}
          disabled={isLocatingUser}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
            isLocatingUser
              ? "bg-slate-950 border-slate-900 text-slate-500 cursor-not-allowed"
              : "bg-indigo-950/20 hover:bg-indigo-900/30 border-indigo-500/20 text-indigo-300 hover:text-indigo-200"
          }`}
          title="Query browser GPS Coordinates for nearby device telemetry verification"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLocatingUser ? "animate-spin" : ""}`} />
          {isLocatingUser ? "Tethering..." : "Sync GPS Location"}
        </button>
      </div>

      {/* SVG Vector Tracking Grid Canvas */}
      <div className="flex-1 min-h-0 bg-slate-950/95 rounded-xl border border-slate-800 relative overflow-hidden flex items-center justify-center select-none">
        
        {/* Futuristic Grid Lines */}
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]" />

        {/* Concentric Defense rings background */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[30%] h-[30%] rounded-full border border-indigo-500/5 animate-pulse"></div>
          <div className="w-[60%] h-[60%] rounded-full border border-indigo-500/5"></div>
          <div className="w-[90%] h-[90%] rounded-full border border-indigo-500/5"></div>
        </div>

        {/* Live radar status sweeping visual */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-indigo-500/0 via-indigo-500/0 to-indigo-500/10 origin-center animate-spin-slow duration-[10s]"></div>

        {/* Dynamic Interactive Hotspot Pins for DIY devices */}
        {devices.map((dev) => {
          const coords = getMapCoordinates(dev.location.lat, dev.location.lng);
          const isSelected = dev.id === selectedDeviceId;
          const isTriggered = dev.status === "TRIGGERED";

          return (
            <div
              key={dev.id}
              onClick={() => onSelectDevice(dev.id)}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group transition-all duration-300"
              style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
            >
              <div className="relative">
                {/* Ping rings if triggered or selected */}
                {(isTriggered || isSelected) && (
                  <span className={`absolute -inset-2.5 rounded-full animate-ping opacity-75 ${
                    isTriggered ? "bg-rose-500/30" : "bg-indigo-500/30"
                  }`} />
                )}

                {/* Main pin background */}
                <div className={`p-1.5 rounded-full border flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 ${
                  isTriggered
                    ? "bg-rose-950 border-rose-500 text-rose-450 shadow-rose-950/40"
                    : isSelected
                    ? "bg-indigo-950 border-indigo-400 text-indigo-300 shadow-indigo-950/40"
                    : "bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                }`}>
                  <MapPin className="w-3.5 h-3.5 fill-current" />
                </div>
              </div>

              {/* Asset Name Label Tag */}
              <div className={`mt-1 bg-slate-950 border px-1.5 py-0.5 rounded text-[9px] font-mono tracking-tight transition-all opacity-80 group-hover:opacity-100 ${
                isTriggered
                  ? "border-rose-850 text-rose-400"
                  : isSelected
                  ? "border-indigo-800 text-indigo-400"
                  : "border-slate-800 text-slate-400"
              }`}>
                {dev.name.split(" ")[0]}
              </div>
            </div>
          );
        })}

        {/* User's Browser GPS Pin representation if synched */}
        {currentUserLocation && (
          <div
            className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
            style={{ left: "50%", top: "45%" }}
          >
            <span className="absolute -inset-1.5 rounded-full animate-ping opacity-60 bg-emerald-500/30" />
            <div className="p-1 px-1.5 rounded bg-emerald-950/80 border border-emerald-500 text-emerald-400 font-mono text-[9px] font-bold shadow-lg flex items-center gap-1">
              <Target className="w-3 h-3 text-emerald-450 animate-pulse" />
              YOUR CONSOLE (GPS)
            </div>
          </div>
        )}

        {/* Compass Calibration Dial */}
        <div className="absolute bottom-2 right-3 font-mono text-[9px] text-slate-500 flex items-center gap-1">
          <span>LAT: 37.77N | LNG: -122.41W</span>
        </div>
      </div>

      {/* Selected Asset Information */}
      {selectedDev && (
        <div className="mt-3.5 p-3.5 bg-slate-950/80 border border-slate-850 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              selectedDev.status === "TRIGGERED" ? "bg-rose-950 text-rose-400" : "bg-slate-900 text-slate-400"
            }`}>
              <Target className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-slate-200 text-sm block">
                {selectedDev.name} Address Tracker
              </span>
              <span className="text-[11px] text-slate-400 block font-mono">
                Last Geolocation Tag: <strong>{selectedDev.location.name}</strong>
              </span>
            </div>
          </div>

          <div className="text-right font-mono text-[10px] text-slate-500">
            <div>LAT: {selectedDev.location.lat.toFixed(4)}</div>
            <div>LNG: {selectedDev.location.lng.toFixed(4)}</div>
          </div>
        </div>
      )}
    </div>
  );
};
