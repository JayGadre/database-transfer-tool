import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAgents, getTransfers } from '../services/api';

function Dashboard() {
    const [agents, setAgents] = useState([]);
    const [transfers, setTransfers] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [agentsRes, transfersRes] = await Promise.all([
                    getAgents(),
                    getTransfers()
                ]);
                setAgents(agentsRes.data);
                setTransfers(transfersRes.data);
            } catch (error) {
                console.error("Failed to fetch dashboard data", error);
            }
        };
        fetchData();
        const interval = setInterval(fetchData, 2000); // Poll every 2 seconds
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="max-w-6xl mx-auto p-6">
            <h2 className="text-2xl font-bold mb-6">Dashboard</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-white p-6 rounded shadow">
                    <h3 className="font-bold text-lg mb-4">Active Agents</h3>
                    <div className="space-y-2">
                        {agents.map(agent => (
                            <div key={agent.id} className="flex justify-between items-center p-2 border rounded">
                                <span>{agent.name}</span>
                                <span className={`px-2 py-1 rounded text-xs ${agent.status === 'online' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                    {agent.status}
                                </span>
                            </div>
                        ))}
                        {agents.length === 0 && (
                            <div className="text-center py-4">
                                <p className="text-gray-500 mb-2">No active agents</p>
                                <Link to="/downloads" className="text-blue-600 hover:underline text-sm font-medium">
                                    Download Agent
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-white p-6 rounded shadow">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-lg">Recent Transfers</h3>
                        <div className="space-x-2">
                            <Link to="/downloads" className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700">
                                Download Agent
                            </Link>
                            <Link to="/transfer/new" className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700">
                                New Transfer Job
                            </Link>
                        </div>
                    </div>
                    <div className="space-y-4">
                        {transfers.map(job => (
                            <div key={job.id} className="border p-4 rounded">
                                <div className="flex justify-between mb-2">
                                    <span className="font-medium">Job #{job.id}</span>
                                    <span className={`px-2 py-1 rounded text-xs ${job.status === 'completed' ? 'bg-green-100 text-green-800' :
                                        job.status === 'failed' ? 'bg-red-100 text-red-800' :
                                            'bg-yellow-100 text-yellow-800'
                                        }`}>
                                        {job.status}
                                    </span>
                                </div>
                                <div className="text-sm text-gray-600 mb-2">
                                    {job.tables.length} tables
                                </div>
                                {(job.status === 'in_progress' || job.status === 'pending') && (
                                    <div>
                                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                                            <span>Progress</span>
                                            <span>{job.processed_rows} / {job.total_rows} rows</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                                            <div
                                                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                                                style={{ width: `${job.total_rows > 0 ? (job.processed_rows / job.total_rows) * 100 : 0}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        {transfers.length === 0 && <p className="text-gray-500">No transfer jobs</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
