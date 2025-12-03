import React, { useState } from "react";
import { Save, Moon, SunMedium } from "lucide-react";

export default function Settings() {
  const [darkMode, setDarkMode] = useState(true);
  const [branchPrefix, setBranchPrefix] = useState("feature/");
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl md:text-2xl font-semibold text-white">
          Settings
        </h2>
        <p className="text-xs text-gray-400">
          Demo settings panel for Git DB. (Non-functional in demo)
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
          <h3 className="font-semibold text-sm text-gray-100">Appearance</h3>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs"
          >
            <span className="flex items-center gap-2 text-gray-200">
              {darkMode ? (
                <Moon className="w-4 h-4 text-indigo-300" />
              ) : (
                <SunMedium className="w-4 h-4 text-amber-300" />
              )}
              {darkMode ? "Dark mode" : "Light mode"}
            </span>
            <span className="text-[10px] text-slate-400 italic">
              Demo toggle
            </span>
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
          <h3 className="font-semibold text-sm text-gray-100">
            Git DB Behavior
          </h3>

          <div className="space-y-1 text-xs">
            <label className="text-gray-300">Default branch prefix</label>
            <input
              value={branchPrefix}
              onChange={(e) => setBranchPrefix(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-gray-100 text-xs outline-none focus:ring-1 focus:ring-emerald-400"
            />
            <p className="text-[11px] text-slate-500">
              Used when creating new schema migration branches.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs">
            <div>
              <p className="text-gray-200">Job notifications</p>
              <p className="text-slate-500 text-[11px]">
                Send email when a job completes or fails.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotifications((n) => !n)}
              className={`w-10 h-5 rounded-full flex items-center p-0.5 ${
                notifications ? "bg-emerald-500/80" : "bg-slate-600"
              }`}
            >
              <span
                className={`w-4 h-4 bg-white rounded-full transform transition ${
                  notifications ? "translate-x-5" : ""
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500 text-slate-950 text-xs font-semibold hover:bg-emerald-400 transition"
      >
        <Save className="w-4 h-4" />
        Save (demo only)
      </button>
    </div>
  );
}
