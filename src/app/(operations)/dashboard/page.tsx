"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Zap,
  ClipboardList,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface DashboardStats {
  preapprovals: number;
  quickApps: number;
  fullApps: number;
  submitted: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [preRes, qaRes, faRes] = await Promise.all([
        fetch("/api/admin/applications", { credentials: "include" }),
        fetch("/api/admin/quick-applications", { credentials: "include" }),
        fetch("/api/admin/full-applications", { credentials: "include" }),
      ]);
      const [preData, qaData, faData] = await Promise.all([
        preRes.json(),
        qaRes.json(),
        faRes.json(),
      ]);
      const preapps = preData.applications || [];
      setStats({
        preapprovals: preapps.length,
        quickApps: (qaData.applications || []).length,
        fullApps: (faData.applications || []).length,
        submitted: preapps.filter((a: any) => a.status === "submitted").length,
      });
    } catch {
      setStats(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-primary">Inspire</span>{" "}
            <span className="text-foreground">Agentic Operations</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Real-time operations across the USDV Capital lending platform
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchStats} disabled={loading}>
          <RefreshCw className={`size-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pre-Approvals
            </CardTitle>
            <FileText className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {loading ? "..." : stats?.preapprovals ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Quick Apps
            </CardTitle>
            <Zap className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {loading ? "..." : stats?.quickApps ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Full Applications
            </CardTitle>
            <ClipboardList className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {loading ? "..." : stats?.fullApps ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Review
            </CardTitle>
            <TrendingUp className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {loading ? "..." : stats?.submitted ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            Activity feed coming soon. Use the Borrowers page to manage applications.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
