import React from "react";
import { Document, Page, View, Text } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSLienHeader, CRSInfoGrid, CRSClearResult,
  CRSSectionHeader, CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as cs, type CRSReportMeta,
} from "../crs-components";
import type { WatchlistExtract } from "@/lib/crs-extractors";

export function WatchlistReport({ data, meta }: { data: WatchlistExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSLienHeader meta={meta} title="Global Watchlist Screening Report" />
        <CRSInfoGrid meta={meta} />

        <CRSSectionHeader>Global Watchlist Search Results</CRSSectionHeader>

        {data.clear ? (
          <CRSClearResult message="No global watchlist matches found" />
        ) : (
          <View>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#c62828", marginBottom: 8 }}>
              {data.matchCount} watchlist match{data.matchCount !== 1 ? "es" : ""} found
            </Text>

            <View style={[cs.tableHeader, { gap: 0 }]}>
              <Text style={[cs.tableHeaderCell, { width: "40%" }]}>Party Name</Text>
              <Text style={[cs.tableHeaderCell, { width: "40%" }]}>Data Source</Text>
              <Text style={[cs.tableHeaderCell, { width: "20%" }]}>Match Score</Text>
            </View>
            {data.matches.map((m, i) => (
              <View key={i} style={[cs.tableRow, i % 2 === 1 ? { backgroundColor: "#f5f5f5" } : {}]} wrap={false}>
                <Text style={[cs.tableCell, { width: "40%" }]}>{m.partyName}</Text>
                <Text style={[cs.tableCell, { width: "40%" }]}>{m.dataSource}</Text>
                <Text style={[cs.tableCell, { width: "20%", fontFamily: "Helvetica-Bold", color: "#c62828" }]}>
                  {(m.matchScore * 100).toFixed(0)}%
                </Text>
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
