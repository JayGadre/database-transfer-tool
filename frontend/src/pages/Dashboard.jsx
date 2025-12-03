import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAgents, getTransfers } from "../services/api";

import { Server, Workflow, ArrowRight } from "lucide-react";

export default function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [transfers, setTransfers] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [agentsRes, transfersRes] = await Promise.all([
          getAgents(),
          getTransfers(),
        ]);
        setAgents(agentsRes.data);
        setTransfers(transfersRes.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-10 text-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
          Dashboard
        </h2>

        <Link
          to="/transfer/new"
          className="px-4 py-2 rounded-full bg-emerald-500 text-slate-900 font-semibold text-sm hover:bg-emerald-400 transition"
        >
          + New Job
        </Link>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Agents */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Server className="w-6 h-6 text-emerald-300" />
            <h3 className="text-xl font-semibold">Active Agents</h3>
          </div>

          {agents.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-gray-400 mb-3">No agents online</p>
              <Link
                to="/downloads"
                className="text-emerald-300 hover:text-emerald-200 text-sm"
              >
                Download Agent
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex justify-between items-center px-4 py-3 rounded-xl bg-slate-950/40 border border-slate-800"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-100">
                      {agent.name}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      ID: {agent.id}
                    </span>
                  </div>

                  <StatusPill status={agent.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Transfer Jobs */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Workflow className="w-6 h-6 text-sky-300" />
              <h3 className="text-xl font-semibold">Recent Transfers</h3>
            </div>

            <div className="flex gap-2">
              <Link
                to="/downloads"
                className="text-xs px-3 py-1.5 bg-slate-800 rounded-lg border border-slate-700 text-gray-300 hover:text-white hover:border-slate-500 transition"
              >
                Agents
              </Link>
            </div>
          </div>

          {transfers.length === 0 ? (
            <p className="text-gray-400 py-6 text-center text-sm">
              No transfer jobs found.
            </p>
          ) : (
            <div className="space-y-4">
              {transfers.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl p-4 bg-slate-950/40 border border-slate-800"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium text-gray-100">
                      Job #{job.id}
                    </span>
                    <StatusPill status={job.status} />
                  </div>

                  <div className="text-xs text-slate-400 flex items-center gap-2 mb-3">
                    <span>{job.tables.length} tables</span>
                  </div>

                  {/* Progress for running jobs */}
                  {(job.status === "in_progress" ||
                    job.status === "pending") && (
                    <ProgressBar
                      current={job.processed_rows}
                      total={job.total_rows}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Activity Preview */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-100 flex items-center gap-2">
          <Workflow className="w-5 h-5 text-emerald-300" />
          Latest Activity (Demo Preview)
        </h3>

        <div className="space-y-3 text-sm">
          <DemoActivity
            label="Synced prod-postgres → analytics-mysql"
            time="35 seconds ago"
          />
          <DemoActivity
            label="Applied migration 2025_03_11_add_invoices"
            time="12 minutes ago"
          />
          <DemoActivity
            label="Created branch feature/billing"
            time="1 hour ago"
          />
        </div>

        <Link
          to="/activity"
          className="flex items-center gap-1 text-emerald-300 hover:text-emerald-200 text-xs"
        >
          View full activity <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}

/* ----------------- Reusable components ----------------- */

function StatusPill({ status }) {
  if (status === "online")
    return (
      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs border border-emerald-500/40">
        Online
      </span>
    );

  if (status === "completed")
    return (
      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs border border-emerald-500/40">
        Completed
      </span>
    );

  if (status === "failed")
    return (
      <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-xs border border-red-500/40">
        Failed
      </span>
    );

  if (status === "in_progress")
    return (
      <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs border border-sky-500/40">
        In Progress
      </span>
    );

  return (
    <span className="px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300 text-xs border border-yellow-500/40">
      Pending
    </span>
  );
}

function ProgressBar({ current, total }) {
  const value = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
      <div
        className="h-full bg-emerald-400 transition-all duration-500"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function DemoActivity({ label, time }) {
  return (
    <div className="flex justify-between items-center px-4 py-2 rounded-xl bg-slate-950/40 border border-slate-800">
      <span className="text-gray-100 text-xs">{label}</span>
      <span className="text-[10px] text-slate-500">{time}</span>
    </div>
  );
}
