/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { VibrationReading } from "../types";
import { Zap, Activity, Info, AlertTriangle } from "lucide-react";

interface VibrationChartProps {
  data: VibrationReading[];
  threshold: number;
  currentValue: number;
  isArmed: boolean;
  onSimulateVibration: (amount: number) => void;
}

export const VibrationChart: React.FC<VibrationChartProps> = ({
  data,
  threshold,
  currentValue,
  isArmed,
  onSimulateVibration,
}) => {
  const isCrossing = currentValue >= threshold;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between h-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-base flex items-center gap-2">
              Sensor Vibration Stream
              <span className="text-[10px] uppercase font-mono tracking-widest bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded">
                Live 20Hz
              </span>
            </h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Real-time vibration intensity values from target accelerometer
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="p-1 px-2 bg-slate-850 border border-slate-800 rounded">
            <span className="text-slate-400 mr-2">Vibe Level:</span>
            <span
              className={`font-semibold ${
                isCrossing
                  ? "text-rose-400 font-bold"
                  : currentValue > threshold * 0.7
                  ? "text-amber-400 font-medium"
                  : "text-emerald-400"
              }`}
            >
              {currentValue.toFixed(1)}%
            </span>
          </div>
          <div className="p-1 px-2 bg-slate-850 border border-slate-800 rounded">
            <span className="text-slate-400 mr-2">Active Limit:</span>
            <span className="text-indigo-400 font-semibold">{threshold}%</span>
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="flex-1 min-h-0 w-full relative -mx-4 mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 20, right: 30, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="vibeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={isCrossing ? "#f43f5e" : "#6366f1"}
                  stopOpacity={0.4}
                />
                <stop
                  offset="95%"
                  stopColor={isCrossing ? "#f43f5e" : "#6366f1"}
                  stopOpacity={0.0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              stroke="#475569"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 9, fontFamily: "monospace" }}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#475569"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fontFamily: "monospace" }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const val = payload[0].value as number;
                  return (
                    <div className="bg-slate-950/95 border border-slate-800 p-2.5 rounded shadow-xl text-xs font-mono">
                      <p className="text-slate-400 font-sans mb-1">Simulated Sensor Feed</p>
                      <div className="flex gap-4">
                        <span className="text-slate-200">
                          Vib: <strong className="text-indigo-400">{val.toFixed(1)}%</strong>
                        </span>
                        <span className="text-slate-400">
                          Limit: <strong className="text-indigo-300">{threshold}%</strong>
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="value"
              stroke={isCrossing ? "#f43f5e" : "#6366f1"}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#vibeGrad)"
            />
            <ReferenceLine
              y={threshold}
              stroke="#f43f5e"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={{
                value: `SENSITIVITY THRESHOLD (${threshold}%)`,
                fill: "#f43f5e",
                position: "insideBottomRight",
                fontSize: 9,
                fontFamily: "monospace",
                fontWeight: "bold",
                dy: -4,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Vibration Control Simulator */}
      <div className="border-t border-slate-850 pt-4 mt-2 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="vibe-nudge-btn"
            onClick={() => onSimulateVibration(Math.random() * 15 + 10)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-755 border border-slate-700 text-slate-200 hover:text-white transition-all cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5" />
            Simulate Bump (15-25%)
          </button>
          <button
            id="vibe-shove-btn"
            onClick={() => onSimulateVibration(Math.random() * 25 + 40)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-755 border border-slate-700 text-slate-200 hover:text-white transition-all cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-yellow-400" />
            Simulate Shove (40-65%)
          </button>
          <button
            id="vibe-steal-btn"
            onClick={() => onSimulateVibration(Math.random() * 30 + 70)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/40 text-rose-300 hover:text-rose-100 transition-all cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            Simulate Theft Spike (70-100%)
          </button>
        </div>

        <div className="flex items-center gap-2 text-slate-400 text-xs">
          <Info className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
          <span className="leading-relaxed">
            {isArmed ? (
              <span className="text-emerald-400">⚡ System Armed. Any spike above the limit triggers logs & alarms.</span>
            ) : (
              <span className="text-slate-400">⚪ System Disarmed. Spikes are safe; alarms won't sound.</span>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
