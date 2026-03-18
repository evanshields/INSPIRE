// ─── Shared PDF Components for USDV Capital Reports ──────────────────────────
import React from "react";
import { View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { COLORS, FONTS, SPACING, getLogoBase64 } from "./brand";

// ─── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  logo: { width: 140, height: 22 },
  headerRight: { alignItems: "flex-end" },
  reportTitle: { fontSize: 16, fontFamily: FONTS.heading, color: COLORS.primary, marginBottom: 12 },
  headerMeta: { fontSize: 8, color: COLORS.gray, marginBottom: 1 },

  // Status Badge
  badgeContainer: { marginVertical: 10, alignItems: "flex-start" },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  badgeText: { fontSize: 11, fontFamily: FONTS.heading, color: COLORS.white },

  // Summary Box
  summaryBox: {
    flexDirection: "row",
    backgroundColor: COLORS.grayLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 12,
    gap: 24,
  },
  summaryItem: { alignItems: "center" },
  summaryLabel: { fontSize: 7, color: COLORS.gray, fontFamily: FONTS.heading, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  summaryValue: { fontSize: 14, fontFamily: FONTS.heading, color: COLORS.black },

  // Section Title
  sectionTitle: {
    fontSize: 10,
    fontFamily: FONTS.heading,
    color: COLORS.primary,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    paddingLeft: 8,
    paddingVertical: 2,
    marginBottom: 8,
    marginTop: 4,
  },

  // Table
  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.primary,
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  tableHeaderCell: { fontSize: 7, fontFamily: FONTS.heading, color: COLORS.white, paddingHorizontal: 3 },
  tableRow: { flexDirection: "row", paddingVertical: 4, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  tableRowAlt: { backgroundColor: COLORS.grayLight },
  tableCell: { fontSize: 7.5, fontFamily: FONTS.body, color: COLORS.black, paddingHorizontal: 3 },
  tableCellWarn: { fontSize: 7.5, fontFamily: FONTS.heading, color: COLORS.red, paddingHorizontal: 3 },

  // Footer
  footer: {
    position: "absolute",
    bottom: 30,
    left: SPACING.pageMargin,
    right: SPACING.pageMargin,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
  },
  footerText: { fontSize: 6.5, color: COLORS.gray },

  // Empty state
  emptyBox: {
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: COLORS.green,
    borderRadius: 4,
    padding: 16,
    alignItems: "center",
    marginVertical: 8,
  },
  emptyText: { fontSize: 10, fontFamily: FONTS.heading, color: COLORS.green },

  // Disclaimer
  disclaimer: {
    marginTop: 16,
    padding: 8,
    backgroundColor: COLORS.grayLight,
    borderRadius: 3,
  },
  disclaimerText: { fontSize: 6, color: COLORS.gray, lineHeight: 1.4 },
});

// ─── Components ──────────────────────────────────────────────────────────────

export interface ReportMeta {
  subjectName: string;
  dealId: string;
  reportDate: string;
}

export function ReportHeader({ title, meta }: { title: string; meta: ReportMeta }) {
  const date = new Date(meta.reportDate);
  const formatted = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <View>
      <View style={s.header}>
        <Image src={getLogoBase64()} style={s.logo} />
        <View style={s.headerRight}>
          <Text style={s.headerMeta}>Deal: {meta.dealId}</Text>
          <Text style={s.headerMeta}>{formatted}</Text>
        </View>
      </View>
      <Text style={s.reportTitle}>{title}</Text>
      <View style={{ flexDirection: "row", gap: 16, marginBottom: 4 }}>
        <Text style={{ fontSize: 9, fontFamily: FONTS.heading, color: COLORS.black }}>Subject: {meta.subjectName}</Text>
      </View>
    </View>
  );
}

export function StatusBadge({ clear, count, label }: { clear: boolean; count: number; label?: string }) {
  const bgColor = clear ? COLORS.green : count > 0 ? COLORS.red : COLORS.green;
  const text = clear || count === 0
    ? `CLEAR — NO ${label || "RECORDS"} FOUND`
    : `${count} ${label || "RECORD"}${count !== 1 ? "S" : ""} FOUND`;

  return (
    <View style={s.badgeContainer}>
      <View style={[s.badge, { backgroundColor: bgColor }]}>
        <Text style={s.badgeText}>{text}</Text>
      </View>
    </View>
  );
}

export function SummaryBox({ items }: { items: { label: string; value: string | number }[] }) {
  return (
    <View style={s.summaryBox}>
      {items.map((item, i) => (
        <View key={i} style={s.summaryItem}>
          <Text style={s.summaryLabel}>{item.label}</Text>
          <Text style={s.summaryValue}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={s.sectionTitle}>{children}</Text>;
}

export interface Column {
  header: string;
  width: string;  // e.g., "20%"
  accessor: string;
  warn?: boolean; // highlight in red
}

export function DataTable({ columns, rows }: { columns: Column[]; rows: Record<string, unknown>[] }) {
  if (rows.length === 0) return null;

  return (
    <View>
      {/* Header row */}
      <View style={s.tableHeader}>
        {columns.map((col, i) => (
          <Text key={i} style={[s.tableHeaderCell, { width: col.width }]}>{col.header}</Text>
        ))}
      </View>
      {/* Data rows */}
      {rows.map((row, i) => (
        <View key={i} style={[s.tableRow, i % 2 === 1 ? s.tableRowAlt : {}]} wrap={false}>
          {columns.map((col, j) => (
            <Text key={j} style={[col.warn ? s.tableCellWarn : s.tableCell, { width: col.width }]}>
              {String(row[col.accessor] ?? "—")}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <View style={s.emptyBox}>
      <Text style={s.emptyText}>{message}</Text>
    </View>
  );
}

export function ReportFooter({ meta }: { meta: ReportMeta }) {
  return (
    <View style={s.footer} fixed>
      <Text style={s.footerText}>Confidential — Prepared for USDV Capital, Inc.</Text>
      <Text style={s.footerText}>Source: CRS Credit | {new Date(meta.reportDate).toLocaleDateString()}</Text>
      <Text style={s.footerText} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}

export function Disclaimer() {
  return (
    <View style={s.disclaimer}>
      <Text style={s.disclaimerText}>
        This report is provided for informational purposes only and is intended solely for use by USDV Capital, Inc. and its authorized representatives in connection with evaluating a commercial real estate loan application. The information contained herein was obtained from third-party sources believed to be reliable but is not guaranteed for accuracy or completeness. This report does not constitute legal advice and should not be used as the sole basis for any lending or investment decision.
      </Text>
    </View>
  );
}
