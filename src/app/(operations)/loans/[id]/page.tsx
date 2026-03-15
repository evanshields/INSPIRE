"use client";

import { useParams, useSearchParams } from "next/navigation";
import { LoanDetailPage } from "@/components/operations/loan-detail-page";

export default function LoanDetailRoute() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params.id as string;
  const appType = (searchParams.get("type") || "prequal") as "quick" | "prequal" | "full";

  return <LoanDetailPage id={id} appType={appType} />;
}
