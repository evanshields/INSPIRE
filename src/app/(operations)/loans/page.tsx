"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  CheckCircle,
  Clock,
  FileText,
  TrendingUp,
  Search,
  Eye,
  RefreshCw,
  Zap,
  ExternalLink,
  ClipboardList,
  Loader2,
  Maximize2,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { ApplicationDetail } from "@/components/operations/application-detail";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

// ─── Constants ───────────────────────────────────────────────────────────────

const CHART_COLORS = [
  "#0171E2", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6",
  "#EC4899", "#06B6D4", "#F97316",
];

function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800",
  submitted: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  denied: "bg-red-100 text-red-800",
  needs_review: "bg-amber-100 text-amber-800",
  contacted: "bg-purple-100 text-purple-800",
  in_progress: "bg-cyan-100 text-cyan-800",
  closed: "bg-gray-200 text-gray-600",
  lost: "bg-orange-100 text-orange-800",
  withdrawn: "bg-rose-100 text-rose-800",
  other: "bg-slate-100 text-slate-800",
};

const decisionColors: Record<string, string> = {
  preliminarily_approved: "bg-green-100 text-green-800",
  needs_review: "bg-amber-100 text-amber-800",
  outside_programs: "bg-blue-100 text-blue-800",
};

const decisionLabels: Record<string, string> = {
  preliminarily_approved: "Pre-Approved",
  needs_review: "Needs Review",
  outside_programs: "Outside Programs",
};

const LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
  not_sure: "Not Sure",
};

const TIMELINE_LABELS: Record<string, string> = {
  asap: "ASAP",
  "30_days": "Within 30 days",
  "60_days": "Within 60 days",
  "90_plus": "90+ days",
  exploring: "Just Exploring",
};

export default function LoansPage() {
  const [activeTab, setActiveTab] = useState<"analytics" | "applications" | "pre_approved" | "quick_apps" | "full_apps">("analytics");
  const [selectedApp, setSelectedApp] = useState<any>(null);

  // Analytics state
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Pre-approval state
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Quick apps state
  const [quickApps, setQuickApps] = useState<any[]>([]);
  const [quickAppsLoading, setQuickAppsLoading] = useState(false);
  const [quickAppsSearch, setQuickAppsSearch] = useState("");

  // Full apps state
  const [fullApps, setFullApps] = useState<any[]>([]);
  const [fullAppsLoading, setFullAppsLoading] = useState(false);
  const [fullAppsSearch, setFullAppsSearch] = useState("");

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch("/api/admin/analytics", { credentials: "include" });
      const json = await res.json();
      setAnalyticsData(json);
    } catch {}
    setAnalyticsLoading(false);
  }, []);

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/applications", { credentials: "include" });
      const data = await res.json();
      setApplications(data.applications || []);
    } catch {}
    setIsLoading(false);
  }, []);

  const fetchQuickApps = useCallback(async () => {
    setQuickAppsLoading(true);
    try {
      const res = await fetch("/api/admin/quick-applications", { credentials: "include" });
      const data = await res.json();
      setQuickApps(data.applications || []);
    } catch {}
    setQuickAppsLoading(false);
  }, []);

  const fetchFullApps = useCallback(async () => {
    setFullAppsLoading(true);
    try {
      const res = await fetch("/api/admin/full-applications", { credentials: "include" });
      const data = await res.json();
      setFullApps(data.applications || []);
    } catch {}
    setFullAppsLoading(false);
  }, []);

  useEffect(() => {
    if (activeTab === "analytics") fetchAnalytics();
    else if (activeTab === "applications") fetchApplications();
    else if (activeTab === "pre_approved") fetchApplications();
    else if (activeTab === "quick_apps") fetchQuickApps();
    else if (activeTab === "full_apps") fetchFullApps();
  }, [activeTab, fetchAnalytics, fetchApplications, fetchQuickApps, fetchFullApps]);

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await fetch(`/api/admin/preapproval/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      fetchApplications();
    } catch {}
  };

  // ─── Filters ──────────────────────────────────────────────────────────────

  const filteredApps = applications.filter((app) => {
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery ||
      app.firstName?.toLowerCase().includes(q) ||
      app.lastName?.toLowerCase().includes(q) ||
      app.email?.toLowerCase().includes(q) ||
      app.id?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const filteredQuickApps = quickApps.filter((app) => {
    if (!quickAppsSearch) return true;
    const q = quickAppsSearch.toLowerCase();
    return app.fullName?.toLowerCase().includes(q) || app.email?.toLowerCase().includes(q) || app.id?.toLowerCase().includes(q);
  });

  const filteredFullApps = fullApps.filter((app) => {
    if (!fullAppsSearch) return true;
    const q = fullAppsSearch.toLowerCase();
    return app.id?.toLowerCase().includes(q) ||
      app.primaryGuarantor?.fullName?.toLowerCase().includes(q) ||
      app.primaryGuarantor?.email?.toLowerCase().includes(q) ||
      app.entityInfo?.entityName?.toLowerCase().includes(q);
  });

  // ─── Stats ─────────────────────────────────────────────────────────────────

  const submitted = applications.filter((a) => a.status === "submitted").length;
  const approved = applications.filter((a) => a.decision === "preliminarily_approved").length;
  const needsReview = applications.filter((a) => a.decision === "needs_review").length;

  return (
    <div className="space-y-6">
      {/* Detail Panel */}
      {selectedApp && (
        <ApplicationDetail
          app={selectedApp}
          onClose={() => setSelectedApp(null)}
          onStatusChange={(id, status) => {
            handleStatusChange(id, status);
            setSelectedApp({ ...selectedApp, status });
          }}
          onAppUpdated={() => {
            if (activeTab === "applications" || activeTab === "pre_approved") fetchApplications();
            else if (activeTab === "quick_apps") fetchQuickApps();
            else if (activeTab === "full_apps") fetchFullApps();
          }}
        />
      )}

      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">Loans</h1>
          <p className="text-muted-foreground text-sm">Pipeline analytics and application management</p>
        </div>
        <Link href="/loans/new" className="shrink-0">
          <Button size="sm" className="sm:size-default">
            <Plus className="w-4 h-4 sm:mr-1" /> <span className="hidden sm:inline">New Application</span>
          </Button>
        </Link>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto -mx-4 px-4 scrollbar-hide">
        <div className="flex gap-1 sm:gap-2 border-b border-border pb-2 min-w-max">
          {[
            { key: "analytics", label: "Analytics", icon: TrendingUp },
            { key: "quick_apps", label: "Quick Apps", icon: Zap },
            { key: "applications", label: "Pre-Quals", icon: FileText },
            { key: "pre_approved", label: "Pre-Approved", icon: CheckCircle },
            { key: "full_apps", label: "Full Apps", icon: ClipboardList },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-t-lg text-sm font-medium transition-colors shrink-0 ${
                activeTab === tab.key
                  ? "bg-accent text-accent-foreground border-b-2 border-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.replace("Pre-Qualifications", "Pre-Quals")}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─── Analytics Tab ────────────────────────────────────────────── */}
      {activeTab === "analytics" && (
        <>
          {analyticsLoading || !analyticsData ? (
            <div className="flex items-center justify-center h-96">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <AnalyticsView data={analyticsData} onRefresh={fetchAnalytics} />
          )}
        </>
      )}

      {/* ─── Pre-Approvals Tab ──────────────────────────────────────────── */}
      {activeTab === "applications" && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Total</p><p className="text-2xl sm:text-3xl font-bold">{applications.length}</p></div><FileText className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Submitted</p><p className="text-2xl sm:text-3xl font-bold">{submitted}</p></div><CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Approved</p><p className="text-2xl sm:text-3xl font-bold">{approved}</p></div><TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Needs Review</p><p className="text-2xl sm:text-3xl font-bold">{needsReview}</p></div><Clock className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                <h2 className="text-lg font-semibold">Pre-Qualification Applications</h2>
                <div className="flex gap-2 flex-wrap">
                  <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
                    <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="submitted">Submitted</SelectItem>
                      <SelectItem value="contacted">Contacted</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="denied">Denied</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 w-full sm:w-64" />
                  </div>
                  <Button variant="outline" size="icon" onClick={fetchApplications}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {isLoading ? (
                <div className="text-center py-12 text-muted-foreground">Loading applications...</div>
              ) : filteredApps.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">No applications found</div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="md:hidden space-y-3">
                    {filteredApps.map((app) => (
                      <div key={app.id} className="border border-border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{`${app.firstName || ""} ${app.lastName || ""}`.trim() || "-"}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{app.email || "-"}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={statusColors[app.status] || ""}>{app.status?.replace(/_/g, " ")}</Badge>
                          {app.decision && <Badge className={decisionColors[app.decision] || ""}>{decisionLabels[app.decision] || app.decision}</Badge>}
                          {app.score && <span className="text-xs font-medium">Score: {app.score}</span>}
                        </div>
                        <div className="flex items-center gap-2 pt-1 border-t border-border">
                          <Button variant="ghost" size="sm" className="flex-1 h-10" onClick={() => setSelectedApp(app)}>
                            <Eye className="w-4 h-4 mr-1" /> View
                          </Button>
                          <Link href={`/loans/${app.id}?type=prequal`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full h-10">
                              <Maximize2 className="w-4 h-4 mr-1" /> Full View
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Decision</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredApps.map((app) => (
                          <TableRow key={app.id}>
                            <TableCell className="font-mono text-xs">{app.id}</TableCell>
                            <TableCell className="font-medium">{`${app.firstName || ""} ${app.lastName || ""}`.trim() || "-"}</TableCell>
                            <TableCell className="text-sm">{app.email || "-"}</TableCell>
                            <TableCell>
                              <Badge className={statusColors[app.status] || ""}>{app.status?.replace(/_/g, " ")}</Badge>
                            </TableCell>
                            <TableCell>
                              {app.decision ? (
                                <Badge className={decisionColors[app.decision] || ""}>{decisionLabels[app.decision] || app.decision}</Badge>
                              ) : <span className="text-muted-foreground">-</span>}
                            </TableCell>
                            <TableCell className="text-sm">{app.score ?? "-"}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" onClick={() => setSelectedApp(app)}>
                                  <Eye className="w-4 h-4 mr-1" /> View
                                </Button>
                                <Link href={`/loans/${app.id}?type=prequal`}>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <Maximize2 className="w-4 h-4" />
                                  </Button>
                                </Link>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ─── Quick Apps Tab ─────────────────────────────────────────────── */}
      {activeTab === "quick_apps" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Total Quick Apps</p><p className="text-2xl sm:text-3xl font-bold">{quickApps.length}</p></div><Zap className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Today</p><p className="text-2xl sm:text-3xl font-bold">{quickApps.filter((a) => new Date(a.createdAt).toDateString() === new Date().toDateString()).length}</p></div><Clock className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Linked to Pre-Qual</p><p className="text-2xl sm:text-3xl font-bold">{quickApps.filter((a) => a.linkedPrequalId).length}</p></div><ExternalLink className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <h2 className="text-lg font-semibold">Quick Applications</h2>
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search..." value={quickAppsSearch} onChange={(e) => setQuickAppsSearch(e.target.value)} className="pl-9" />
                </div>
              </div>
              {quickAppsLoading ? (
                <div className="text-center py-12 text-muted-foreground">Loading...</div>
              ) : filteredQuickApps.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">No quick applications</div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="md:hidden space-y-3">
                    {filteredQuickApps.map((app) => (
                      <div key={app.id} className="border border-border rounded-lg p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{app.fullName || "-"}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{app.email}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary">{LOAN_TYPE_LABELS[app.loanType] || app.loanType}</Badge>
                          {app.propertyState && <span className="text-xs text-muted-foreground">{app.propertyState}</span>}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div><span className="text-muted-foreground">Value:</span> <span className="font-medium">{app.propertyValue || "—"}</span></div>
                          <div><span className="text-muted-foreground">Financing:</span> <span className="font-medium">{app.financingNeeded || "—"}</span></div>
                        </div>
                        <div className="flex items-center gap-2 pt-1 border-t border-border">
                          <Button variant="ghost" size="sm" className="flex-1 h-10" onClick={() => setSelectedApp({ ...app, _type: "quick" })}>
                            <Eye className="w-4 h-4 mr-1" /> View
                          </Button>
                          <Link href={`/loans/${app.id}?type=quick`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full h-10">
                              <Maximize2 className="w-4 h-4 mr-1" /> Full View
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Loan Type</TableHead>
                          <TableHead>State</TableHead>
                          <TableHead>Value</TableHead>
                          <TableHead>Financing</TableHead>
                          <TableHead>Timeline</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredQuickApps.map((app) => (
                          <TableRow key={app.id}>
                            <TableCell className="font-mono text-xs">{app.id}</TableCell>
                            <TableCell className="font-medium">{app.fullName || "-"}</TableCell>
                            <TableCell className="text-sm">{app.email}</TableCell>
                            <TableCell className="text-sm">{app.phone}</TableCell>
                            <TableCell><Badge variant="secondary">{LOAN_TYPE_LABELS[app.loanType] || app.loanType}</Badge></TableCell>
                            <TableCell>{app.propertyState}</TableCell>
                            <TableCell className="text-sm">{app.propertyValue}</TableCell>
                            <TableCell className="text-sm">{app.financingNeeded}</TableCell>
                            <TableCell className="text-sm">{TIMELINE_LABELS[app.closingTimeline] || app.closingTimeline}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" onClick={() => setSelectedApp({ ...app, _type: "quick" })}>
                                  <Eye className="w-4 h-4 mr-1" /> View
                                </Button>
                                <Link href={`/loans/${app.id}?type=quick`}>
                                  <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <Maximize2 className="w-4 h-4" />
                                  </Button>
                                </Link>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ─── Pre-Approved Tab ──────────────────────────────────────────── */}
      {activeTab === "pre_approved" && (() => {
        const preApprovedApps = applications.filter((a) => a.decision === "preliminarily_approved");
        return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Pre-Approved</p><p className="text-2xl sm:text-3xl font-bold">{preApprovedApps.length}</p></div><CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-green-500/50 shrink-0" /></div></CardContent></Card>
              <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Avg Score</p><p className="text-2xl sm:text-3xl font-bold">{preApprovedApps.length > 0 ? Math.round(preApprovedApps.reduce((s, a) => s + (a.score || 0), 0) / preApprovedApps.length) : "—"}</p></div><TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
              <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">→ Full App</p><p className="text-2xl sm:text-3xl font-bold">{preApprovedApps.filter((a) => a.linkedFullAppId).length}</p></div><ClipboardList className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            </div>
            <Card>
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold mb-4">Pre-Approved Applications</h2>
                {preApprovedApps.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">No pre-approved applications yet</div>
                ) : (
                  <>
                    {/* Mobile card view */}
                    <div className="md:hidden space-y-3">
                      {preApprovedApps.map((app) => (
                        <div key={app.id} className="border border-border rounded-lg p-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium">{`${app.firstName || ""} ${app.lastName || ""}`.trim() || "-"}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{app.email || "-"}</p>
                            </div>
                            <span className="text-sm font-bold text-green-600">{app.score ?? "-"}</span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {app.linkedFullAppId ? `Full App: ${app.linkedFullAppId}` : "No full app yet"} &middot; {new Date(app.createdAt).toLocaleDateString()}
                          </div>
                          <div className="flex items-center gap-2 pt-1 border-t border-border">
                            <Button variant="ghost" size="sm" className="flex-1 h-10" onClick={() => setSelectedApp(app)}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                            <Link href={`/loans/${app.id}?type=prequal`} className="flex-1">
                              <Button variant="outline" size="sm" className="w-full h-10">
                                <Maximize2 className="w-4 h-4 mr-1" /> Full View
                              </Button>
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                    {/* Desktop table view */}
                    <div className="hidden md:block overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>Full App</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {preApprovedApps.map((app) => (
                            <TableRow key={app.id}>
                              <TableCell className="font-mono text-xs">{app.id}</TableCell>
                              <TableCell className="font-medium">{`${app.firstName || ""} ${app.lastName || ""}`.trim() || "-"}</TableCell>
                              <TableCell className="text-sm">{app.email || "-"}</TableCell>
                              <TableCell className="text-sm font-bold text-green-600">{app.score ?? "-"}</TableCell>
                              <TableCell className="text-xs">{app.linkedFullAppId || "—"}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Button variant="ghost" size="sm" onClick={() => setSelectedApp(app)}>
                                    <Eye className="w-4 h-4 mr-1" /> View
                                  </Button>
                                  <Link href={`/loans/${app.id}?type=prequal`}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <Maximize2 className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </>
        );
      })()}

      {/* ─── Full Apps Tab ──────────────────────────────────────────────── */}
      {activeTab === "full_apps" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Total Full Apps</p><p className="text-2xl sm:text-3xl font-bold">{fullApps.length}</p></div><ClipboardList className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Submitted</p><p className="text-2xl sm:text-3xl font-bold">{fullApps.filter((a) => a.status === "submitted").length}</p></div><CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
            <Card><CardContent className="p-4 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-xs sm:text-sm text-muted-foreground">Today</p><p className="text-2xl sm:text-3xl font-bold">{fullApps.filter((a) => new Date(a.createdAt).toDateString() === new Date().toDateString()).length}</p></div><TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 shrink-0" /></div></CardContent></Card>
          </div>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <h2 className="text-lg font-semibold">Full Applications</h2>
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search..." value={fullAppsSearch} onChange={(e) => setFullAppsSearch(e.target.value)} className="pl-9" />
                </div>
              </div>
              {fullAppsLoading ? (
                <div className="text-center py-12 text-muted-foreground">Loading...</div>
              ) : filteredFullApps.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">No full applications</div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="md:hidden space-y-3">
                    {filteredFullApps.map((app) => {
                      const pg = app.primaryGuarantor || {};
                      const ei = app.entityInfo || {};
                      return (
                        <div key={app.id} className="border border-border rounded-lg p-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium">{pg.fullName || "-"}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{ei.entityName || "-"}</p>
                            </div>
                            <p className="text-xs text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary">{LOAN_TYPE_LABELS[app.loanType] || app.loanType || "-"}</Badge>
                            <Badge className={statusColors[app.status] || ""}>{app.status}</Badge>
                          </div>
                          <div className="flex items-center gap-2 pt-1 border-t border-border">
                            <Button variant="ghost" size="sm" className="flex-1 h-10" onClick={() => setSelectedApp({ ...app, _type: "full" })}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                            <Link href={`/loans/${app.id}?type=full`} className="flex-1">
                              <Button variant="outline" size="sm" className="w-full h-10">
                                <Maximize2 className="w-4 h-4 mr-1" /> Full View
                              </Button>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Guarantor</TableHead>
                          <TableHead>Entity</TableHead>
                          <TableHead>Loan Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Linked</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredFullApps.map((app) => {
                          const pg = app.primaryGuarantor || {};
                          const ei = app.entityInfo || {};
                          return (
                            <TableRow key={app.id}>
                              <TableCell className="font-mono text-xs">{app.id}</TableCell>
                              <TableCell>
                                <div className="font-medium">{pg.fullName || "-"}</div>
                                <div className="text-xs text-muted-foreground">{pg.email || ""}</div>
                              </TableCell>
                              <TableCell className="text-sm">{ei.entityName || "-"}</TableCell>
                              <TableCell><Badge variant="secondary">{LOAN_TYPE_LABELS[app.loanType] || app.loanType || "-"}</Badge></TableCell>
                              <TableCell><Badge className={statusColors[app.status] || ""}>{app.status}</Badge></TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {app.linkedPrequalId && <div>Prequal: {app.linkedPrequalId}</div>}
                                {app.linkedQuickAppId && <div>QA: {app.linkedQuickAppId}</div>}
                                {!app.linkedPrequalId && !app.linkedQuickAppId && "-"}
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">{new Date(app.createdAt).toLocaleDateString()}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1">
                                  <Button variant="ghost" size="sm" onClick={() => setSelectedApp({ ...app, _type: "full" })}>
                                    <Eye className="w-4 h-4 mr-1" /> View
                                  </Button>
                                  <Link href={`/loans/${app.id}?type=full`}>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                      <Maximize2 className="w-4 h-4" />
                                    </Button>
                                  </Link>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ─── Analytics View Component ────────────────────────────────────────────────

function AnalyticsView({ data, onRefresh }: { data: any; onRefresh: () => void }) {
  const { kpis, distributions, trends, pipeline } = data;

  return (
    <div className="space-y-6">
      {/* ─── Pipeline Funnel ─────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Pipeline Funnel</CardTitle>
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-2 px-2 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-4">
            {[
              { label: "Quick Apps", value: pipeline.quickApps, color: "bg-blue-500", pct: null },
              { label: "→ Pre-Qual", value: pipeline.linkedToPrequal, color: "bg-cyan-500", pct: pipeline.quickApps > 0 ? Math.round((pipeline.linkedToPrequal / pipeline.quickApps) * 100) : 0 },
              { label: "Pre-Approved", value: pipeline.preApproved, color: "bg-green-500", pct: pipeline.quickApps > 0 ? Math.round((pipeline.preApproved / pipeline.quickApps) * 100) : 0 },
              { label: "Full Apps", value: pipeline.fullApps, color: "bg-purple-500", pct: pipeline.quickApps > 0 ? Math.round((pipeline.fullApps / pipeline.quickApps) * 100) : 0 },
            ].map((step, i) => (
              <div key={i} className={`${step.color} rounded-lg p-4 text-white text-center min-w-[140px] snap-start shrink-0 sm:min-w-0 sm:shrink`}>
                <p className="text-2xl font-bold">{step.value}</p>
                <p className="text-xs opacity-80 mt-1">{step.label}</p>
                {step.pct !== null && (
                  <p className="text-[10px] opacity-60 mt-1">{step.pct}% of quick apps</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ─── Applications Over Time + Loan Types ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Applications — Last 30 Days</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={trends.dailyApplications}>
                <defs>
                  <linearGradient id="gradQA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0171E2" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0171E2" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPA" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  interval={4}
                />
                <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                  labelFormatter={(v) => new Date(v).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                />
                <Area type="monotone" dataKey="quickApps" name="Quick Apps" stroke="#0171E2" fill="url(#gradQA)" strokeWidth={2} />
                <Area type="monotone" dataKey="preApprovals" name="Pre-Approvals" stroke="#10B981" fill="url(#gradPA)" strokeWidth={2} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Loan Types</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={distributions.loanType}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={45}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {distributions.loanType.map((_: any, i: number) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {distributions.loanType.map((d: any, i: number) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-medium text-foreground">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Volume by Type + State Distribution ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Loan Volume by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={distributions.volumeByType} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  tickFormatter={(v) => formatCurrency(v)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                  width={75}
                />
                <Tooltip
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: any) => [formatCurrency(Number(v)), "Volume"]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {distributions.volumeByType.map((_: any, i: number) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Geographic Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={distributions.state}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                />
                <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="value" name="Applications" fill="#0171E2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ─── Credit Score + Experience + Timeline ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Credit Score Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={distributions.creditScore}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Borrowers" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Borrower Experience</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={distributions.experience}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Borrowers" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Closing Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={distributions.timeline}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  innerRadius={35}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {distributions.timeline.map((_: any, i: number) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-1">
              {distributions.timeline.map((d: any, i: number) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="text-muted-foreground">{d.name}</span>
                  </div>
                  <span className="font-medium text-foreground">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
