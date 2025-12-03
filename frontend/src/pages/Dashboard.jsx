import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAgents, getTransfers } from "../services/api";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Progress } from "../components/ui/progress";
import { Server, Workflow } from "lucide-react";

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
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-8">
      <h2 className="text-3xl font-bold tracking-tight text-gray-800">
        Dashboard
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Active Agents */}
        <Card className="shadow-lg rounded-2xl bg-white/80 backdrop-blur-xl">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Server className="w-6 h-6 text-blue-600" />
              <h3 className="font-semibold text-xl text-gray-800">
                Active Agents
              </h3>
            </div>

            <div className="space-y-3">
              {agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex justify-between items-center p-3 border rounded-xl bg-white shadow-sm"
                >
                  <span className="font-medium text-gray-700">
                    {agent.name}
                  </span>
                  <Badge
                    className={`${
                      agent.status === "online"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    } px-3 py-1 rounded-full`}
                  >
                    {agent.status}
                  </Badge>
                </div>
              ))}

              {agents.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-gray-500 mb-3">No active agents</p>
                  <Link
                    to="/downloads"
                    className="text-blue-600 hover:underline text-sm font-medium"
                  >
                    Download Agent
                  </Link>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Transfers */}
        <Card className="shadow-lg rounded-2xl bg-white/80 backdrop-blur-xl">
          <CardContent className="p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <Workflow className="w-6 h-6 text-purple-600" />
                <h3 className="font-semibold text-xl text-gray-800">
                  Recent Transfers
                </h3>
              </div>
              <div className="space-x-2">
                <Button
                  asChild
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <Link to="/downloads">Download Agent</Link>
                </Button>
                <Button
                  asChild
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Link to="/transfer/new">New Job</Link>
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              {transfers.map((job) => (
                <Card
                  key={job.id}
                  className="border rounded-xl p-4 bg-white shadow-sm"
                >
                  <div className="flex justify-between mb-2">
                    <span className="font-medium text-gray-800 text-sm">
                      Job #{job.id}
                    </span>
                    <Badge
                      className={`${
                        job.status === "completed"
                          ? "bg-green-100 text-green-700"
                          : job.status === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      } px-3 py-1 rounded-full text-xs`}
                    >
                      {job.status}
                    </Badge>
                  </div>

                  <div className="text-sm text-gray-600 mb-3">
                    {job.tables.length} tables
                  </div>

                  {(job.status === "in_progress" ||
                    job.status === "pending") && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Progress</span>
                        <span>
                          {job.processed_rows} / {job.total_rows} rows
                        </span>
                      </div>
                      <Progress
                        value={
                          job.total_rows > 0
                            ? (job.processed_rows / job.total_rows) * 100
                            : 0
                        }
                        className="h-2"
                      />
                    </div>
                  )}
                </Card>
              ))}

              {transfers.length === 0 && (
                <p className="text-gray-500 text-center py-4">
                  No transfer jobs
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
