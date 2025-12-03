import React from "react";
import { GitBranch, GitCommit, Database, ArrowRight } from "lucide-react";

const ACTIVITY = [
  {
    id: 1,
    type: "branch",
    title: "Created branch feature/add-billing",
    time: "3 min ago",
    meta: "from main",
  },
  {
    id: 2,
    type: "commit",
    title: "Applied migration 2025_03_10_add_invoices",
    time: "10 min ago",
    meta: "staging-postgres",
  },
  {
    id: 3,
    type: "sync",
    title: "Synced prod-postgres → analytics-mysql",
    time: "28 min ago",
    meta: "1.2M rows transferred",
  },
];

export default function Activity() {
  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl md:text-2xl font-semibold text-white">
          Activity
        </h2>
        <p className="text-xs text-gray-400">
          Demo timeline showing Git-style events for Git DB.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
        {ACTIVITY.map((item, index) => (
          <div key={item.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                <IconFor type={item.type} />
              </div>
              {index < ACTIVITY.length - 1 && (
                <div className="w-px flex-1 bg-slate-800 mt-1" />
              )}
            </div>
            <div className="flex-1 pb-4">
              <h3 className="text-sm font-semibold text-gray-100">
                {item.title}
              </h3>
              <p className="text-xs text-gray-400">{item.meta}</p>
              <p className="text-[11px] text-slate-500 mt-1">{item.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function IconFor({ type }) {
  if (type === "branch")
    return <GitBranch className="w-4 h-4 text-emerald-300" />;
  if (type === "commit") return <GitCommit className="w-4 h-4 text-cyan-300" />;
  return <Database className="w-4 h-4 text-amber-300" />;
}
