/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import AppContent from "./AppContent";
import { LoginSim } from "./components/LoginSim";
import { ClerkProvider, SignedIn, SignedOut, SignIn } from "@clerk/clerk-react";
import { Shield, Database, Info } from "lucide-react";

const CLERK_PUBLISHABLE_KEY = ((import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY as string) || "";

export default function App() {
  const [demoLoggedIn, setDemoLoggedIn] = useState(false);
  const [demoUserEmail, setDemoUserEmail] = useState("");

  const hasClerkKey = CLERK_PUBLISHABLE_KEY.trim().length > 0;

  if (hasClerkKey) {
    // Clerk login
    return (
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
        <SignedIn>
          <AppContent isClerkActive={true} />
        </SignedIn>
        
        <SignedOut>
          <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden select-none">
            {/* Background */}
            <div className="absolute inset-x-0 top-0 h-40 bg-indigo-500/5 mix-blend-screen filter blur-[100px] pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-indigo-600/5 rounded-full border border-indigo-500/5 animate-pulse pointer-events-none" />

            {/* Title card */}
            <div className="text-center mb-6 z-10">
              <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 mb-3 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                <Shield className="w-8 h-8" />
              </div>
              <h1 className="font-display font-bold text-slate-100 text-lg tracking-tight">
                SecureSync
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-[320px] mx-auto">
                Sign in to view your devices and alerts.
              </p>
            </div>

            {/* Centered clerk login frame */}
            <div className="z-10 bg-slate-900/40 p-1.5 border border-slate-800 rounded-3xl backdrop-blur-md shadow-2xl">
              <SignIn routing="hash" />
            </div>

            {/* Footer */}
            <div className="mt-8 flex items-center gap-2 text-[10px] text-slate-600 font-mono">
              <Database className="w-3.5 h-3.5" />
              <span>Login provided by Clerk</span>
            </div>
          </div>
        </SignedOut>
      </ClerkProvider>
    );
  }

  // Demo login, used when no Clerk key is set
  if (!demoLoggedIn) {
    return (
      <div className="relative bg-slate-950">
        {/* Demo mode notice */}
        <div className="bg-gradient-to-r from-indigo-950/70 via-slate-950 to-indigo-950/70 py-2.5 px-4 text-center border-b border-indigo-900/30 relative z-30 flex items-center justify-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 py-0.5 px-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] uppercase font-mono tracking-wider font-bold text-indigo-300">
            <Info className="w-3 h-3" /> Note
          </div>
          <p className="text-xs text-slate-300 font-sans">
            Demo mode. To enable Clerk login, set 
            <code className="mx-1 px-1 bg-slate-900 border border-slate-800 rounded text-amber-400 text-[11px] font-mono">VITE_CLERK_PUBLISHABLE_KEY</code> 
            in your .env file.
          </p>
        </div>

        <LoginSim
          onLoginSuccess={(email) => {
            setDemoLoggedIn(true);
            setDemoUserEmail(email);
          }}
        />
      </div>
    );
  }

  return (
    <AppContent
      isClerkActive={false}
      onLogoutBypass={() => {
        setDemoLoggedIn(false);
        setDemoUserEmail("");
      }}
      bypassUserEmail={demoUserEmail}
    />
  );
}
