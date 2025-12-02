import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAgents, createTransfer, validateConnection, getDatabasesDynamic, getTablesDynamic } from '../services/api';

function TransferWizard() {
    const [step, setStep] = useState(1);
    const [agents, setAgents] = useState([]);
    const navigate = useNavigate();

    // Source State
    const [sourceConfig, setSourceConfig] = useState({
        agentId: '',
        type: 'postgres',
        host: 'localhost',
        port: 5432,
        user: 'postgres',
        password: '',
        dbname: 'postgres' // Initial DB to connect to
    });
    const [sourceConnected, setSourceConnected] = useState(false);
    const [sourceDbs, setSourceDbs] = useState([]);
    const [selectedSourceDb, setSelectedSourceDb] = useState('');
    const [sourceTables, setSourceTables] = useState([]);
    const [selectedTables, setSelectedTables] = useState([]);

    // Destination State
    const [destConfig, setDestConfig] = useState({
        agentId: '',
        type: 'postgres',
        host: 'localhost',
        port: 5432,
        user: 'postgres',
        password: '',
        dbname: 'postgres'
    });
    const [destConnected, setDestConnected] = useState(false);
    const [destDbs, setDestDbs] = useState([]);
    const [selectedDestDb, setSelectedDestDb] = useState('');

    useEffect(() => {
        const fetchAgents = async () => {
            try {
                const res = await getAgents();
                setAgents(res.data);
            } catch (error) {
                console.error("Failed to fetch agents", error);
            }
        };
        fetchAgents();
    }, []);

    const handleConnect = async (side) => {
        const config = side === 'source' ? sourceConfig : destConfig;
        const setConnected = side === 'source' ? setSourceConnected : setDestConnected;

        if (!config.agentId) {
            alert('Please select an agent');
            return;
        }

        try {
            await validateConnection(parseInt(config.agentId), config.type, {
                host: config.host,
                port: parseInt(config.port),
                user: config.user,
                password: config.password,
                dbname: config.dbname
            });
            setConnected(true);
        } catch (error) {
            console.error("Connection failed", error);
            alert(`Failed to connect to ${side} database`);
            setConnected(false);
        }
    };

    const handleNext = async () => {
        if (step === 1) {
            if (!sourceConnected || !destConnected) {
                alert('Please connect both source and destination databases');
                return;
            }
            // Fetch Databases for next step
            try {
                const srcRes = await getDatabasesDynamic(parseInt(sourceConfig.agentId), sourceConfig.type, {
                    host: sourceConfig.host,
                    port: parseInt(sourceConfig.port),
                    user: sourceConfig.user,
                    password: sourceConfig.password,
                    dbname: sourceConfig.dbname
                });
                setSourceDbs(srcRes.data);

                const dstRes = await getDatabasesDynamic(parseInt(destConfig.agentId), destConfig.type, {
                    host: destConfig.host,
                    port: parseInt(destConfig.port),
                    user: destConfig.user,
                    password: destConfig.password,
                    dbname: destConfig.dbname
                });
                setDestDbs(dstRes.data);

                setStep(2);
            } catch (error) {
                console.error("Failed to fetch databases", error);
                alert("Failed to fetch databases. Check connections.");
            }
        } else if (step === 2) {
            if (!selectedSourceDb || !selectedDestDb || selectedTables.length === 0) {
                alert('Please select source DB, destination DB, and at least one table');
                return;
            }
            handleSubmit();
        }
    };

    const handleSourceDbChange = async (dbName) => {
        setSelectedSourceDb(dbName);
        try {
            const res = await getTablesDynamic(parseInt(sourceConfig.agentId), sourceConfig.type, {
                host: sourceConfig.host,
                port: parseInt(sourceConfig.port),
                user: sourceConfig.user,
                password: sourceConfig.password,
                dbname: sourceConfig.dbname // Still connect to initial DB, but query tables for dbName? 
                // Wait, if we change DB, we might need to update config.dbname if the connector requires it.
                // For Postgres, we usually connect to the specific DB. 
                // But our API `getTablesDynamic` takes `db_name` as a separate arg.
                // The Agent implementation for Postgres currently ignores `db_name` and lists tables of connected DB.
                // This is a limitation I noted in `connector.go`.
                // Ideally, we should update `config.dbname` to `dbName` when calling `getTablesDynamic` if the connector supports it.
                // Let's try passing `dbName` and also updating config passed to it if needed.
                // Actually, for Postgres, we MUST connect to the target DB to list its tables properly if they are in different DBs.
                // So let's update the config passed to `getTablesDynamic` to use `dbName` as `dbname`.
            }, dbName);

            // Correction: For Postgres, we need to connect to the new DB.
            // So I should pass `dbname: dbName` in the config.
            const configForTables = {
                host: sourceConfig.host,
                port: parseInt(sourceConfig.port),
                user: sourceConfig.user,
                password: sourceConfig.password,
                dbname: dbName
            };
            const res2 = await getTablesDynamic(parseInt(sourceConfig.agentId), sourceConfig.type, configForTables, dbName);
            setSourceTables(res2.data);
        } catch (error) {
            console.error("Failed to fetch tables", error);
            setSourceTables([]);
        }
    };

    const handleTableToggle = (table) => {
        if (selectedTables.includes(table)) {
            setSelectedTables(selectedTables.filter(t => t !== table));
        } else {
            setSelectedTables([...selectedTables, table]);
        }
    };

    const handleSubmit = async () => {
        const payload = {
            source_agent_id: parseInt(sourceConfig.agentId),
            destination_agent_id: parseInt(destConfig.agentId),
            source_db_config: {
                ...sourceConfig,
                port: parseInt(sourceConfig.port),
                dbname: selectedSourceDb
            },
            destination_db_config: {
                ...destConfig,
                port: parseInt(destConfig.port),
                dbname: selectedDestDb
            },
            tables: selectedTables
        };

        try {
            await createTransfer(payload);
            navigate('/dashboard');
        } catch (error) {
            alert('Failed to create transfer job');
        }
    };

    const renderConnectionForm = (side, config, setConfig, connected, handleConnect) => (
        <div className="bg-gray-50 p-4 rounded border">
            <h3 className="font-bold mb-4 capitalize">{side} Database</h3>
            <div className="space-y-3">
                <div>
                    <label className="block text-sm font-medium">Agent</label>
                    <select
                        value={config.agentId}
                        onChange={e => setConfig({ ...config, agentId: e.target.value })}
                        className="w-full border p-2 rounded"
                    >
                        <option value="">Select Agent</option>
                        {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium">Type</label>
                    <select
                        value={config.type}
                        onChange={e => setConfig({ ...config, type: e.target.value })}
                        className="w-full border p-2 rounded"
                    >
                        <option value="postgres">PostgreSQL</option>
                        <option value="mysql">MySQL</option>
                    </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-sm font-medium">Host</label>
                        <input
                            type="text"
                            value={config.host}
                            onChange={e => setConfig({ ...config, host: e.target.value })}
                            className="w-full border p-2 rounded"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium">Port</label>
                        <input
                            type="number"
                            value={config.port}
                            onChange={e => setConfig({ ...config, port: e.target.value })}
                            className="w-full border p-2 rounded"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-sm font-medium">User</label>
                        <input
                            type="text"
                            value={config.user}
                            onChange={e => setConfig({ ...config, user: e.target.value })}
                            className="w-full border p-2 rounded"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium">Password</label>
                        <input
                            type="password"
                            value={config.password}
                            onChange={e => setConfig({ ...config, password: e.target.value })}
                            className="w-full border p-2 rounded"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium">Initial DB</label>
                    <input
                        type="text"
                        value={config.dbname}
                        onChange={e => setConfig({ ...config, dbname: e.target.value })}
                        className="w-full border p-2 rounded"
                        placeholder="postgres or mysql"
                    />
                </div>
                <button
                    type="button"
                    onClick={() => handleConnect(side)}
                    className={`w-full py-2 rounded text-white ${connected ? 'bg-green-500' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                    {connected ? 'Connected' : 'Connect'}
                </button>
            </div>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto bg-white p-6 rounded shadow">
            <h2 className="text-2xl font-bold mb-6">Create Transfer Job</h2>

            {step === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {renderConnectionForm('source', sourceConfig, setSourceConfig, sourceConnected, handleConnect)}
                    {renderConnectionForm('destination', destConfig, setDestConfig, destConnected, handleConnect)}
                </div>
            )}

            {step === 2 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Source Selection */}
                    <div className="border p-4 rounded">
                        <h3 className="font-bold mb-4">Source Selection</h3>
                        <div className="mb-4">
                            <label className="block text-sm font-medium">Select Database</label>
                            <select
                                value={selectedSourceDb}
                                onChange={e => handleSourceDbChange(e.target.value)}
                                className="w-full border p-2 rounded"
                            >
                                <option value="">Select Database</option>
                                {sourceDbs.map(db => <option key={db} value={db}>{db}</option>)}
                            </select>
                        </div>
                        {selectedSourceDb && (
                            <div>
                                <label className="block text-sm font-medium mb-2">Select Tables</label>
                                <div className="border p-2 rounded max-h-60 overflow-y-auto">
                                    {sourceTables.map(table => (
                                        <div key={table} className="flex items-center mb-2">
                                            <input
                                                type="checkbox"
                                                id={`table-${table}`}
                                                checked={selectedTables.includes(table)}
                                                onChange={() => handleTableToggle(table)}
                                                className="mr-2"
                                            />
                                            <label htmlFor={`table-${table}`}>{table}</label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Destination Selection */}
                    <div className="border p-4 rounded">
                        <h3 className="font-bold mb-4">Destination Selection</h3>
                        <div className="mb-4">
                            <label className="block text-sm font-medium">Select Database</label>
                            <select
                                value={selectedDestDb}
                                onChange={e => setSelectedDestDb(e.target.value)}
                                className="w-full border p-2 rounded"
                            >
                                <option value="">Select Database</option>
                                {destDbs.map(db => <option key={db} value={db}>{db}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            )}

            <div className="mt-8 flex justify-end">
                {step === 2 && (
                    <button
                        onClick={() => setStep(1)}
                        className="bg-gray-500 text-white px-4 py-2 rounded mr-4"
                    >
                        Back
                    </button>
                )}
                <button
                    onClick={handleNext}
                    className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
                >
                    {step === 1 ? 'Next' : 'Start Transfer'}
                </button>
            </div>
        </div>
    );
}

export default TransferWizard;
