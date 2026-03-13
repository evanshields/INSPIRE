"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  TrendingUp,
  Calendar,
  DollarSign,
  Activity,
  Palette,
  ChevronDown,
  Check,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { THEMES, useTheme } from "@/components/theme-provider";

const PIPELINE_LOANS = [
  { id: 1, borrower: "Mesa Capital LLC", address: "4821 E Thomas Rd, Phoenix, AZ", loanType: "RTL", amount: 485000, stage: "Application", status: "Active" },
  { id: 2, borrower: "Sunrise Holdings", address: "1302 Ocean Dr, Miami Beach, FL", loanType: "DSCR", amount: 1250000, stage: "Underwriting", status: "In Review" },
  { id: 3, borrower: "Franklin Realty Group", address: "88 Harbor Blvd, Newport Beach, CA", loanType: "DSCR", amount: 2100000, stage: "Closing", status: "Approved" },
  { id: 4, borrower: "Desert Sun Properties", address: "7701 N 16th St, Phoenix, AZ", loanType: "RTL", amount: 320000, stage: "Processing", status: "Active" },
  { id: 5, borrower: "Coastal Ventures LLC", address: "2455 Pacific Coast Hwy, Malibu, CA", loanType: "DSCR", amount: 3400000, stage: "Underwriting", status: "In Review" },
  { id: 6, borrower: "Summit Bridge Capital", address: "500 Main St, Denver, CO", loanType: "RTL", amount: 750000, stage: "Closing", status: "Approved" },
  { id: 7, borrower: "Trident Asset Mgmt", address: "9901 S Congress Ave, Austin, TX", loanType: "DSCR", amount: 890000, stage: "Application", status: "Active" },
  { id: 8, borrower: "Ironwood Investments", address: "3300 Peachtree Rd NE, Atlanta, GA", loanType: "RTL", amount: 415000, stage: "Processing", status: "On Hold" },
];

const STAGE_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  Application: "secondary",
  Processing: "secondary",
  Underwriting: "default",
  Closing: "outline",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  Active: "default",
  "In Review": "secondary",
  Approved: "outline",
  "On Hold": "destructive",
};

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: FileText, label: "Pipeline", active: false },
  { icon: TrendingUp, label: "Underwriting", active: false },
  { icon: Calendar, label: "Closing Schedule", active: false },
  { icon: Users, label: "Borrowers", active: false },
  { icon: Settings, label: "Settings", active: false },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const currentThemeLabel = THEMES.find((t) => t.id === theme)?.label ?? theme;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm
          text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
          transition-colors"
      >
        <Palette className="size-4 shrink-0" />
        <span className="truncate">{currentThemeLabel}</span>
        <ChevronDown
          className={`ml-auto size-3.5 shrink-0 opacity-60 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            className="absolute bottom-full left-0 mb-1 w-full min-w-52 z-20
              bg-popover border border-border rounded-lg shadow-lg p-1
              ring-1 ring-foreground/10"
          >
            <p className="px-1.5 py-1 text-xs font-medium text-muted-foreground">Theme</p>
            <div className="-mx-1 my-1 h-px bg-border" />
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded-md text-sm
                  transition-colors
                  ${
                    theme === t.id
                      ? "bg-accent text-accent-foreground"
                      : "text-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
              >
                <span
                  className={`size-2 rounded-full shrink-0 bg-primary ${
                    t.dark ? "" : "border border-border"
                  }`}
                />
                {t.label}
                {theme === t.id && <Check className="ml-auto size-3.5 opacity-70" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { theme } = useTheme();

  const totalValue = PIPELINE_LOANS.reduce((sum, l) => sum + l.amount, 0);
  const inUnderwriting = PIPELINE_LOANS.filter((l) => l.stage === "Underwriting").length;
  const closingThisMonth = PIPELINE_LOANS.filter((l) => l.stage === "Closing").length;

  void theme;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border">
          <span className="text-sidebar-primary font-semibold text-lg tracking-tight">
            Inspire LOS
          </span>
        </div>

        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {NAV_ITEMS.map(({ icon: Icon, label, active }) => (
            <button
              key={label}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <ThemeSelector />
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 flex items-center justify-between px-6 border-b border-border bg-card shrink-0">
          <div>
            <h1 className="text-base font-semibold leading-tight">Pipeline Dashboard</h1>
            <p className="text-xs text-muted-foreground">Loan origination overview</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Q1 2026</Badge>
            <Button variant="outline" size="sm">
              Export
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Active Loans</CardTitle>
                <CardAction><Activity className="size-4 text-muted-foreground" /></CardAction>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{PIPELINE_LOANS.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Across all stages</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Pipeline Value</CardTitle>
                <CardAction><DollarSign className="size-4 text-muted-foreground" /></CardAction>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
                <p className="text-xs text-muted-foreground mt-1">Committed + pending</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">In Underwriting</CardTitle>
                <CardAction><FileText className="size-4 text-muted-foreground" /></CardAction>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{inUnderwriting}</div>
                <p className="text-xs text-muted-foreground mt-1">Pending review</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Closing This Month</CardTitle>
                <CardAction><Calendar className="size-4 text-muted-foreground" /></CardAction>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{closingThisMonth}</div>
                <p className="text-xs text-muted-foreground mt-1">March 2026</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Pipeline Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Borrower</TableHead>
                    <TableHead>Property Address</TableHead>
                    <TableHead>Loan Type</TableHead>
                    <TableHead className="text-right">Loan Amount</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead className="pr-4">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PIPELINE_LOANS.map((loan) => (
                    <TableRow key={loan.id}>
                      <TableCell className="pl-4 font-medium">{loan.borrower}</TableCell>
                      <TableCell className="text-muted-foreground text-sm max-w-48 truncate">{loan.address}</TableCell>
                      <TableCell>
                        <Badge variant={loan.loanType === "RTL" ? "default" : "secondary"}>{loan.loanType}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatCurrency(loan.amount)}</TableCell>
                      <TableCell>
                        <Badge variant={STAGE_VARIANT[loan.stage] ?? "secondary"}>{loan.stage}</Badge>
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge variant={STATUS_VARIANT[loan.status] ?? "secondary"}>{loan.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
