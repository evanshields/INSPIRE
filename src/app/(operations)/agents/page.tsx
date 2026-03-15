"use client";

import { useState, useEffect } from "react";
import { Bot, RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AgentStatus {
  gateway: { healthy: boolean; url: string };
  agents: any[];
  error?: string;
}

export default function AgentsPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/agents/status", { credentials: "include" });
      const data = await res.json();
      setStatus(data);
    } catch {
      setStatus({ gateway: { healthy: false, url: "" }, agents: [], error: "Failed to fetch" });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agents</h1>
          <p className="text-muted-foreground text-sm">OpenClaw gateway and AI agent status</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchStatus} disabled={loading}>
          <RefreshCw className={`size-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Gateway Health</CardTitle>
            {status?.gateway.healthy ? (
              <CheckCircle className="size-5 text-green-500" />
            ) : (
              <XCircle className="size-5 text-red-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={status?.gateway.healthy ? "default" : "destructive"}>
                {loading ? "Checking..." : status?.gateway.healthy ? "Online" : "Offline"}
              </Badge>
              {status?.gateway.url && (
                <span className="text-xs text-muted-foreground">{status.gateway.url}</span>
              )}
            </div>
            {status?.error && (
              <p className="text-sm text-red-500 mt-2">{status.error}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Agents</CardTitle>
            <Bot className="size-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {loading ? "..." : status?.agents?.length ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {status?.agents && status.agents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Agent Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {status.agents.map((agent: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <Bot className="size-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">{agent.name || `Agent ${i + 1}`}</p>
                      {agent.model && <p className="text-xs text-muted-foreground">{agent.model}</p>}
                    </div>
                  </div>
                  <Badge variant={agent.status === "active" ? "default" : "secondary"}>
                    {agent.status || "unknown"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
