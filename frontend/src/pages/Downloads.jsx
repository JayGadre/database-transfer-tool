import React, { useEffect, useState } from "react";
import { getLatestVersion, getDownloadUrl } from "../services/downloads";

import { Download, Terminal, AlertCircle } from "lucide-react";

export default function Downloads() {
  const [latestVersion, setLatestVersion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const versionRes = await getLatestVersion();
        setLatestVersion(versionRes.data);
      } catch (err) {
        setError("Failed to load download information.");
      } finally {
        setLoading(false);
      }
    };

    fetchInfo();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin h-12 w-12 rounded-full border-b-2 border-emerald-400"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-12 text-gray-200">
      {/* ------------------------------------------------------- */}
      {/* HERO SECTION */}
      {/* ------------------------------------------------------- */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-extrabold bg-gradient-to-r from-emerald-400 to-blue-500 text-transparent bg-clip-text drop-shadow">
          Download Agent
        </h1>

        <p className="text-slate-400 max-w-3xl mx-auto">
          Secure, lightweight Go agent for high-speed database transfers.
        </p>

        {latestVersion && (
          <div className="inline-flex items-center bg-slate-800 px-4 py-2 rounded-full text-emerald-300 text-sm border border-slate-700">
            Latest Version: v{latestVersion.version}
          </div>
        )}
      </div>

      {/* ------------------------------------------------------- */}
      {/* ERROR BANNER */}
      {/* ------------------------------------------------------- */}
      {error && (
        <div className="bg-red-900/30 p-4 border-l-4 border-red-600 rounded flex items-center gap-3 text-red-300">
          <AlertCircle className="text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* ------------------------------------------------------- */}
      {/* DOWNLOAD BUTTON */}
      {/* ------------------------------------------------------- */}
      <div className="flex justify-center">
        <a
          href={getDownloadUrl()}
          download="agent-windows-amd64.exe"
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold py-4 px-8 rounded-lg transition flex items-center gap-2 text-lg"
        >
          <Download className="w-6 h-6" />
          Download Agent (Windows x64)
        </a>
      </div>

      {/* ------------------------------------------------------- */}
      {/* INSTALLATION INSTRUCTIONS */}
      {/* ------------------------------------------------------- */}
      <div className="bg-slate-900/70 border border-slate-700 rounded-2xl shadow-xl">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <Terminal className="text-emerald-300" />
          <h2 className="text-xl font-semibold">Installation Instructions</h2>
        </div>

        <div className="p-8 space-y-10">
          <Step number={1} title="Download & Extract">
            Place the agent in:
            <code className="mx-2 bg-slate-800 px-1 py-0.5 rounded border border-slate-700">
              C:\Program Files\DBAgent
            </code>
          </Step>

          <Step number={2} title="Create .env File">
            <CodeBlock>{`AGENT_NAME=agent-windows-1
BACKEND_URL=http://localhost:8000/api/v1
AGENT_PORT=8080`}</CodeBlock>
          </Step>

          <Step number={3} title="Run Agent">
            <CodeBlock>{`.\\agent-windows-amd64.exe`}</CodeBlock>
          </Step>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- */
/* REUSABLE STEP COMPONENT */
/* ------------------------------------------------------- */
function Step({ number, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="h-8 w-8 shrink-0 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400 flex items-center justify-center font-bold">
        {number}
      </div>
      <div>
        <h3 className="font-semibold text-lg text-gray-200">{title}</h3>
        <p className="text-slate-400 leading-relaxed">{children}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- */
/* REUSABLE CODE BLOCK */
/* ------------------------------------------------------- */
function CodeBlock({ children }) {
  return (
    <pre className="bg-slate-950 text-emerald-300 border border-slate-800 p-4 rounded-lg text-sm overflow-x-auto mt-2 shadow-inner">
      {children}
    </pre>
  );
}
