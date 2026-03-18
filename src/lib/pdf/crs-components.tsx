// ─── CRS-Branded PDF Components ───────────────────────────────────────────────
// Mimics the native CRS Credit Reporting Services report layout.
import React from "react";
import fs from "fs";
import path from "path";
import { View, Text, Image, StyleSheet, Svg, Circle, Path } from "@react-pdf/renderer";

const COLORS = {
  black: "#000000",
  gray: "#444444",
  grayLight: "#888888",
  green: "#2e7d32",
  red: "#c62828",
  line: "#000000",
  white: "#ffffff",
};

const s = StyleSheet.create({
  // Header
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  logoArea: { flexDirection: "row", alignItems: "center", gap: 8 },
  logoText: { flexDirection: "column" },
  logoMain: { fontSize: 18, fontFamily: "Helvetica-Bold", color: COLORS.black },
  logoSub: { fontSize: 16, fontFamily: "Helvetica-Bold", color: "#e53935" },
  reportTitle: { fontSize: 20, fontFamily: "Helvetica-Bold", color: COLORS.black, textAlign: "right" },

  // Info grid
  infoGrid: { marginBottom: 4, borderBottomWidth: 1, borderBottomColor: COLORS.line, paddingBottom: 8 },
  infoRow: { flexDirection: "row", marginBottom: 4 },
  infoLabel: { fontSize: 8, fontFamily: "Helvetica-Bold", color: COLORS.black, width: 75 },
  infoValue: { fontSize: 8, fontFamily: "Helvetica", color: COLORS.black, flex: 1 },
  infoLabel2: { fontSize: 8, fontFamily: "Helvetica-Bold", color: COLORS.black, width: 80, marginLeft: 20 },

  // Section header
  sectionHeader: { fontSize: 12, fontFamily: "Helvetica-Bold", color: COLORS.black, borderBottomWidth: 1, borderBottomColor: COLORS.black, paddingBottom: 4, marginTop: 16, marginBottom: 10 },

  // Clear result
  clearRow: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 8 },
  clearText: { fontSize: 10, color: COLORS.green },
  flagText: { fontSize: 10, color: COLORS.red, fontFamily: "Helvetica-BoldOblique" },

  // End of report
  endOfReport: { textAlign: "center", fontSize: 10, color: COLORS.black, marginTop: 30, marginBottom: 30 },

  // Disclaimer
  disclaimerSep: { borderTopWidth: 1, borderTopColor: COLORS.line, marginTop: 40, paddingTop: 8 },
  disclaimerText: { fontSize: 5.5, color: COLORS.gray, lineHeight: 1.5, marginBottom: 4 },

  // Table
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: COLORS.black, paddingBottom: 3, marginBottom: 2 },
  tableHeaderCell: { fontSize: 7, fontFamily: "Helvetica-Bold", color: COLORS.black },
  tableRow: { flexDirection: "row", paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: "#cccccc" },
  tableCell: { fontSize: 7, fontFamily: "Helvetica", color: COLORS.black },

  // Record found box
  recordBox: { marginBottom: 6, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: "#cccccc" },
  recordTitle: { fontSize: 8, fontFamily: "Helvetica-Bold", color: COLORS.black },
  recordDetail: { fontSize: 7, fontFamily: "Helvetica", color: COLORS.gray, marginTop: 1 },

  // Page number
  pageNum: { position: "absolute", bottom: 20, left: 40, fontSize: 7, color: COLORS.grayLight },

  // Powered by
  poweredBy: { fontSize: 8, color: COLORS.grayLight, textAlign: "right" },
  lexisNexis: { fontSize: 14, fontFamily: "Helvetica-Bold", color: "#c62828", textAlign: "right" },
  lexisTM: { fontSize: 7, color: COLORS.grayLight, textAlign: "right" },
});

// ─── CRS Logo ────────────────────────────────────────────────────────────────

let cachedCRSLogo: string | null = null;

function getCRSLogoBase64(): string {
  if (cachedCRSLogo) return cachedCRSLogo;
  try {
    const logoPath = path.join(process.cwd(), "public/assets/crs-logo.png");
    const buffer = fs.readFileSync(logoPath);
    cachedCRSLogo = `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    cachedCRSLogo = "";
  }
  return cachedCRSLogo;
}

export function CRSLogo() {
  const logo = getCRSLogoBase64();
  if (!logo) {
    return (
      <View style={s.logoArea}>
        <Text style={s.logoMain}>CreditReporting</Text>
        <Text style={s.logoSub}>Services</Text>
      </View>
    );
  }
  return (
    <Image src={logo} style={{ width: 120, height: 103 }} />
  );
}

// ─── Green Checkmark Circle ──────────────────────────────────────────────────

export function GreenCheck() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Circle cx={9} cy={9} r={9} fill="#4caf50" />
      <Path d="M 5 9 L 8 12 L 13 6" fill="none" stroke={COLORS.white} strokeWidth={2} />
    </Svg>
  );
}

// ─── Report Meta Info ────────────────────────────────────────────────────────

export interface CRSReportMeta {
  subjectName: string;
  maskedSSN: string;
  address?: string;
  dealId: string;
  reportDate: string;
  orderedBy?: string;
}

export function CRSHeader({ title, meta }: { title: string; meta: CRSReportMeta }) {
  return (
    <View>
      <View style={s.headerRow}>
        <CRSLogo />
        <Text style={s.reportTitle}>{title}</Text>
      </View>
    </View>
  );
}

export function CRSInfoGrid({ meta }: { meta: CRSReportMeta }) {
  const date = new Date(meta.reportDate);
  const formatted = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;

  return (
    <View style={s.infoGrid}>
      <View style={s.infoRow}>
        <Text style={s.infoLabel}>File #:</Text>
        <Text style={s.infoValue}>{meta.dealId.replace("DEAL-", "")}</Text>
        <Text style={s.infoLabel2}>Reference #:</Text>
        <Text style={s.infoValue}></Text>
        <Text style={s.infoLabel2}>Ordered By:</Text>
        <Text style={s.infoValue}>{meta.orderedBy || "TODD BILLINGS"}</Text>
      </View>
      <View style={s.infoRow}>
        <Text style={s.infoLabel}>Applicant:</Text>
        <Text style={s.infoValue}>{meta.subjectName} - {meta.maskedSSN}</Text>
        {meta.address ? (
          <>
            <Text style={s.infoLabel2}>Address:</Text>
            <Text style={s.infoValue}>{meta.address}</Text>
          </>
        ) : (
          <>
            <Text style={s.infoLabel2}>SSN:</Text>
            <Text style={s.infoValue}>{meta.maskedSSN}</Text>
          </>
        )}
        <Text style={s.infoLabel2}>Date Ordered:</Text>
        <Text style={s.infoValue}>{formatted}</Text>
      </View>
    </View>
  );
}

export function CRSLienHeader({ meta, title }: { meta: CRSReportMeta; title?: string }) {
  return (
    <View>
      <View style={s.headerRow}>
        <CRSLogo />
        <View style={{ alignItems: "flex-end" }}>
          <Text style={s.reportTitle}>{title || `RiskView${"\u2122"} Liens and Judgments Report`}</Text>
          <Text style={s.poweredBy}>Powered by</Text>
          <Text style={s.lexisNexis}>LexisNexis{"\u00AE"}</Text>
        </View>
      </View>
    </View>
  );
}

export function CRSSectionHeader({ children }: { children: string }) {
  return <Text style={s.sectionHeader}>{children}</Text>;
}

export function CRSClearResult({ message }: { message: string }) {
  return (
    <View style={s.clearRow}>
      <GreenCheck />
      <Text style={s.clearText}>{message}</Text>
    </View>
  );
}

export function CRSFlagResult({ message }: { message: string }) {
  return <Text style={s.flagText}>{message}</Text>;
}

export function CRSEndOfReport() {
  return <Text style={s.endOfReport}>*** END OF REPORT ***</Text>;
}

export function CRSDisclaimer({ type }: { type: "criminal" | "eviction" | "lien" }) {
  if (type === "lien") {
    return (
      <View style={{ marginTop: 16 }}>
        <Text style={s.disclaimerText}>
          NOTE: The information in this report is provided to supplement the authorized recipients&apos; other processes to identify potential misrepresentations. The data is gathered from multiple third-party sources and is based on the input data. Source data is sometimes reported or entered inaccurately, processed poorly or incorrectly, and is generally not free from defect and cannot be guaranteed. Before relying on any data, it should be independently verified. This report or data may not be resold.
        </Text>
      </View>
    );
  }

  return (
    <View style={s.disclaimerSep}>
      <Text style={s.disclaimerText}>
        Based on the information provided the consumer reporting agency searched for public records in the sources referenced herein for {type} history information as permitted by federal and state law. &apos;Records Found&apos; means that our researchers found a record(s) in that jurisdiction that matched the personal identifiers (i.e., Name, SSN, Date of Birth, Address) listed for the subject in the above abstract. The consumer reporting agency does not guarantee the accuracy or truthfulness of the information as to the subject of the investigation, but only that it is accurately copied from public records. Information generated as a result of identity theft, including evidence of criminal activity, may be inaccurately associated with the consumer who is the subject of this report. Further investigation into additional jurisdictions, or utilization of additional identifying information, may be warranted. Please call for assistance.
      </Text>
      <Text style={s.disclaimerText}>
        Please note that the Criminal and Eviction Searches are based on the applicant&apos;s name only. Therefore, although records may come back on the report, it does not mean these records belong to the applicant. It may belong to another person with the same name as the applicant. The user of this report should take further measures to ensure that the records do in fact belong to the applicant before making any credit decisions.
      </Text>
    </View>
  );
}

export function CRSPageNumber() {
  return (
    <Text
      style={s.pageNum}
      render={({ pageNumber, totalPages }) => `Page ${pageNumber}/${totalPages}`}
      fixed
    />
  );
}

// Re-export table styles for use in report templates
export { s as crsStyles };
