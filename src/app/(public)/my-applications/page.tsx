"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  FileText,
  Mail,
  ArrowRight,
  LogOut,
  CheckCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function MyApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0171E2]" />
        </div>
      }
    >
      <MyApplications />
    </Suspense>
  );
}

interface Application {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  status: string;
  decision?: string | null;
  loanType?: string | null;
  type?: string | null;
  createdAt: string;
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

function MyApplications() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [error, setError] = useState("");

  // Check session on mount
  useEffect(() => {
    const errorMsg = searchParams.get("error");
    if (errorMsg) setError(errorMsg);

    checkSession();
  }, [searchParams]);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/borrower/auth/session", {
        credentials: "include",
      });
      const data = await res.json();
      if (data.authenticated) {
        setSessionEmail(data.email);
        await loadApplications(data.email);
      }
    } catch {}
    setIsLoading(false);
  };

  const loadApplications = async (email: string) => {
    try {
      const res = await fetch(
        `/api/my-applications?email=${encodeURIComponent(email)}`,
        { credentials: "include" }
      );
      const data = await res.json();
      setApplications(data.applications || []);
    } catch {
      setApplications([]);
    }
  };

  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsSending(true);
    setError("");
    try {
      const res = await fetch("/api/borrower/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setLinkSent(true);
      } else {
        setError(data.message || "Failed to send link");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/borrower/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    setSessionEmail(null);
    setApplications([]);
    setLinkSent(false);
    setEmail("");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0171E2]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="bg-black">
        <div className="container max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-6">
              <Image
                src="/assets/usdv-logo-white.png"
                alt="USDV Capital"
                width={160}
                height={40}
                className="h-8 md:h-10 w-auto"
              />
            </Link>
            <div className="flex items-center gap-4">
              <span className="hidden md:block text-white/80 text-xs tracking-widest font-medium uppercase">
                Institutional Quality. Individual Access.
              </span>
              {sessionEmail && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="text-white/70 hover:text-white hover:bg-white/10"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Sign Out
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-4 py-8">
        {/* ─── Authenticated: Show Applications ─────────────── */}
        {sessionEmail ? (
          <>
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h2 className="font-heading font-normal text-3xl mb-2">
                  My Applications
                </h2>
                <p className="text-gray-600">
                  Signed in as{" "}
                  <span className="font-medium text-gray-900">
                    {sessionEmail}
                  </span>
                </p>
              </div>
              <Link
                href="/apply"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "bg-[#0171E2] hover:bg-[#0160c0]"
                )}
              >
                New Application
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </div>

            {applications.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">
                    No Applications Yet
                  </h3>
                  <p className="text-gray-500 mb-6">
                    Start your first application to get pre-qualified for
                    financing.
                  </p>
                  <Link
                    href="/apply"
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "bg-[#0171E2] hover:bg-[#0160c0] inline-flex"
                    )}
                  >
                    Start Application
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Your Applications ({applications.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Application ID</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Loan Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Decision</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {applications.map((app) => (
                          <TableRow key={app.id}>
                            <TableCell className="font-mono text-sm">
                              {app.id}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="font-normal"
                              >
                                {app.type || "Pre-Qualification"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {LOAN_TYPE_LABELS[app.loanType || ""] ||
                                app.loanType ||
                                "—"}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  statusColors[app.status] ||
                                  "bg-gray-100 text-gray-800"
                                }
                              >
                                {app.status.replace(/_/g, " ")}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {app.decision ? (
                                <Badge
                                  className={
                                    decisionColors[app.decision] ||
                                    "bg-gray-100 text-gray-800"
                                  }
                                >
                                  {decisionLabels[app.decision] ||
                                    app.decision.replace(/_/g, " ")}
                                </Badge>
                              ) : (
                                <span className="text-gray-400">Pending</span>
                              )}
                            </TableCell>
                            <TableCell className="text-sm text-gray-500">
                              {new Date(app.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              {app.type === "Quick Application" && (
                                <Link
                                  href={`/application?prefill=${app.id}`}
                                  className="text-[#0171E2] hover:underline text-sm"
                                >
                                  Continue to Full Application
                                </Link>
                              )}
                              {app.type === "Pre-Qualification" && app.decision === "preliminarily_approved" && (
                                <Link
                                  href={`/application?ref=${app.id}`}
                                  className="text-[#0171E2] hover:underline text-sm"
                                >
                                  Continue to Full App
                                </Link>
                              )}
                              {app.type === "Full Application" && app.status === "draft" && (
                                <Link
                                  href={`/application?ref=${app.id}`}
                                  className="text-[#0171E2] hover:underline text-sm"
                                >
                                  Continue Application
                                </Link>
                              )}
                              {app.type === "Full Application" && app.status !== "draft" && (
                                <Link
                                  href={`/application?ref=${app.id}`}
                                  className="text-[#0171E2] hover:underline text-sm"
                                >
                                  View / Upload Docs
                                </Link>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : linkSent ? (
          /* ─── Link Sent Confirmation ─────────────────────── */
          <div className="max-w-md mx-auto mt-16">
            <Card>
              <CardContent className="pt-8 text-center">
                <div className="mx-auto w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-xl font-semibold mb-3">Check Your Email</h2>
                <p className="text-gray-600 mb-2">
                  We sent a sign-in link to{" "}
                  <span className="font-medium text-gray-900">{email}</span>
                </p>
                <p className="text-gray-500 text-sm mb-6">
                  The link expires in 15 minutes. Check your spam folder if you
                  don&apos;t see it.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setLinkSent(false);
                    setEmail("");
                  }}
                >
                  Use a different email
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          /* ─── Login Form ─────────────────────────────────── */
          <div className="max-w-md mx-auto mt-16">
            <Card>
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-14 h-14 bg-[#0171E2]/10 rounded-full flex items-center justify-center mb-4">
                  <Mail className="w-7 h-7 text-[#0171E2]" />
                </div>
                <CardTitle className="text-2xl font-heading">
                  My Applications
                </CardTitle>
                <p className="text-muted-foreground mt-2 text-sm">
                  Enter your email to receive a secure sign-in link
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSendLink} className="space-y-4">
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isSending}
                    autoComplete="email"
                    className="h-11"
                  />
                  {error && (
                    <div className="flex items-start gap-2 text-sm text-red-600">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}
                  <Button
                    type="submit"
                    className="w-full h-11 bg-[#0171E2] hover:bg-[#0161c2] text-white font-semibold"
                    disabled={isSending || !email.trim()}
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      "Send Sign-In Link"
                    )}
                  </Button>
                </form>
                <p className="text-xs text-gray-400 text-center mt-4">
                  No password needed. We&apos;ll email you a secure link.
                </p>
              </CardContent>
            </Card>
            <div className="text-center mt-6">
              <p className="text-gray-500 text-sm">
                Don&apos;t have an application yet?{" "}
                <Link
                  href="/apply"
                  className="text-[#0171E2] hover:underline font-medium"
                >
                  Apply Now
                </Link>
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
