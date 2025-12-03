import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAgents,
  createTransfer,
  validateConnection,
  getDatabasesDynamic,
  getTablesDynamic,
} from "../services/api";

import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Database, Server, ChevronRight, ChevronLeft } from "lucide-react";

export default function TransferWizard() {
  const [step, setStep] = useState(1);
  const [agents, setAgents] = useState([]);
  const navigate = useNavigate();

  // ---------- Source State ----------
  const [sourceConfig, setSourceConfig] = useState({
    agentId: "",
    type: "postgres",
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "",
    dbname: "postgres", // initial DB
  });
  const [sourceConnected, setSourceConnected] = useState(false);
  const [sourceDbs, setSourceDbs] = useState([]);
  const [selectedSourceDb, setSelectedSourceDb] = useState("");
  const [sourceTables, setSourceTables] = useState([]);
  const [selectedTables, setSelectedTables] = useState([]);

  // ---------- Destination State ----------
  const [destConfig, setDestConfig] = useState({
    agentId: "",
    type: "postgres",
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "",
    dbname: "postgres",
  });
  const [destConnected, setDestConnected] = useState(false);
  const [destDbs, setDestDbs] = useState([]);
  const [selectedDestDb, setSelectedDestDb] = useState("");

  // Fetch agents initially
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

  // ---------- Connect DB ----------
  const handleConnect = async (side) => {
    const config = side === "source" ? sourceConfig : destConfig;
    const setConnected =
      side === "source" ? setSourceConnected : setDestConnected;

    if (!config.agentId) {
      alert("Please select an agent");
      return;
    }

    try {
      await validateConnection(parseInt(config.agentId), config.type, {
        host: config.host,
        port: parseInt(config.port),
        user: config.user,
        password: config.password,
        dbname: config.dbname,
      });
      setConnected(true);
    } catch (error) {
      console.error("Connection failed", error);
      alert(`Failed to connect to ${side} database`);
      setConnected(false);
    }
  };

  // ---------- Step Navigation ----------
  const handleNext = async () => {
    if (step === 1) {
      if (!sourceConnected || !destConnected) {
        alert("Please connect both source and destination databases");
        return;
      }

      // Fetch DB lists for both sides
      try {
        const srcRes = await getDatabasesDynamic(
          parseInt(sourceConfig.agentId),
          sourceConfig.type,
          {
            host: sourceConfig.host,
            port: parseInt(sourceConfig.port),
            user: sourceConfig.user,
            password: sourceConfig.password,
            dbname: sourceConfig.dbname,
          }
        );
        setSourceDbs(srcRes.data);

        const dstRes = await getDatabasesDynamic(
          parseInt(destConfig.agentId),
          destConfig.type,
          {
            host: destConfig.host,
            port: parseInt(destConfig.port),
            user: destConfig.user,
            password: destConfig.password,
            dbname: destConfig.dbname,
          }
        );
        setDestDbs(dstRes.data);

        setStep(2);
      } catch (error) {
        console.error("Failed to fetch databases", error);
        alert("Failed to fetch databases. Check connections.");
      }
    } else if (step === 2) {
      if (!selectedSourceDb || !selectedDestDb || selectedTables.length === 0) {
        alert(
          "Please select source DB, destination DB, and at least one table"
        );
        return;
      }
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    }
  };

  // ---------- Source DB change & table fetch ----------
  const handleSourceDbChange = async (dbName) => {
    setSelectedSourceDb(dbName);
    try {
      const configForTables = {
        host: sourceConfig.host,
        port: parseInt(sourceConfig.port),
        user: sourceConfig.user,
        password: sourceConfig.password,
        dbname: dbName, // connect directly to selected DB
      };

      const res = await getTablesDynamic(
        parseInt(sourceConfig.agentId),
        sourceConfig.type,
        configForTables,
        dbName
      );
      setSourceTables(res.data);
    } catch (error) {
      console.error("Failed to fetch tables", error);
      setSourceTables([]);
    }
  };

  const handleTableToggle = (table) => {
    setSelectedTables((prev) =>
      prev.includes(table) ? prev.filter((t) => t !== table) : [...prev, table]
    );
  };

  // ---------- Submit transfer ----------
  const handleSubmit = async () => {
    const payload = {
      source_agent_id: parseInt(sourceConfig.agentId),
      destination_agent_id: parseInt(destConfig.agentId),
      source_db_config: {
        ...sourceConfig,
        port: parseInt(sourceConfig.port),
        dbname: selectedSourceDb,
      },
      destination_db_config: {
        ...destConfig,
        port: parseInt(destConfig.port),
        dbname: selectedDestDb,
      },
      tables: selectedTables,
    };

    try {
      await createTransfer(payload);
      navigate("/dashboard");
    } catch (error) {
      console.error("Failed to create transfer job", error);
      alert("Failed to create transfer job");
    }
  };

  // ---------- Shared connection form ----------
  const renderConnectionForm = (
    side,
    config,
    setConfig,
    connected,
    connectHandler
  ) => (
    <Card className="shadow-lg bg-white/80 backdrop-blur-xl rounded-2xl">
      <CardContent className="p-5 space-y-5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-lg capitalize">
              {side} Database
            </h3>
          </div>
          <Badge
            className={
              connected
                ? "bg-green-100 text-green-700"
                : "bg-gray-100 text-gray-600"
            }
          >
            {connected ? "Connected" : "Not connected"}
          </Badge>
        </div>

        {/* Agent */}
        <div className="space-y-1">
          <Label>Agent</Label>
          <Select
            value={config.agentId}
            onValueChange={(val) => setConfig({ ...config, agentId: val })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select agent" />
            </SelectTrigger>
            <SelectContent>
              {agents.map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Type */}
        <div className="space-y-1">
          <Label>Type</Label>
          <Select
            value={config.type}
            onValueChange={(val) => setConfig({ ...config, type: val })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="postgres">PostgreSQL</SelectItem>
              <SelectItem value="mysql">MySQL</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Host + Port */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>Host</Label>
            <Input
              value={config.host}
              onChange={(e) => setConfig({ ...config, host: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>Port</Label>
            <Input
              type="number"
              value={config.port}
              onChange={(e) => setConfig({ ...config, port: e.target.value })}
            />
          </div>
        </div>

        {/* User + Password */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>User</Label>
            <Input
              value={config.user}
              onChange={(e) => setConfig({ ...config, user: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>Password</Label>
            <Input
              type="password"
              value={config.password}
              onChange={(e) =>
                setConfig({ ...config, password: e.target.value })
              }
            />
          </div>
        </div>

        {/* Initial DB */}
        <div className="space-y-1">
          <Label>Initial DB</Label>
          <Input
            value={config.dbname}
            onChange={(e) => setConfig({ ...config, dbname: e.target.value })}
            placeholder="postgres / mysql / etc."
          />
        </div>

        <Button
          type="button"
          onClick={() => connectHandler(side)}
          className={`w-full flex items-center justify-center gap-2 ${
            connected ? "bg-green-600 hover:bg-green-700" : ""
          }`}
        >
          {connected ? (
            <>Connected</>
          ) : (
            <>
              Connect
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <Database className="w-7 h-7 text-blue-600" />
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
              Create Transfer Job
            </h2>
            <p className="text-gray-500 text-sm">
              Configure your source & destination, then pick tables to move.
            </p>
          </div>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              step === 1
                ? "bg-blue-600 text-white"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            1
          </div>
          <span className="text-sm md:text-base text-gray-700">
            Connections
          </span>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400" />
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              step === 2
                ? "bg-blue-600 text-white"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            2
          </div>
          <span className="text-sm md:text-base text-gray-700">
            Databases & Tables
          </span>
        </div>
      </div>

      {/* Step Content */}
      <Card className="shadow-xl bg-white/80 backdrop-blur-xl rounded-2xl">
        <CardContent className="p-6 space-y-6">
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderConnectionForm(
                "source",
                sourceConfig,
                setSourceConfig,
                sourceConnected,
                handleConnect
              )}
              {renderConnectionForm(
                "destination",
                destConfig,
                setDestConfig,
                destConnected,
                handleConnect
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Source Selection */}
              <Card className="bg-white border rounded-2xl">
                <CardContent className="p-4 space-y-4">
                  <h3 className="font-semibold text-lg">Source Selection</h3>

                  <div className="space-y-2">
                    <Label>Select Database</Label>
                    <Select
                      value={selectedSourceDb}
                      onValueChange={handleSourceDbChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select source database" />
                      </SelectTrigger>
                      <SelectContent>
                        {sourceDbs.map((db) => (
                          <SelectItem key={db} value={db}>
                            {db}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedSourceDb && (
                    <div className="space-y-2">
                      <Label>Select Tables</Label>
                      <div className="border rounded-xl max-h-64 overflow-y-auto p-3 space-y-2 bg-gray-50">
                        {sourceTables.length === 0 && (
                          <p className="text-xs text-gray-500">
                            No tables found or failed to load.
                          </p>
                        )}
                        {sourceTables.map((table) => (
                          <label
                            key={table}
                            className="flex items-center gap-2 text-sm cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              className="accent-blue-600"
                              checked={selectedTables.includes(table)}
                              onChange={() => handleTableToggle(table)}
                            />
                            <span>{table}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Destination Selection */}
              <Card className="bg-white border rounded-2xl">
                <CardContent className="p-4 space-y-4">
                  <h3 className="font-semibold text-lg">
                    Destination Selection
                  </h3>

                  <div className="space-y-2">
                    <Label>Select Database</Label>
                    <Select
                      value={selectedDestDb}
                      onValueChange={setSelectedDestDb}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select destination database" />
                      </SelectTrigger>
                      <SelectContent>
                        {destDbs.map((db) => (
                          <SelectItem key={db} value={db}>
                            {db}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            {step === 2 && (
              <Button
                variant="outline"
                onClick={handleBack}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>
            )}
            <Button
              onClick={handleNext}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
            >
              {step === 1 ? "Next" : "Start Transfer"}
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
