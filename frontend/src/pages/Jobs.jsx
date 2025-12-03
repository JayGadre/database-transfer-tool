import React from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
} from "lucide-react";

const MOCK_JOBS = [
  {
    id: 1012,
    branch: "main",
    source: "prod-postgres",
    dest: "analytics-mysql",
    status: "completed",
    duration: "32s",
    rows: "1.2M",
  },
  {
    id: 1013,
    branch: "feature/add-billing",
    source: "staging-postgres",
    dest: "staging-mysql",
    status: "running",
    duration: "14s",
    rows: "87k",
  },
  {
    id: 1014,
    branch: "hotfix/user-email-index",
    source: "prod-postgres",
    dest: "prod-postgres",
    status: "failed",
    duration: "8s",
    rows: "12k",
  },
];

export default function Jobs() {
  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-xl md:text-2xl font-semibold text-white">Jobs</h2>
          <p className="text-xs text-gray-400">
            Demo view of recent Git DB transfer jobs.
          </p>
        </div>
      </header>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
        <table className="w-full text-xs md:text-sm">
          <thead className="bg-slate-900/90 text-gray-400 text-[11px] uppercase">
            <tr>
              <th className="text-left px-4 py-3">Job ID</th>
              <th className="text-left px-4 py-3">Branch</th>
              <th className="text-left px-4 py-3">Source → Dest</th>
              <th className="text-left px-4 py-3">Rows</th>
              <th className="text-left px-4 py-3">Duration</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_JOBS.map((job) => (
              <tr
                key={job.id}
                className="border-t border-slate-800/80 hover:bg-slate-800/60 transition"
              >
                <td className="px-4 py-3 font-mono text-gray-100">#{job.id}</td>
                <td className="px-4 py-3 text-gray-200">{job.branch}</td>
                <td className="px-4 py-3 text-gray-300">
                  <span className="font-mono text-xs">{job.source}</span>
                  <span className="mx-1 text-slate-500">
                    <ArrowRight className="w-3 h-3 inline" />
                  </span>
                  <span className="font-mono text-xs">{job.dest}</span>
                </td>
                <td className="px-4 py-3 text-gray-300">{job.rows}</td>
                <td className="px-4 py-3 text-gray-300 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {job.duration}
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={job.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button className="text-emerald-300 hover:text-emerald-200 text-xs">
                    View logs
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/40 text-[11px]">
        <CheckCircle2 className="w-3 h-3" /> Completed
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/10 text-red-300 border border-red-500/40 text-[11px]">
        <XCircle className="w-3 h-3" /> Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/40 text-[11px]">
      <Loader2 className="w-3 h-3 animate-spin" /> Running
    </span>
  );
}
