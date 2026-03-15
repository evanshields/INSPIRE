"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
} from "lucide-react";
import { ApplicationDetail } from "@/components/operations/application-detail";

// ─── Constants ───────────────────────────────────────────────────────────────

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

export default function BorrowersPage() {
  const [activeTab, setActiveTab] = useState<"applications" | "quick_apps" | "full_apps">("applications");
  const [selectedApp, setSelectedApp] = useState<any>(null);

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
    if (activeTab === "applications") fetchApplications();
    else if (activeTab === "quick_apps") fetchQuickApps();
    else if (activeTab === "full_apps") fetchFullApps();
  }, [activeTab, fetchApplications, fetchQuickApps, fetchFullApps]);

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
        />
      )}

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Borrowers</h1>
        <p className="text-muted-foreground text-sm">Manage borrower applications across all tiers</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-border pb-2">
        {[
          { key: "applications", label: "Pre-Approvals", icon: FileText },
          { key: "quick_apps", label: "Quick Apps", icon: Zap },
          { key: "full_apps", label: "Full Apps", icon: ClipboardList },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-accent text-accent-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── Pre-Approvals Tab ──────────────────────────────────────────── */}
      {activeTab === "applications" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Total</p><p className="text-3xl font-bold">{applications.length}</p></div><FileText className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Submitted</p><p className="text-3xl font-bold">{submitted}</p></div><CheckCircle className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Approved</p><p className="text-3xl font-bold">{approved}</p></div><TrendingUp className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Needs Review</p><p className="text-3xl font-bold">{needsReview}</p></div><Clock className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
          </div>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
                <h2 className="text-lg font-semibold">Pre-Approval Applications</h2>
                <div className="flex gap-2 flex-wrap">
                  <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
                    <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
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
                    <Input placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 w-64" />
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
                <div className="overflow-x-auto">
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
                            <Button variant="ghost" size="sm" onClick={() => setSelectedApp(app)}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ─── Quick Apps Tab ─────────────────────────────────────────────── */}
      {activeTab === "quick_apps" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Total Quick Apps</p><p className="text-3xl font-bold">{quickApps.length}</p></div><Zap className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Today</p><p className="text-3xl font-bold">{quickApps.filter((a) => new Date(a.createdAt).toDateString() === new Date().toDateString()).length}</p></div><Clock className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Linked to Pre-Qual</p><p className="text-3xl font-bold">{quickApps.filter((a) => a.linkedPrequalId).length}</p></div><ExternalLink className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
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
                <div className="overflow-x-auto">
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
                            <Button variant="ghost" size="sm" onClick={() => setSelectedApp({ ...app, _type: "quick" })}>
                              <Eye className="w-4 h-4 mr-1" /> View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ─── Full Apps Tab ──────────────────────────────────────────────── */}
      {activeTab === "full_apps" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Total Full Apps</p><p className="text-3xl font-bold">{fullApps.length}</p></div><ClipboardList className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Submitted</p><p className="text-3xl font-bold">{fullApps.filter((a) => a.status === "submitted").length}</p></div><CheckCircle className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
            <Card><CardContent className="p-6"><div className="flex items-center justify-between"><div><p className="text-sm text-muted-foreground">Today</p><p className="text-3xl font-bold">{fullApps.filter((a) => new Date(a.createdAt).toDateString() === new Date().toDateString()).length}</p></div><TrendingUp className="h-8 w-8 text-muted-foreground/50" /></div></CardContent></Card>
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
                <div className="overflow-x-auto">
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
                              <Button variant="ghost" size="sm" onClick={() => setSelectedApp({ ...app, _type: "full" })}>
                                <Eye className="w-4 h-4 mr-1" /> View
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
