/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Shield, Lock, User, Cpu, ArrowRight, Eye, EyeOff } from "lucide-react";

interface LoginSimProps {
  onLoginSuccess: (userEmail: string) => void;
  defaultEmail?: string;
}

export const LoginSim: React.FC<LoginSimProps> = ({ onLoginSuccess, defaultEmail = "" }) => {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingStep, setLoadingStep] = useState<number>(-1);
  const [loginError, setLoginError] = useState("");

  const steps = [
    "Connecting to server...",
    "Checking account...",
    "Loading devices...",
    "Loading alert history...",
    "Opening dashboard...",
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setLoginError("Please enter your email and password.");
      return;
    }
    
    setLoginError("");
    setLoadingStep(0);
  };

  useEffect(() => {
    if (loadingStep >= 0 && loadingStep < steps.length) {
      const timer = setTimeout(() => {
        setLoadingStep((prev) => prev + 1);
      }, 700);
      return () => clearTimeout(timer);
    } else if (loadingStep === steps.length) {
      onLoginSuccess(email);
    }
  }, [loadingStep]);

  const handleQuickBypass = () => {
    setEmail("dev-admin@securesync.internal");
    setPassword("1234");
    setLoginError("");
    setLoadingStep(0);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
      
      {/* Background */}
      <div className="absolute inset-x-0 top-0 h-40 bg-indigo-500/5 mix-blend-screen filter blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-indigo-600/5 rounded-full border border-indigo-500/5 animate-pulse pointer-events-none" />
      
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 relative z-10 transition-all">
        {/* Loading steps */}
        {loadingStep >= 0 ? (
          <div className="flex flex-col items-center justify-center py-10 min-h-[320px]">
            <div className="relative mb-6">
              <span className="absolute -inset-2.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 animate-ping" />
              <div className="p-4 rounded-2xl bg-slate-950 border border-indigo-500/30 text-indigo-400">
                <Cpu className="w-8 h-8 animate-spin" />
              </div>
            </div>
            
            <h3 className="font-display font-semibold text-slate-100 text-base tracking-wide mb-2 uppercase">
              Signing in
            </h3>
            
            {/* Steps stream */}
            <div className="w-full bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-[11px] text-slate-400 flex flex-col gap-1.5 shadow-inner">
              {steps.map((step, idx) => {
                const isCompleted = idx < loadingStep;
                const isActive = idx === loadingStep;
                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 transition-all duration-300 ${
                      isCompleted ? "text-emerald-400 font-medium" : isActive ? "text-indigo-400 font-semibold" : "text-slate-600"
                    }`}
                  >
                    <span>{isCompleted ? "✓" : isActive ? "▶" : "○"}</span>
                    <p className="flex-1 leading-normal">{step}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 text-[10px] text-slate-500 font-mono">
              Please wait
            </div>
          </div>
        ) : (
          /* Sign in form */
          <div className="animate-fadeIn">
            {/* SecureSync Title Banner */}
            <div className="flex flex-col items-center text-center mb-8">
              <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-3 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                <Shield className="w-8 h-8" />
              </div>
              <h2 className="font-display font-bold text-slate-100 text-lg tracking-tight">
                SecureSync Dashboard
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-[280px]">
                Monitor your anti-theft devices and vibration alerts.
              </p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 bg-rose-950/40 border border-rose-800/30 text-rose-400 text-xs rounded-lg font-mono text-center">
                {loginError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Email Address */}
              <div>
                <label htmlFor="login-email-input" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    id="login-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg py-2 pl-9 pr-3 text-sm text-slate-200 focus:outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password-input" className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Password
                  </label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                  <input
                    id="login-password-input"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg py-2 pl-9 pr-10 text-sm text-slate-200 focus:outline-none transition-all font-mono"
                    required
                  />
                  <button
                    id="toggle-password-view-btn"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                id="connect-dashboard-payload-btn"
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 text-sm shadow-md hover:shadow-indigo-500/10 mt-2"
              >
                Sign in
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-slate-900 px-2 text-slate-500 font-mono font-medium">
                  or
                </span>
              </div>
            </div>

            {/* Demo account */}
            <button
              id="bypass-login-demo-btn"
              onClick={handleQuickBypass}
              className="w-full py-2 bg-slate-950 hover:bg-slate-800 text-indigo-400 hover:text-indigo-300 font-mono text-xs font-bold border border-indigo-900/30 hover:border-indigo-700 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              CONTINUE WITH DEMO ACCOUNT
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 text-center text-[10.5px] text-slate-600 font-mono">
        SecureSync v1.0
      </div>
    </div>
  );
};
