import React from "react";
import { Document, Page, View, Text } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSLienHeader, CRSInfoGrid, CRSFlagResult, CRSClearResult,
  CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as s, type CRSReportMeta,
} from "../crs-components";
import type { LienJudgmentExtract } from "@/lib/crs-extractors";

export function LienJudgmentReport({ data, meta }: { data: LienJudgmentExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSLienHeader meta={meta} />
        <CRSInfoGrid meta={meta} />

        {data.recordCount === 0 ? (
          <View style={{ marginTop: 16 }}>
            <CRSFlagResult message="No Liens or judgments found for the applicant." />
            <CRSDisclaimer type="lien" />
          </View>
        ) : (
          <View style={{ marginTop: 12 }}>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#c62828", marginBottom: 8 }}>
              {data.recordCount} lien/judgment record{data.recordCount !== 1 ? "s" : ""} found — Total: ${data.totalAmount.toLocaleString()}
            </Text>

            {/* Table header */}
            <View style={[s.tableHeader, { gap: 0 }]}>
              <Text style={[s.tableHeaderCell, { width: "18%" }]}>Type</Text>
              <Text style={[s.tableHeaderCell, { width: "12%" }]}>Amount</Text>
              <Text style={[s.tableHeaderCell, { width: "14%" }]}>Case #</Text>
              <Text style={[s.tableHeaderCell, { width: "12%" }]}>Filed</Text>
              <Text style={[s.tableHeaderCell, { width: "8%" }]}>State</Text>
              <Text style={[s.tableHeaderCell, { width: "22%" }]}>Creditor</Text>
              <Text style={[s.tableHeaderCell, { width: "14%" }]}>Status</Text>
            </View>

            {data.records.map((r, i) => (
              <View key={i} style={[s.tableRow, i % 2 === 1 ? { backgroundColor: "#f5f5f5" } : {}]} wrap={false}>
                <Text style={[s.tableCell, { width: "18%" }]}>{r.type}</Text>
                <Text style={[s.tableCell, { width: "12%", fontFamily: "Helvetica-Bold" }]}>
                  {r.amount ? `$${Number(r.amount).toLocaleString()}` : "—"}
                </Text>
                <Text style={[s.tableCell, { width: "14%" }]}>{r.caseNumber || "—"}</Text>
                <Text style={[s.tableCell, { width: "12%" }]}>{r.filingDate || "—"}</Text>
                <Text style={[s.tableCell, { width: "8%" }]}>{r.filingState || "—"}</Text>
                <Text style={[s.tableCell, { width: "22%" }]}>{r.creditor || "—"}</Text>
                <Text style={[s.tableCell, { width: "14%" }]}>{r.status || "—"}</Text>
              </View>
            ))}

            <CRSDisclaimer type="lien" />
          </View>
        )}

        <CRSEndOfReport />
        <CRSPageNumber />
      </Page>
    </Document>
  );
}
