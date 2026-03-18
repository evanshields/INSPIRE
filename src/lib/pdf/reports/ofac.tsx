import React from "react";
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSLienHeader, CRSInfoGrid, CRSClearResult, CRSFlagResult,
  CRSSectionHeader, CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as cs, type CRSReportMeta,
} from "../crs-components";
import type { OFACExtract } from "@/lib/crs-extractors";

const s = StyleSheet.create({
  matchBox: { marginBottom: 6, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: "#cccccc" },
  matchName: { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#c62828" },
  matchMeta: { fontSize: 7, fontFamily: "Helvetica", color: "#444444", marginTop: 1 },
  matchScore: { fontSize: 7, fontFamily: "Helvetica-Bold", color: "#c62828", marginTop: 1 },
  remarkText: { fontSize: 6.5, color: "#666666", paddingLeft: 8, marginTop: 1 },
});

export function OFACReport({ data, meta }: { data: OFACExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSLienHeader meta={meta} title="OFAC / SDN Screening Report" />
        <CRSInfoGrid meta={meta} />

        <CRSSectionHeader>OFAC Screening Results</CRSSectionHeader>

        {data.clear ? (
          <CRSClearResult message="No OFAC / SDN matches found" />
        ) : (
          <View>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#c62828", marginBottom: 8 }}>
              {data.matchCount} OFAC match{data.matchCount !== 1 ? "es" : ""} found
            </Text>
            {data.matches.map((m, i) => (
              <View key={i} style={s.matchBox} wrap={false}>
                <Text style={s.matchName}>{m.partyName}</Text>
                <Text style={s.matchMeta}>Source: {m.dataSource}</Text>
                <Text style={s.matchScore}>Match Score: {(m.matchScore * 100).toFixed(0)}%</Text>
                {m.remarks.length > 0 && (
                  <View style={{ marginTop: 2 }}>
                    {m.remarks.map((r, j) => (
                      <Text key={j} style={s.remarkText}>• {r}</Text>
                    ))}
                  </View>
                )}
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
