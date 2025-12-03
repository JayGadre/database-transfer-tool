import React from "react";
import { Link } from "react-router-dom";
import { GitBranch, Lock, Zap, Layers, Database } from "lucide-react";

export default function Home() {
  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="grid md:grid-cols-[3fr,2fr] gap-10 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-xs border border-emerald-500/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Git DB Preview • Agent-Based DB Sync
          </div>

          <h1 className="text-4xl md:text-5xl font-extrabold text-white leading-tight">
            Version your{" "}
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              databases
            </span>{" "}
            like code.
          </h1>

          <p className="text-gray-300 text-sm md:text-base max-w-xl">
            Git DB lets you create “commits” of schema and data, branch
            migrations safely, and sync between PostgreSQL and MySQL using
            lightweight agents — all from a single dashboard.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/signup"
              className="px-4 py-2.5 rounded-full bg-emerald-500 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Get Started – It’s Free
            </Link>
            <a
              href="#features"
              className="px-4 py-2.5 rounded-full border border-slate-700 text-sm text-gray-200 hover:border-emerald-400 hover:text-emerald-300 transition flex items-center gap-2"
            >
              <GitBranch className="w-4 h-4" />
              See how Git DB works
            </a>
          </div>

          <div className="flex gap-6 text-xs text-gray-400">
            <span className="flex items-center gap-2">
              <Lock className="w-3 h-3" /> Agent-first security
            </span>
            <span className="flex items-center gap-2">
              <Database className="w-3 h-3" /> PostgreSQL & MySQL
            </span>
            <span className="flex items-center gap-2">
              <Zap className="w-3 h-3" /> Incremental transfers
            </span>
          </div>
        </div>

        {/* Right “preview” card */}
        <div className="bg-slate-900/70 border border-slate-700 rounded-3xl p-4 md:p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs uppercase tracking-[0.2em] text-gray-400">
              Git DB • Live Preview
            </span>
            <span className="px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[10px] border border-emerald-500/40">
              Connected Agents: 3
            </span>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between rounded-xl bg-slate-800/70 px-3 py-2">
              <span className="font-mono text-emerald-300">
                feature/add-billing
              </span>
              <span className="text-gray-400">3 pending migrations</span>
            </div>
            <div className="space-y-2 bg-slate-900/60 rounded-xl p-3">
              <div className="flex justify-between text-[11px] text-gray-400">
                <span>commit</span>
                <span>status</span>
                <span>impact</span>
              </div>
              <Row
                label="Create table invoices"
                status="applied"
                color="emerald"
              />
              <Row
                label="Add index on users(email)"
                status="pending"
                color="amber"
              />
              <Row
                label="Drop legacy temp table"
                status="skipped"
                color="sky"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="space-y-6">
        <h2 className="text-xl md:text-2xl font-semibold text-white">
          Why teams use Git DB
        </h2>
        <div className="grid md:grid-cols-3 gap-6 text-sm">
          <FeatureCard
            icon={<GitBranch className="w-5 h-5 text-emerald-300" />}
            title="Branch your schema"
            desc="Experiment safely using branches for migrations. Merge only when you’re ready."
          />
          <FeatureCard
            icon={<Layers className="w-5 h-5 text-cyan-300" />}
            title="Agent-based sync"
            desc="Run agents close to your databases for secure, low-latency transfers."
          />
          <FeatureCard
            icon={<Zap className="w-5 h-5 text-amber-300" />}
            title="Incremental transfers"
            desc="Sync only what changed. Resume long-running jobs without starting over."
          />
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-semibold text-gray-100 text-sm">{title}</h3>
      </div>
      <p className="text-gray-400 text-xs">{desc}</p>
    </div>
  );
}

function Row({ label, status, color }) {
  const colorMap = {
    emerald: "text-emerald-300 bg-emerald-500/10 border-emerald-500/40",
    amber: "text-amber-300 bg-amber-500/10 border-amber-500/40",
    sky: "text-sky-300 bg-sky-500/10 border-sky-500/40",
  };
  return (
    <div className="flex justify-between items-center text-[11px]">
      <span className="text-gray-300">{label}</span>
      <span
        className={`px-2 py-0.5 rounded-full border ${colorMap[color]} uppercase tracking-wide`}
      >
        {status}
      </span>
    </div>
  );
}
