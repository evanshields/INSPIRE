"use client";

import { useState, useEffect } from "react";
import {
  Bot,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Timer,
  Trash2,
  BarChart3,
  Activity,
  Mail,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AgentStatus {
  gateway: { healthy: boolean; url: string };
  agents: any[];
  error?: string;
}

interface CronRun {
  id: string;
  jobName: string;
  status: string;
  result: any;
  error: string | null;
  durationMs: number | null;
  startedAt: string;
  completedAt: string | null;
}

const JOB_CONFIG: Record<string, { label: string; icon: any; schedule: string; description: string }> = {
  "cleanup-tokens": {
    label: "Token Cleanup",
    icon: Trash2,
    schedule: "Every hour",
    description: "Removes expired magic link tokens and admin sessions",
  },
  "pipeline-summary": {
    label: "Pipeline Summary",
    icon: Mail,
    schedule: "Daily at 7:00 AM",
    description: "Sends daily pipeline metrics email to the team",
  },
  "health-check": {
    label: "Health Check",
    icon: Activity,
    schedule: "Every 5 minutes",
    description: "Monitors Inspire app, database, and OpenClaw gateway",
  },
  "analytics-snapshot": {
    label: "Analytics Snapshot",
    icon: BarChart3,
    schedule: "Daily at midnight",
    description: "Captures daily KPI snapshot for trend analysis",
  },
};

export default function AgentsPage() {
  const [status, setStatus] = useState<AgentStatus | null>(null);
  const [cronRuns, setCronRuns] = useState<CronRun[]>([]);
  const [latestByJob, setLatestByJob] = useState<Record<string, CronRun | null>>({});
  const [loading, setLoading] = useState(true);
  const [cronLoading, setCronLoading] = useState(true);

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

  const fetchCronRuns = async () => {
    setCronLoading(true);
    try {
      const res = await fetch("/api/admin/cron-jobs", { credentials: "include" });
      const data = await res.json();
      setCronRuns(data.runs || []);
      setLatestByJob(data.latestByJob || {});
    } catch {}
    setCronLoading(false);
  };

  useEffect(() => {
    fetchStatus();
    fetchCronRuns();
  }, []);

  const refreshAll = () => {
    fetchStatus();
    fetchCronRuns();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agents & Automation</h1>
          <p className="text-muted-foreground text-sm">AI agents, gateway status, and scheduled tasks</p>
        </div>
        <Button variant="outline" size="sm" onClick={refreshAll} disabled={loading}>
          <RefreshCw className={`size-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* ─── AI Agents (OpenClaw) ─────────────────────────────── */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">AI Agents</h2>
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
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Agent Details</CardTitle>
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

      {/* ─── Scheduled Tasks ─────────────────────────────────── */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Scheduled Tasks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(JOB_CONFIG).map(([jobName, config]) => {
            const latest = latestByJob[jobName];
            const Icon = config.icon;
            const isHealthy = !latest || latest.status === "success";
            const lastRun = latest?.startedAt
              ? formatTimeAgo(new Date(latest.startedAt))
              : "Never";
            const duration = latest?.durationMs
              ? `${latest.durationMs}ms`
              : null;

            return (
              <Card key={jobName}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <Icon className="size-4 text-muted-foreground" />
                    <CardTitle className="text-sm font-medium">{config.label}</CardTitle>
                  </div>
                  {latest ? (
                    latest.status === "success" ? (
                      <CheckCircle className="size-4 text-green-500" />
                    ) : latest.status === "running" ? (
                      <RefreshCw className="size-4 text-blue-500 animate-spin" />
                    ) : (
                      <XCircle className="size-4 text-red-500" />
                    )
                  ) : (
                    <Clock className="size-4 text-muted-foreground/40" />
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground mb-2">{config.description}</p>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Timer className="size-3" />
                      <span>{config.schedule}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {duration && (
                        <span className="text-muted-foreground">{duration}</span>
                      )}
                      <span className={latest?.status === "error" ? "text-red-500 font-medium" : "text-muted-foreground"}>
                        {lastRun}
                      </span>
                    </div>
                  </div>
                  {latest?.status === "error" && latest.error && (
                    <p className="text-xs text-red-500 mt-2 truncate" title={latest.error}>
                      {latest.error}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ─── Recent Runs ─────────────────────────────────────── */}
      {cronRuns.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">Recent Runs</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {cronRuns.slice(0, 20).map((run) => {
                  const config = JOB_CONFIG[run.jobName];
                  const Icon = config?.icon || Clock;
                  return (
                    <div key={run.id} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Icon className="size-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{config?.label || run.jobName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(run.startedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {run.durationMs && (
                          <span className="text-xs text-muted-foreground">{run.durationMs}ms</span>
                        )}
                        <Badge
                          variant={run.status === "success" ? "default" : run.status === "running" ? "secondary" : "destructive"}
                          className="text-xs"
                        >
                          {run.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
