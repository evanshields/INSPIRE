"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Eye,
  FileCheck,
  Cog,
  X,
  Check,
  Pencil,
  Power,
  PowerOff,
  KeyRound,
  Copy,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
import { ThemeSelector } from "@/components/theme-selector";

// ─── Role definitions ────────────────────────────────────────────────────────

const ROLES = [
  {
    id: "superadmin",
    label: "Super Admin",
    icon: ShieldAlert,
    color: "text-red-500",
    badge: "destructive" as const,
    description: "Full system access. Manage users, settings, and all operations.",
    permissions: ["Manage users & roles", "All borrower operations", "System settings", "API access", "Agent management"],
  },
  {
    id: "admin",
    label: "Admin",
    icon: ShieldCheck,
    color: "text-orange-500",
    badge: "default" as const,
    description: "Manage borrowers and operations. Cannot manage users.",
    permissions: ["All borrower operations", "Pipeline management", "Partner management", "Agent monitoring"],
  },
  {
    id: "underwriter",
    label: "Underwriter",
    icon: FileCheck,
    color: "text-blue-500",
    badge: "secondary" as const,
    description: "Review and approve loan applications.",
    permissions: ["View applications", "Score & approve loans", "Add admin notes", "View pipeline"],
  },
  {
    id: "processor",
    label: "Processor",
    icon: Cog,
    color: "text-purple-500",
    badge: "secondary" as const,
    description: "Process loan applications and manage documents.",
    permissions: ["View applications", "Update statuses", "Manage documents", "View pipeline"],
  },
  {
    id: "viewer",
    label: "Viewer",
    icon: Eye,
    color: "text-gray-500",
    badge: "outline" as const,
    description: "Read-only access to the operations dashboard.",
    permissions: ["View dashboard", "View applications (read-only)", "View pipeline"],
  },
];

function getRoleMeta(roleId: string) {
  return ROLES.find((r) => r.id === roleId) || ROLES[4];
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface AdminUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  isActive: string;
  lastLoginAt: string | null;
  createdAt: string;
}

// ─── Create User Dialog ──────────────────────────────────────────────────────

function CreateUserDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    role: "admin",
    password: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [generatedPassword, setGeneratedPassword] = useState("");

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
    let pw = "";
    for (let i = 0; i < 16; i++) pw += chars[Math.floor(Math.random() * chars.length)];
    setGeneratedPassword(pw);
    setForm((f) => ({ ...f, password: pw }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        onCreated();
        onClose();
      } else {
        setError(data.message || "Failed to create user");
      }
    } catch {
      setError("Failed to create user");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-background border border-border rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <UserPlus className="size-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">New Team Member</h2>
              <p className="text-xs text-muted-foreground">Create a new operations account</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>First Name</Label>
              <Input
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                placeholder="Evan"
              />
            </div>
            <div className="space-y-2">
              <Label>Last Name</Label>
              <Input
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                placeholder="Smith"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Email *</Label>
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="evan@usdvcapital.com"
            />
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => v && setForm((f) => ({ ...f, role: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    <span className="flex items-center gap-2">
                      <r.icon className={`size-3.5 ${r.color}`} />
                      {r.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {getRoleMeta(form.role).description}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Password *</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs h-6"
                onClick={generatePassword}
              >
                <KeyRound className="size-3 mr-1" />
                Generate
              </Button>
            </div>
            <Input
              type="text"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Min 8 characters"
            />
            {generatedPassword && (
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <code className="text-xs flex-1 font-mono">{generatedPassword}</code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  onClick={() => navigator.clipboard.writeText(generatedPassword)}
                >
                  <Copy className="size-3" />
                </Button>
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.email || !form.password} className="flex-1">
              {saving ? "Creating..." : "Create User"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Edit User Dialog ────────────────────────────────────────────────────────

function EditUserDialog({
  user,
  onClose,
  onSaved,
}: {
  user: AdminUser;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    role: user.role,
    password: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const body: any = {
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
      };
      if (form.password) body.password = form.password;

      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        setSuccess("Updated successfully");
        onSaved();
        setTimeout(onClose, 800);
      } else {
        setError(data.message || "Failed to update");
      }
    } catch {
      setError("Failed to update");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-background border border-border rounded-xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <Pencil className="size-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Edit User</h2>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>First Name</Label>
              <Input
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Last Name</Label>
              <Input
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => v && setForm((f) => ({ ...f, role: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    <span className="flex items-center gap-2">
                      <r.icon className={`size-3.5 ${r.color}`} />
                      {r.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Reset Password</Label>
            <Input
              type="text"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Leave blank to keep current"
            />
            <p className="text-xs text-muted-foreground">Only fill this if you want to reset their password</p>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}
          {success && <p className="text-sm text-green-500 flex items-center gap-1"><Check className="size-3" /> {success}</p>}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Settings Page ──────────────────────────────────────────────────────

export default function SettingsPage() {
  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState("");

  // User management state
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [activeTab, setActiveTab] = useState<"users" | "roles" | "account">("users");

  const [usersError, setUsersError] = useState("");

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError("");
    try {
      const res = await fetch("/api/admin/users", { credentials: "include" });
      const data = await res.json();
      if (res.status === 401) {
        setUsersError("Only Super Admins can manage team members. Log in with a superadmin account.");
        setUsers([]);
      } else {
        setUsers(data.users || []);
      }
    } catch {
      setUsersError("Failed to load users.");
    }
    setUsersLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleActive = async (user: AdminUser) => {
    const action = user.isActive === "true" ? "deactivate" : "reactivate";
    if (!confirm(`Are you sure you want to ${action} ${user.email}?`)) return;

    try {
      await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive: user.isActive !== "true" }),
      });
      fetchUsers();
    } catch {}
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwMessage("Passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPwMessage("Password must be at least 8 characters");
      return;
    }
    setPwSaving(true);
    setPwMessage("");
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setPwMessage("Password changed successfully");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPwMessage(data.message || "Failed to change password");
      }
    } catch {
      setPwMessage("Failed to change password");
    }
    setPwSaving(false);
  };

  const activeUsers = users.filter((u) => u.isActive === "true");
  const inactiveUsers = users.filter((u) => u.isActive !== "true");

  return (
    <div className="space-y-6">
      {showCreateDialog && (
        <CreateUserDialog
          onClose={() => setShowCreateDialog(false)}
          onCreated={fetchUsers}
        />
      )}
      {editingUser && (
        <EditUserDialog
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={fetchUsers}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground text-sm">Manage your team, roles, and account</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="overflow-x-auto scrollbar-hide -mx-4 px-4">
        <div className="flex gap-1 border-b border-border min-w-max">
          {[
            { key: "users", label: "Team", labelFull: "Team Members", icon: Users },
            { key: "roles", label: "Roles", labelFull: "Roles & Permissions", icon: Shield },
            { key: "account", label: "Account", labelFull: "My Account", icon: KeyRound },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px shrink-0 ${
                activeTab === tab.key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="size-4" />
              <span className="sm:hidden">{tab.label}</span>
              <span className="hidden sm:inline">{tab.labelFull}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─── Team Members Tab ──────────────────────────────────────────── */}
      {activeTab === "users" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-500/10 text-green-600 rounded-full text-xs font-medium">
                <span className="size-1.5 rounded-full bg-green-500" />
                {activeUsers.length} Active
              </span>
              {inactiveUsers.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted text-muted-foreground rounded-full text-xs font-medium">
                  {inactiveUsers.length} Inactive
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchUsers} disabled={usersLoading}>
                <RefreshCw className={`size-4 sm:mr-2 ${usersLoading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Button size="sm" onClick={() => setShowCreateDialog(true)}>
                <UserPlus className="size-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Add Team Member</span>
                <span className="sm:hidden">Add</span>
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              {usersLoading ? (
                <div className="text-center py-12 text-muted-foreground">Loading users...</div>
              ) : users.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  {usersError || "No users found"}
                </div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="md:hidden divide-y divide-border">
                    {users.map((u) => {
                      const role = getRoleMeta(u.role);
                      const RoleIcon = role.icon;
                      return (
                        <div key={u.id} className={`p-4 space-y-3 ${u.isActive !== "true" ? "opacity-50" : ""}`}>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary shrink-0">
                                {(u.firstName?.[0] || u.email[0]).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">
                                  {[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Button variant="ghost" size="icon" className="size-9" onClick={() => setEditingUser(u)} title="Edit user">
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="size-9" onClick={() => handleToggleActive(u)} title={u.isActive === "true" ? "Deactivate" : "Reactivate"}>
                                {u.isActive === "true" ? <PowerOff className="size-3.5 text-red-500" /> : <Power className="size-3.5 text-green-500" />}
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant={role.badge} className="gap-1">
                              <RoleIcon className={`size-3 ${role.color}`} />
                              {role.label}
                            </Badge>
                            {u.isActive === "true" ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-600">
                                <span className="size-1.5 rounded-full bg-green-500" /> Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-gray-400" /> Inactive
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground ml-auto">
                              {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Never logged in"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Last Login</TableHead>
                          <TableHead>Joined</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map((u) => {
                          const role = getRoleMeta(u.role);
                          const RoleIcon = role.icon;
                          return (
                            <TableRow key={u.id} className={u.isActive !== "true" ? "opacity-50" : ""}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                                    {(u.firstName?.[0] || u.email[0]).toUpperCase()}
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">
                                      {[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{u.email}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={role.badge} className="gap-1">
                                  <RoleIcon className={`size-3 ${role.color}`} />
                                  {role.label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {u.isActive === "true" ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-600">
                                    <span className="size-1.5 rounded-full bg-green-500" />
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                    <span className="size-1.5 rounded-full bg-gray-400" />
                                    Inactive
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {u.lastLoginAt
                                  ? new Date(u.lastLoginAt).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      hour: "numeric",
                                      minute: "2-digit",
                                    })
                                  : "Never"}
                              </TableCell>
                              <TableCell className="text-sm text-muted-foreground">
                                {new Date(u.createdAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditingUser(u)} title="Edit user">
                                    <Pencil className="size-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="size-8" onClick={() => handleToggleActive(u)} title={u.isActive === "true" ? "Deactivate" : "Reactivate"}>
                                    {u.isActive === "true" ? (
                                      <PowerOff className="size-3.5 text-red-500" />
                                    ) : (
                                      <Power className="size-3.5 text-green-500" />
                                    )}
                                  </Button>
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
        </div>
      )}

      {/* ─── Roles & Permissions Tab ───────────────────────────────────── */}
      {activeTab === "roles" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ROLES.map((role) => {
            const RoleIcon = role.icon;
            const count = users.filter((u) => u.role === role.id && u.isActive === "true").length;
            return (
              <Card key={role.id} className="relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-1 h-full ${
                  role.id === "superadmin" ? "bg-red-500" :
                  role.id === "admin" ? "bg-orange-500" :
                  role.id === "underwriter" ? "bg-blue-500" :
                  role.id === "processor" ? "bg-purple-500" :
                  "bg-gray-400"
                }`} />
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg bg-muted flex items-center justify-center`}>
                        <RoleIcon className={`size-5 ${role.color}`} />
                      </div>
                      <div>
                        <CardTitle className="text-base">{role.label}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {count} {count === 1 ? "member" : "members"}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground mb-3">{role.description}</p>
                  <div className="space-y-1.5">
                    {role.permissions.map((perm) => (
                      <div key={perm} className="flex items-center gap-2 text-sm">
                        <Check className="size-3.5 text-green-500 shrink-0" />
                        <span>{perm}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─── My Account Tab ────────────────────────────────────────────── */}
      {activeTab === "account" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="size-5" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
                {pwMessage && (
                  <p className={`text-sm ${pwMessage.includes("success") ? "text-green-600" : "text-red-600"}`}>
                    {pwMessage}
                  </p>
                )}
                <Button type="submit" disabled={pwSaving || !currentPassword || !newPassword || !confirmPassword}>
                  {pwSaving ? "Saving..." : "Update Password"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Choose a theme for the operations dashboard.
              </p>
              <ThemeSelector />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
