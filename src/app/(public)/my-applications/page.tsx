"use client";

import { useEffect, useState } from "react";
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
import { FileText, Search, Home, ArrowRight } from "lucide-react";

interface Application {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  status: string;
  decision?: string | null;
  loanType?: string | null;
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

export default function MyApplications() {
  const [email, setEmail] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleLookup = async () => {
    if (!email.trim()) return;
    setIsLoading(true);
    setHasSearched(true);
    setLookupEmail(email.trim());
    try {
      const res = await fetch(`/api/my-applications?email=${encodeURIComponent(email.trim())}`);
      const data = await res.json();
      setApplications(data.applications || []);
    } catch {
      setApplications([]);
    } finally {
      setIsLoading(false);
    }
  };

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
            <span className="hidden md:block text-white/80 text-xs tracking-widest font-medium uppercase">
              Institutional Quality. Individual Access.
            </span>
          </div>
        </div>
      </header>

      <main className="container max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="font-heading font-normal text-3xl mb-2">My Applications</h2>
          <p className="text-gray-600">
            Look up the status of your applications by email address.
          </p>
        </div>

        {/* Email Lookup */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-3 max-w-lg">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                  className="pl-9"
                />
              </div>
              <Button
                onClick={handleLookup}
                disabled={isLoading || !email.trim()}
                className="bg-[#0171E2] hover:bg-[#0160c0]"
              >
                {isLoading ? "Searching..." : "Look Up"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {hasSearched && !isLoading && applications.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium mb-2">No Applications Found</h3>
              <p className="text-gray-500 mb-6">
                No applications found for <span className="font-medium">{lookupEmail}</span>.
              </p>
              <Link
                href="/prequal"
                className={cn(buttonVariants({ variant: "default" }), "inline-flex")}
              >
                Start Pre-Approval Application
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </CardContent>
          </Card>
        )}

        {applications.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Applications for {lookupEmail} ({applications.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Application ID</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Decision</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-mono text-sm">
                          {app.id}
                        </TableCell>
                        <TableCell>
                          {app.loanType || "Pre-Approval"}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[app.status] || "bg-gray-100 text-gray-800"}>
                            {app.status.replace(/_/g, " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {app.decision ? (
                            <Badge className={decisionColors[app.decision] || "bg-gray-100 text-gray-800"}>
                              {decisionLabels[app.decision] || app.decision.replace(/_/g, " ")}
                            </Badge>
                          ) : (
                            <span className="text-gray-400">Pending</span>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/prequal"
            className={cn(buttonVariants({ variant: "outline" }), "inline-flex")}
          >
            Start New Application
          </Link>
        </div>
      </main>
    </div>
  );
}
