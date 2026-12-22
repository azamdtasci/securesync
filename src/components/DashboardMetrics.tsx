/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { SecurityDevice, AlertLog } from "../types";
import { ShieldCheck, BatteryCharging, Radio, BellRing, CheckCircle, Activity } from "lucide-react";

interface DashboardMetricsProps {
  devices: SecurityDevice[];
  logs: AlertLog[];
}

export const DashboardMetrics: React.FC<DashboardMetricsProps> = ({
  devices,
  logs,
}) => {
  const unresolvedAlertsLength = logs.filter((l) => !l.resolved).length;
  const armedDevicesLength = devices.filter((d) => d.status === "ARMED").length;
  const triggeredLength = devices.filter((d) => d.status === "TRIGGERED").length;

  const connectedLength = devices.filter((d) => d.signal !== "DISCONNECTED").length;

  const averageBattery = Math.round(
    devices.reduce((acc, dev) => acc + dev.battery, 0) / devices.length
  );

  const lowBatteryCount = devices.filter((d) => d.battery < 50).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: System Status Triggered alarms */}
      <div className={`p-5 rounded-2xl border transition-all flex items-center justify-between shadow-xl ${
        unresolvedAlertsLength > 0
          ? "bg-rose-950/20 border-rose-500/30 animate-pulse text-white"
          : "bg-slate-900 border-slate-800 text-slate-100"
      }`}>
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 font-mono uppercase tracking-wider mb-1">
            Active Alerts
          </span>
          <span className="text-3xl font-extrabold tracking-tight font-mono">
            {unresolvedAlertsLength}
          </span>
          <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
            {unresolvedAlertsLength > 0 ? (
              <span className="text-rose-400 font-bold">Action required</span>
            ) : (
              <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                <CheckCircle className="w-3 h-3 inline" /> No active alerts
              </span>
            )}
          </span>
        </div>

        <div className={`p-3.5 rounded-xl border ${
          unresolvedAlertsLength > 0
            ? "bg-rose-500/15 border-rose-500/30 text-rose-400 animate-bounce"
            : "bg-slate-950 border-slate-800 text-slate-500"
        }`}>
          <BellRing className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 2: Armed devices */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 font-mono uppercase tracking-wider mb-1">
            Armed Devices
          </span>
          <span className="text-3xl font-extrabold tracking-tight font-mono text-emerald-400">
            {armedDevicesLength}
            <span className="text-slate-500 text-lg font-normal"> / {devices.length}</span>
          </span>
          <span className="text-[10px] text-slate-400 mt-1">
            {triggeredLength > 0 ? (
              <span className="text-red-400 font-bold">{triggeredLength} alarm(s) active</span>
            ) : (
              <span>No alarms active</span>
            )}
          </span>
        </div>

        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-indigo-400">
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 3: Battery warnings & Average capacity */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 font-mono uppercase tracking-wider mb-1">
            Average Battery
          </span>
          <span className="text-3xl font-extrabold tracking-tight font-mono">
            {averageBattery}%
          </span>
          <span className="text-[10px] text-slate-400 mt-1">
            {lowBatteryCount > 0 ? (
              <span className="text-amber-400 font-semibold">{lowBatteryCount} device(s) low battery</span>
            ) : (
              <span className="text-emerald-400">All batteries OK</span>
            )}
          </span>
        </div>

        <div className={`p-3.5 rounded-xl border ${
          lowBatteryCount > 0
            ? "bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse"
            : "bg-slate-950 border-slate-800 text-emerald-400"
        }`}>
          <BatteryCharging className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 4: Wireless Communication Network */}
      <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 font-mono uppercase tracking-wider mb-1">
            Connected Devices
          </span>
          <span className="text-3xl font-extrabold tracking-tight font-sans text-indigo-400 flex items-baseline gap-1">
            {connectedLength}
            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500">
              / {devices.length} online
            </span>
          </span>
          <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            Devices with a signal
          </span>
        </div>

        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-400">
          <Radio className="w-5 h-5 text-indigo-400 animate-pulse" />
        </div>
      </div>
    </div>
  );
};
