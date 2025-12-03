import React, { useEffect, useState } from "react";
import {
  getLatestVersion,
  getPlatforms,
  getDownloadUrl,
} from "../services/downloads";
import {
  Download,
  Monitor,
  Server,
  Terminal,
  Shield,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export default function Downloads() {
  const [latestVersion, setLatestVersion] = useState(null);
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPlatform, setSelectedPlatform] = useState(null);

  useEffect(() => {
    const fetchInfo = async () => {
      try {
        const [versionRes, platformsRes] = await Promise.all([
          getLatestVersion(),
          getPlatforms(),
        ]);
        setLatestVersion(versionRes.data);
        setPlatforms(platformsRes.data.platforms);

        // Auto detect OS
        const ua = navigator.userAgent.toLowerCase();
        let detected = null;
        if (ua.includes("win")) detected = "windows";
        else if (ua.includes("mac")) detected = "darwin";
        else if (ua.includes("linux")) detected = "linux";

        const match = platformsRes.data.platforms.find((p) =>
          p.name.includes(detected)
        );
        if (match) setSelectedPlatform(match);
      } catch (err) {
        setError("Failed to load download information.");
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, []);

  const getIcon = (name) => {
    if (name.includes("windows")) return <Monitor className="w-6 h-6" />;
    if (name.includes("linux")) return <Terminal className="w-6 h-6" />;
    if (name.includes("darwin")) return <Server className="w-6 h-6" />;
    return <Download className="w-6 h-6" />;
  };

  const getName = (name) => {
    if (name.includes("windows")) return "Windows (x64)";
    if (name.includes("linux")) return "Linux (x64)";
    if (name.includes("darwin") && name.includes("arm64"))
      return "macOS (Apple Silicon)";
    if (name.includes("darwin")) return "macOS (Intel)";
    return name;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin h-12 w-12 rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-12">
      {/* HERO */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 text-transparent bg-clip-text">
          Download Agent
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Secure, lightweight Go agent for high-speed database transfers.
        </p>

        {latestVersion && (
          <div className="inline-flex items-center bg-blue-50 px-4 py-2 rounded-full text-blue-700 text-sm font-medium">
            Latest Version: v{latestVersion.version}
          </div>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <div className="bg-red-50 p-4 border-l-4 border-red-500 rounded flex items-center gap-3">
          <AlertCircle className="text-red-500" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {/* PLATFORMS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {platforms.map((p) => (
          <div
            key={p.name}
            onClick={() => setSelectedPlatform(p)}
            className={`
              relative p-6 border-2 rounded-xl cursor-pointer transition 
              ${
                selectedPlatform?.name === p.name
                  ? "border-blue-500 bg-blue-50 shadow-lg scale-[1.02]"
                  : "border-gray-200 hover:border-blue-300 hover:shadow-md"
              }
            `}
          >
            {selectedPlatform?.name === p.name && (
              <CheckCircle className="absolute top-2 right-2 text-blue-600 w-5 h-5" />
            )}

            <div className="flex justify-between items-center mb-4">
              <div
                className={`p-3 rounded-lg ${
                  selectedPlatform?.name === p.name
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {getIcon(p.name)}
              </div>
              <span className="text-sm text-gray-600">{p.size_mb} MB</span>
            </div>

            <h3 className="font-semibold text-lg">{getName(p.name)}</h3>

            <p className="text-xs text-gray-500 font-mono truncate mt-1">
              SHA256: {p.sha256.substring(0, 10)}...
            </p>

            <a
              href={
                latestVersion
                  ? getDownloadUrl(latestVersion.version, p.name)
                  : "#"
              }
              onClick={(e) => e.stopPropagation()}
              className={`mt-4 block w-full text-center py-2 rounded-lg font-medium text-sm ${
                selectedPlatform?.name === p.name
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              <Download className="w-4 h-4 inline mr-2" />
              Download
            </a>
          </div>
        ))}
      </div>

      {/* INSTALLATION INSTRUCTIONS */}
      {selectedPlatform && (
        <div className="bg-white shadow border rounded-2xl">
          <div className="p-6 border-b bg-gray-50 flex items-center gap-3">
            <Terminal className="text-gray-500" />
            <h2 className="text-xl font-semibold">
              Installation Instructions — {getName(selectedPlatform.name)}
            </h2>
          </div>

          <div className="p-8 space-y-10">
            {/* ---------- WINDOWS ---------- */}
            {selectedPlatform.name.includes("windows") && (
              <>
                <Step number={1} title="Download & Extract">
                  Place it in:
                  <code className="mx-1">C:\Program Files\DBAgent</code>
                </Step>

                <Step number={2} title="Create .env File">
                  <CodeBlock>{`AGENT_NAME=agent-windows-1
BACKEND_URL=http://localhost:8000/api/v1
AGENT_PORT=8080`}</CodeBlock>
                </Step>

                <Step number={3} title="Run Agent">
                  <CodeBlock>{`.\\agent-windows-amd64.exe`}</CodeBlock>
                </Step>
              </>
            )}

            {/* ---------- LINUX / MAC ---------- */}
            {(selectedPlatform.name.includes("linux") ||
              selectedPlatform.name.includes("darwin")) && (
              <>
                <Step number={1} title="Make Executable">
                  <CodeBlock>{`chmod +x ${selectedPlatform.filename}`}</CodeBlock>
                </Step>

                <Step number={2} title="Create .env File">
                  <CodeBlock>{`AGENT_NAME=agent-1
BACKEND_URL=http://localhost:8000/api/v1
AGENT_PORT=8080`}</CodeBlock>
                </Step>

                <Step number={3} title="Run Agent">
                  <CodeBlock>{`./${selectedPlatform.filename}`}</CodeBlock>

                  {selectedPlatform.name.includes("darwin") && (
                    <p className="text-yellow-600 text-sm mt-2 flex items-center">
                      <Shield className="w-4 h-4 mr-2" />
                      macOS Note: Allow app in System Settings → Security.
                    </p>
                  )}
                </Step>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Reusable components */
function Step({ number, title, children }) {
  return (
    <div className="flex gap-4">
      <div className="h-8 w-8 flex-shrink-0 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
        {number}
      </div>
      <div>
        <h3 className="font-semibold mb-1">{title}</h3>
        <p className="text-gray-600">{children}</p>
      </div>
    </div>
  );
}

function CodeBlock({ children }) {
  return (
    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto mt-2">
      {children}
    </pre>
  );
}
