import React from "react";
import { Document, Page, View, Text } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSHeader, CRSInfoGrid, CRSSectionHeader, CRSClearResult,
  CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as s, type CRSReportMeta,
} from "../crs-components";
import type { CriminalExtract } from "@/lib/crs-extractors";

export function CriminalReport({ data, meta }: { data: CriminalExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSHeader title="Criminal Record Report" meta={meta} />
        <CRSInfoGrid meta={meta} />

        <CRSSectionHeader>Criminal Record Search Results</CRSSectionHeader>

        {data.hitCount === 0 ? (
          <CRSClearResult message="No criminal records found" />
        ) : (
          <View>
            {data.candidates.map((c, i) => (
              <View key={i} style={s.recordBox} wrap={false}>
                <Text style={s.recordTitle}>
                  {c.name} — {c.category}
                </Text>
                <Text style={s.recordDetail}>Source: {c.source}</Text>
                {c.offenses.map((o, j) => (
                  <View key={j} style={{ marginLeft: 12, marginTop: 2 }}>
                    <Text style={s.recordDetail}>
                      Offense: {o.description}
                      {o.disposition ? ` | Disposition: ${o.disposition}` : ""}
                      {o.date ? ` | Date: ${o.date}` : ""}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        <CRSEndOfReport />
        <CRSDisclaimer type="criminal" />
        <CRSPageNumber />
      </Page>
    </Document>
  );
}
