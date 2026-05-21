/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { AlertLog } from "../types";
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
  X,
  FileText,
  Trash2,
  RefreshCw,
} from "lucide-react";

interface AlertLogListProps {
  logs: AlertLog[];
  onResolveLog: (logId: string) => void;
  onResolveAll: () => void;
  onClearResolved: () => void;
}

export const AlertLogList: React.FC<AlertLogListProps> = ({
  logs,
  onResolveLog,
  onResolveAll,
  onClearResolved,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"ALL" | "CRITICAL" | "WARNING" | "SYSTEM">("ALL");

  const filteredLogs = logs.filter((log) => {
    // Search match
    const matchesSearch =
      log.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.message.toLowerCase().includes(searchTerm.toLowerCase());

    // Tab category match
    if (activeTab === "ALL") return matchesSearch;
    return log.status === activeTab && matchesSearch;
  });

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "securesync_vibration_alert_payload.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getStatusBadgeStyles = (status: AlertLog["status"]) => {
    switch (status) {
      case "CRITICAL":
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      case "WARNING":
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      case "SYSTEM":
        return "bg-blue-500/10 text-blue-400 border border-blue-500/20";
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col h-[520px]">
      {/* Title & Tools Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="font-semibold text-slate-100 text-base flex items-center gap-2">
            Audit Alerts & Verification logs
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-indigo-400 font-semibold border border-slate-705">
              {logs.length} Total
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Chronological audit of sensor spikes and hardware status shifts
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="export-logs-json-btn"
            onClick={handleExportData}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-755 border border-slate-700 text-slate-200 transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Export Config (.JSON)
          </button>
          <button
            id="resolve-all-alerts-btn"
            disabled={logs.every((l) => l.resolved)}
            onClick={onResolveAll}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              logs.every((l) => l.resolved)
                ? "bg-slate-950 border-slate-900 text-slate-600 cursor-not-allowed"
                : "bg-indigo-950/40 hover:bg-indigo-900/50 border-indigo-500/30 text-indigo-300"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Resolve All
          </button>
          <button
            id="clear-resolved-logs-btn"
            onClick={onClearResolved}
            className="p-1 px-2 rounded-lg bg-slate-800 hover:bg-rose-950/20 border border-slate-700 hover:border-rose-900/40 text-slate-450 hover:text-rose-450 transition-all cursor-pointer"
            title="Clean resolved alerts"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs and Searching */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-850">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["ALL", "CRITICAL", "WARNING", "SYSTEM"] as const).map((tab) => (
            <button
              id={`tab-btn-${tab}`}
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 text-xs font-mono font-medium rounded transition-all cursor-pointer ${
                activeTab === tab
                  ? "bg-indigo-600 text-white font-bold"
                  : "bg-slate-950 text-slate-400 hover:bg-slate-850"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <input
            id="search-logs-input"
            type="text"
            placeholder="Search log triggers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs py-1.5 pl-8 pr-3 bg-slate-950 text-slate-200 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
        </div>
      </div>

      {/* Logs Table Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 py-10">
            <Info className="w-8 h-8 text-slate-600 mb-2" />
            <p className="font-medium text-slate-400">No alert logs match your query</p>
            <p className="text-xs text-slate-500 mt-1">Adjust search parameters or generate simulated vibration events.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  log.resolved
                    ? "bg-slate-950/40 border-slate-850/80"
                    : "bg-slate-950 border-rose-950/40 hover:border-slate-800"
                }`}
              >
                <div className="flex items-start gap-3.5 max-w-xl">
                  {/* Status Symbol Indicator */}
                  <div className="mt-0.5 flex-shrink-0">
                    {log.status === "CRITICAL" ? (
                      <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        <AlertTriangle className="w-4 h-4 animate-bounce" />
                      </div>
                    ) : log.status === "WARNING" ? (
                      <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <Info className="w-4 h-4" />
                      </div>
                    )}
                  </div>

                  <div>
                    {/* Device Tag & Status metadata */}
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-bold text-slate-200 text-xs">{log.deviceName}</span>
                      <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded font-semibold ${getStatusBadgeStyles(log.status)}`}>
                        {log.status}
                      </span>
                      {log.vibrationLevel > 0 && (
                        <span className="text-[10px] text-indigo-400 font-mono">
                          Magnitude: <strong>{log.vibrationLevel}%</strong>
                        </span>
                      )}
                    </div>

                    <p className="text-slate-300 text-xs leading-relaxed">{log.message}</p>

                    {/* Timeline metadata */}
                    <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-slate-500 font-mono mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        Trig: {log.timestamp}
                      </span>
                      {log.resolved && (
                        <span className="text-emerald-500 flex items-center gap-1 bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-900/30">
                          ✓ Resolved {log.resolvedAt}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Resolve controller for active triggers */}
                {!log.resolved && (
                  <button
                    id={`resolve-alert-btn-${log.id}`}
                    onClick={() => onResolveLog(log.id)}
                    className="p-1.5 px-3 text-xs font-mono font-bold bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-705 text-emerald-450 rounded-lg flex items-center justify-center gap-1.5 transition-all self-end md:self-center cursor-pointer"
                  >
                    ✓ Resolve
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
