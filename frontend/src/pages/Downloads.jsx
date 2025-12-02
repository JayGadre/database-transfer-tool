import React, { useEffect, useState } from 'react';
import { getLatestVersion, getPlatforms, getDownloadUrl } from '../services/downloads';
import { Download, Monitor, Server, Terminal, Shield, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react';

function Downloads() {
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
                    getPlatforms()
                ]);
                setLatestVersion(versionRes.data);
                setPlatforms(platformsRes.data.platforms);

                // Auto-detect platform
                const userAgent = window.navigator.userAgent.toLowerCase();
                let detected = null;

                if (userAgent.includes('win')) detected = 'windows';
                else if (userAgent.includes('mac')) detected = 'darwin';
                else if (userAgent.includes('linux')) detected = 'linux';

                if (detected) {
                    // Find matching platform in available list
                    const match = platformsRes.data.platforms.find(p => p.name.includes(detected));
                    if (match) setSelectedPlatform(match);
                }
            } catch (err) {
                console.error("Failed to fetch download info", err);
                setError("Failed to load download information. Please try again later.");
            } finally {
                setLoading(false);
            }
        };

        fetchInfo();
    }, []);

    const getPlatformIcon = (name) => {
        if (name.includes('windows')) return <Monitor className="w-6 h-6" />;
        if (name.includes('linux')) return <Terminal className="w-6 h-6" />;
        if (name.includes('darwin')) return <Server className="w-6 h-6" />; // Using Server icon for macOS as generic
        return <Download className="w-6 h-6" />;
    };

    const getPlatformName = (name) => {
        if (name.includes('windows')) return 'Windows (x64)';
        if (name.includes('linux')) return 'Linux (x64)';
        if (name.includes('darwin') && name.includes('arm64')) return 'macOS (Apple Silicon)';
        if (name.includes('darwin')) return 'macOS (Intel)';
        return name;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Hero Section */}
            <div className="text-center mb-16">
                <h1 className="text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                    Download Agent
                </h1>
                <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                    Securely transfer your data with our high-performance Go agent.
                    Available for Windows, Linux, and macOS.
                </p>
                {latestVersion && (
                    <div className="mt-4 inline-flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
                        <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                        Latest Version: v{latestVersion.version}
                    </div>
                )}
            </div>

            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-8 rounded">
                    <div className="flex items-center">
                        <AlertCircle className="text-red-500 mr-2" />
                        <p className="text-red-700">{error}</p>
                    </div>
                </div>
            )}

            {/* Platform Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
                {platforms.map((platform) => (
                    <div
                        key={platform.name}
                        className={`
                            relative p-6 rounded-xl border-2 transition-all duration-300 cursor-pointer hover:shadow-lg
                            ${selectedPlatform?.name === platform.name
                                ? 'border-blue-500 bg-blue-50 shadow-md transform -translate-y-1'
                                : 'border-gray-200 bg-white hover:border-blue-300'}
                        `}
                        onClick={() => setSelectedPlatform(platform)}
                    >
                        {selectedPlatform?.name === platform.name && (
                            <div className="absolute -top-3 -right-3 bg-blue-500 text-white p-1 rounded-full shadow-md">
                                <CheckCircle className="w-4 h-4" />
                            </div>
                        )}
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-3 rounded-lg ${selectedPlatform?.name === platform.name ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}`}>
                                {getPlatformIcon(platform.name)}
                            </div>
                            <span className="text-xs font-medium text-gray-500">{platform.size_mb} MB</span>
                        </div>
                        <h3 className="font-bold text-lg mb-1">{getPlatformName(platform.name)}</h3>
                        <p className="text-xs text-gray-500 mb-4 font-mono truncate" title={platform.sha256}>
                            SHA: {platform.sha256.substring(0, 8)}...
                        </p>
                        <a
                            href={latestVersion ? getDownloadUrl(latestVersion.version, platform.name) : '#'}
                            className={`
                                flex items-center justify-center w-full py-2 rounded-lg text-sm font-medium transition-colors
                                ${selectedPlatform?.name === platform.name
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
                            `}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Download
                        </a>
                    </div>
                ))}
            </div>

            {/* Installation Instructions */}
            {selectedPlatform && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="bg-gray-50 px-8 py-6 border-b border-gray-200">
                        <h2 className="text-xl font-bold flex items-center">
                            <Terminal className="w-5 h-5 mr-3 text-gray-500" />
                            Installation Instructions for {getPlatformName(selectedPlatform.name)}
                        </h2>
                    </div>
                    <div className="p-8">
                        {selectedPlatform.name.includes('windows') && (
                            <div className="space-y-6">
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">1</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Download and Extract</h3>
                                        <p className="text-gray-600">Download the agent executable and move it to a dedicated folder (e.g., <code>C:\Program Files\DBAgent</code>).</p>
                                    </div>
                                </div>
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">2</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Configure</h3>
                                        <p className="text-gray-600 mb-2">Create a <code>.env</code> file in the same directory with the following content:</p>
                                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                                            {`AGENT_NAME=agent-windows-1
BACKEND_URL=http://localhost:8000/api/v1
AGENT_PORT=8080`}
                                        </pre>
                                    </div>
                                </div>
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">3</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Run Agent</h3>
                                        <p className="text-gray-600 mb-2">Open PowerShell as Administrator and run:</p>
                                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                                            {`.\\agent-windows-amd64.exe`}
                                        </pre>
                                    </div>
                                </div>
                            </div>
                        )}

                        {(selectedPlatform.name.includes('linux') || selectedPlatform.name.includes('darwin')) && (
                            <div className="space-y-6">
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">1</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Make Executable</h3>
                                        <p className="text-gray-600 mb-2">Open your terminal and run:</p>
                                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                                            {`chmod +x ${selectedPlatform.filename}`}
                                        </pre>
                                    </div>
                                </div>
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">2</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Configure</h3>
                                        <p className="text-gray-600 mb-2">Create a <code>.env</code> file:</p>
                                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                                            {`AGENT_NAME=agent-1
BACKEND_URL=http://localhost:8000/api/v1
AGENT_PORT=8080`}
                                        </pre>
                                    </div>
                                </div>
                                <div className="flex">
                                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mr-4">3</div>
                                    <div>
                                        <h3 className="font-bold mb-1">Run Agent</h3>
                                        <p className="text-gray-600 mb-2">Start the agent:</p>
                                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
                                            {`./${selectedPlatform.filename}`}
                                        </pre>
                                        {selectedPlatform.name.includes('darwin') && (
                                            <p className="text-yellow-600 text-sm mt-2 flex items-center">
                                                <Shield className="w-4 h-4 mr-1" />
                                                Note: On macOS, you may need to allow the application in System Settings &gt; Privacy & Security.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Downloads;
