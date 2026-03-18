import React from "react";
import { Document, Page, View, Text } from "@react-pdf/renderer";
import { SPACING, PAGE } from "../brand";
import {
  CRSHeader, CRSInfoGrid, CRSSectionHeader, CRSClearResult,
  CRSEndOfReport, CRSDisclaimer, CRSPageNumber,
  crsStyles as s, type CRSReportMeta,
} from "../crs-components";
import type { EvictionExtract } from "@/lib/crs-extractors";

export function EvictionReport({ data, meta }: { data: EvictionExtract; meta: CRSReportMeta }) {
  return (
    <Document>
      <Page size={PAGE.size} style={{ padding: SPACING.pageMargin, paddingBottom: 60, fontSize: 9, fontFamily: "Helvetica" }}>
        <CRSHeader title="Eviction Report" meta={meta} />
        <CRSInfoGrid meta={meta} />

        <CRSSectionHeader>Unlawful Detainer Search Results</CRSSectionHeader>

        {data.hitCount === 0 ? (
          <CRSClearResult message="No unlawful detainer records found" />
        ) : (
          <View>
            {data.records.map((r, i) => (
              <View key={i} style={s.recordBox} wrap={false}>
                <Text style={s.recordTitle}>{r.name}</Text>
                <Text style={s.recordDetail}>Address: {r.address}</Text>
                <Text style={s.recordDetail}>
                  Court: {r.court} | Filing Date: {r.filingDate}
                  {r.noticeType ? ` | Notice: ${r.noticeType}` : ""}
                </Text>
                {r.judgmentAmount && (
                  <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#c62828", marginTop: 1 }}>
                    Judgment Amount: ${r.judgmentAmount}
                    {r.judgmentFor ? ` — For: ${r.judgmentFor}` : ""}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        <CRSEndOfReport />
        <CRSDisclaimer type="eviction" />
        <CRSPageNumber />
      </Page>
    </Document>
  );
}
