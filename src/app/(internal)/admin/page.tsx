"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  AlertCircle,
  FileText,
  TrendingUp,
  Search,
  Eye,
  RefreshCw,
  Lock,
  LogOut,
  Zap,
  ExternalLink,
  ClipboardList,
  X,
  ArrowLeft,
} from "lucide-react";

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

interface SessionData {
  authenticated: boolean;
  user?: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: string;
  };
}

// ─── Admin Login ─────────────────────────────────────────────────────────────

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        onLogin();
      } else {
        setError(data.message || "Invalid credentials");
      }
    } catch {
      setError("Failed to authenticate");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="bg-black py-6 flex flex-col items-center">
        <Image src="/assets/usdv-logo-white.png" alt="USDV Capital" width={160} height={48} className="h-10 md:h-12 w-auto" />
        <p className="text-white/80 text-[10px] tracking-[3px] uppercase mt-3">
          Institutional Quality. Individual Access.
        </p>
        <div className="h-1 bg-[#0171E2] mt-6 w-full max-w-md" />
      </div>
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center pb-4">
            <div className="mx-auto w-14 h-14 bg-[#0171E2]/10 rounded-full flex items-center justify-center mb-4">
              <Lock className="w-7 h-7 text-[#0171E2]" />
            </div>
            <CardTitle className="text-2xl font-heading">Admin Portal</CardTitle>
            <p className="text-muted-foreground mt-2 text-sm">Sign in with your admin credentials</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@usdvcapital.com" disabled={isLoading} autoComplete="email" className="h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" disabled={isLoading} autoComplete="current-password" className="h-11" />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold" disabled={isLoading || !email || !password}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="bg-black py-4 text-center">
        <p className="text-gray-600 text-xs">Admin Portal — USDV Capital</p>
      </div>
    </div>
  );
}

// ─── Application Detail Panel ────────────────────────────────────────────────

function ApplicationDetail({ app, onClose, onStatusChange }: {
  app: any;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [adminNotes, setAdminNotes] = useState(app.adminNotes || "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      await fetch(`/api/admin/preapproval/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ adminNotes }),
      });
    } catch {}
    setIsSaving(false);
  };

  const renderField = (label: string, value: any) => {
    if (!value) return null;
    return (
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm">{typeof value === "object" ? JSON.stringify(value) : String(value)}</p>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Application: {app.id}</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-4 space-y-6">
          {/* Status management */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={app.status} onValueChange={(v) => v && onStatusChange(app.id, v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="denied">Denied</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
                <SelectItem value="withdrawn">Withdrawn</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Applicant info */}
          <div>
            <h3 className="font-medium mb-2">Applicant</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {renderField("Name", `${app.firstName || ""} ${app.lastName || ""}`.trim())}
              {renderField("Email", app.email)}
              {renderField("Phone", app.phone)}
              {renderField("Decision", app.decision && decisionLabels[app.decision])}
              {renderField("Score", app.score)}
            </div>
          </div>

          {/* Loan details */}
          {app.loanDetails && (
            <div>
              <h3 className="font-medium mb-2">Loan Details</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {Object.entries(app.loanDetails).map(([k, v]) => renderField(k.replace(/([A-Z])/g, " $1"), v))}
              </div>
            </div>
          )}

          {/* Property info */}
          {app.propertyInfo && (
            <div>
              <h3 className="font-medium mb-2">Property</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {Object.entries(app.propertyInfo).map(([k, v]) => renderField(k.replace(/([A-Z])/g, " $1"), v))}
              </div>
            </div>
          )}

          {/* Admin notes */}
          <div className="space-y-2">
            <Label>Admin Notes</Label>
            <Textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} className="resize-none min-h-[100px]" placeholder="Internal notes..." />
            <Button size="sm" onClick={handleSaveNotes} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Notes"}
            </Button>
          </div>

          {/* Timestamps */}
          <div className="text-xs text-muted-foreground space-y-1 border-t pt-4">
            <p>Created: {new Date(app.createdAt).toLocaleString()}</p>
            <p>Updated: {new Date(app.updatedAt).toLocaleString()}</p>
            {app.submittedAt && <p>Submitted: {new Date(app.submittedAt).toLocaleString()}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Admin Dashboard ────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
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

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { credentials: "include" });
      const data: SessionData = await res.json();
      setSessionData(data);
      setIsAuthenticated(data.authenticated);
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/applications", { credentials: "include" });
      if (res.status === 401) { setIsAuthenticated(false); return; }
      const data = await res.json();
      setApplications(data.applications || []);
    } catch {}
    setIsLoading(false);
  }, []);

  const fetchQuickApps = useCallback(async () => {
    setQuickAppsLoading(true);
    try {
      const res = await fetch("/api/admin/quick-applications", { credentials: "include" });
      if (res.status === 401) { setIsAuthenticated(false); return; }
      const data = await res.json();
      setQuickApps(data.applications || []);
    } catch {}
    setQuickAppsLoading(false);
  }, []);

  const fetchFullApps = useCallback(async () => {
    setFullAppsLoading(true);
    try {
      const res = await fetch("/api/admin/full-applications", { credentials: "include" });
      if (res.status === 401) { setIsAuthenticated(false); return; }
      const data = await res.json();
      setFullApps(data.applications || []);
    } catch {}
    setFullAppsLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeTab === "applications") fetchApplications();
    else if (activeTab === "quick_apps") fetchQuickApps();
    else if (activeTab === "full_apps") fetchFullApps();
  }, [isAuthenticated, activeTab, fetchApplications, fetchQuickApps, fetchFullApps]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    checkSession();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" }).catch(() => {});
    setIsAuthenticated(false);
    setSessionData(null);
  };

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

  // ─── Loading / Auth Gate ───────────────────────────────────────────────────

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-[#0171E2]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLogin onLogin={handleLogin} />;
  }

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

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-100">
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

      {/* Header */}
      <header className="bg-black sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-4">
              <Image src="/assets/usdv-logo-white.png" alt="USDV Capital" width={120} height={32} className="h-8 md:h-10 w-auto" />
              <span className="text-white/50 text-xs hidden sm:block">Admin Portal</span>
            </div>
            <div className="flex items-center gap-3">
              {sessionData?.user && (
                <span className="text-sm text-white/70 hidden sm:inline">{sessionData.user.email}</span>
              )}
              <Button variant="outline" size="sm" onClick={handleLogout} className="border-gray-700 text-white hover:bg-gray-800">
                <LogOut className="w-4 h-4 mr-2" /> Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 border-b border-gray-200 pb-2">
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
                  ? "bg-white text-[#0171E2] border-b-2 border-[#0171E2]"
                  : "text-gray-600 hover:text-gray-800"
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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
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
                              ) : <span className="text-gray-400">-</span>}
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
    </div>
  );
}
