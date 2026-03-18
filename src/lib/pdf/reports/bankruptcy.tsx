import React from "react";
import { Document, Page, View, Text } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSLienHeader, CRSInfoGrid, CRSClearResult,
  CRSSectionHeader, CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as cs, type CRSReportMeta,
} from "../crs-components";
import type { BankruptcyExtract } from "@/lib/crs-extractors";

export function BankruptcyReport({ data, meta }: { data: BankruptcyExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSLienHeader meta={meta} title="Bankruptcy Search Report" />
        <CRSInfoGrid meta={meta} />

        <CRSSectionHeader>Bankruptcy Search Results</CRSSectionHeader>

        {data.recordCount === 0 ? (
          <CRSClearResult message="No bankruptcy filings found" />
        ) : (
          <View>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#c62828", marginBottom: 8 }}>
              {data.recordCount} bankruptcy filing{data.recordCount !== 1 ? "s" : ""} found
            </Text>

            <View style={[cs.tableHeader, { gap: 0 }]}>
              <Text style={[cs.tableHeaderCell, { width: "8%" }]}>Ch.</Text>
              <Text style={[cs.tableHeaderCell, { width: "14%" }]}>Case #</Text>
              <Text style={[cs.tableHeaderCell, { width: "26%" }]}>Court</Text>
              <Text style={[cs.tableHeaderCell, { width: "12%" }]}>Filed</Text>
              <Text style={[cs.tableHeaderCell, { width: "12%" }]}>Status</Text>
              <Text style={[cs.tableHeaderCell, { width: "12%" }]}>Filer Type</Text>
              <Text style={[cs.tableHeaderCell, { width: "16%" }]}>Debtor</Text>
            </View>
            {data.records.map((r, i) => (
              <View key={i} style={[cs.tableRow, i % 2 === 1 ? { backgroundColor: "#f5f5f5" } : {}]} wrap={false}>
                <Text style={[cs.tableCell, { width: "8%", fontFamily: "Helvetica-Bold" }]}>{r.chapter}</Text>
                <Text style={[cs.tableCell, { width: "14%" }]}>{r.caseNumber}</Text>
                <Text style={[cs.tableCell, { width: "26%" }]}>{r.courtName}</Text>
                <Text style={[cs.tableCell, { width: "12%" }]}>{r.filingDate}</Text>
                <Text style={[cs.tableCell, { width: "12%" }]}>{r.filingStatus}</Text>
                <Text style={[cs.tableCell, { width: "12%" }]}>{r.filerType}</Text>
                <Text style={[cs.tableCell, { width: "16%" }]}>{r.debtorName}</Text>
              </View>
            ))}
          </View>
        )}

        <CRSEndOfReport />
        <CRSDisclaimer type="lien" />
        <CRSPageNumber />
      </Page>
    </Document>
  );
}
