import { NextRequest, NextResponse } from "next/server";

// POST /api/borrower/auth/logout — clear borrower session
export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });

  const cookieOptions: any = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };

  if (process.env.NODE_ENV === "production") {
    cookieOptions.domain = ".usdvcapital.com";
  }

  response.cookies.set("borrower_session", "", cookieOptions);

  return response;
}
