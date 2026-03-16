// ========================================
// Email Functions — Resend SDK
// Ported from Replit borrow.usdvcapital.com
// ========================================

import { Resend } from "resend";
import { DECISION_CONFIG } from "./constants";

const resendApiKey = process.env.RESEND_API_KEY_BORROW || process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

// All-access key for sending from any domain (inspire, borrow, etc.)
const resendAllAccessKey = process.env.RESEND_API_KEY;
const resendAllAccess = resendAllAccessKey ? new Resend(resendAllAccessKey) : resend;
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL || "todd@usdvcapital.com";
const FROM_EMAIL = process.env.FROM_EMAIL || "notifications@borrow.usdvcapital.com";

function escapeHtml(unsafe: string | null | undefined): string {
  if (!unsafe) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

interface PreapprovalEmailData {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  decision: string | null;
  score: number | null;
  decisionReason: string | null;
  loanDetails: { loanType?: string; propertyType?: string } | null;
  propertyInfo: {
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    purchasePrice?: string;
    currentValue?: string;
    requestedLoanAmount?: string;
  } | null;
  guarantors: Array<{ creditScore?: string; experience?: string }> | null;
}

export async function sendAdminNotification(application: PreapprovalEmailData) {
  if (!resend) {
    console.log("Resend not configured - skipping email notification");
    return;
  }

  const loanDetails = application.loanDetails || {};
  const propertyInfo = application.propertyInfo || {};
  const guarantors = application.guarantors || [];
  const primaryGuarantor = guarantors[0] || {};

  const decisionKey = application.decision as keyof typeof DECISION_CONFIG;
  const config = DECISION_CONFIG[decisionKey];
  const decisionLabel = config?.label || "Pending Review";
  const decisionColor = config?.color || "#f59e0b";
  const decisionBgColor = config?.bgColor || "#fffbeb";

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr><td align="center" style="padding: 40px 20px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
            <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
              <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
              <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
            </td></tr>
            <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>
            <tr><td style="padding: 32px 40px 16px 40px;">
              <h2 style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; color: #000000;">New Pre-Approval Application</h2>
            </td></tr>
            <tr><td style="padding: 0 40px 24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="background-color: ${decisionBgColor}; padding: 20px 24px; border-radius: 8px; border-left: 4px solid ${decisionColor};">
                  <h3 style="margin: 0 0 8px 0; font-size: 16px; color: ${decisionColor}; font-weight: 600;">
                    ${escapeHtml(decisionLabel)} <span style="color: #666; font-weight: normal;">(Score: ${application.score || "N/A"})</span>
                  </h3>
                  <p style="margin: 0; font-size: 14px; color: #555555; line-height: 1.5;">${escapeHtml(application.decisionReason)}</p>
                </td></tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 24px 40px;">
              <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #0171E2; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Contact Information</h3>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border-radius: 6px;">
                <tr><td style="padding: 16px 20px;">
                  <p style="margin: 0 0 8px 0; font-size: 14px; color: #333;"><strong style="color: #666; font-weight: 500;">Name:</strong> ${escapeHtml(application.firstName)} ${escapeHtml(application.lastName)}</p>
                  <p style="margin: 0 0 8px 0; font-size: 14px; color: #333;"><strong style="color: #666; font-weight: 500;">Email:</strong> <a href="mailto:${escapeHtml(application.email)}" style="color: #0171E2;">${escapeHtml(application.email)}</a></p>
                  <p style="margin: 0; font-size: 14px; color: #333;"><strong style="color: #666; font-weight: 500;">Phone:</strong> ${escapeHtml(application.phone) || "Not provided"}</p>
                </td></tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td width="48%" valign="top">
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #0171E2; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Loan Details</h3>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border-radius: 6px;">
                      <tr><td style="padding: 16px 20px;">
                        <p style="margin: 0 0 8px 0; font-size: 13px; color: #333;"><strong style="color: #666;">Type:</strong> ${escapeHtml(loanDetails.loanType) || "Not specified"}</p>
                        <p style="margin: 0; font-size: 13px; color: #333;"><strong style="color: #666;">Property:</strong> ${escapeHtml(loanDetails.propertyType) || "Not specified"}</p>
                      </td></tr>
                    </table>
                  </td>
                  <td width="4%"></td>
                  <td width="48%" valign="top">
                    <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #0171E2; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Guarantor</h3>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border-radius: 6px;">
                      <tr><td style="padding: 16px 20px;">
                        <p style="margin: 0 0 8px 0; font-size: 13px; color: #333;"><strong style="color: #666;">Credit:</strong> ${escapeHtml(primaryGuarantor.creditScore) || "Not provided"}</p>
                        <p style="margin: 0; font-size: 13px; color: #333;"><strong style="color: #666;">Experience:</strong> ${escapeHtml(primaryGuarantor.experience) || "N/A"} projects</p>
                      </td></tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px;">
              <h3 style="margin: 0 0 12px 0; font-size: 14px; color: #0171E2; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Property Information</h3>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f9fafb; border-radius: 6px;">
                <tr><td style="padding: 16px 20px;">
                  <p style="margin: 0 0 8px 0; font-size: 14px; color: #333;"><strong style="color: #666;">Address:</strong> ${escapeHtml(String(propertyInfo.address || "")) || "Not provided"}</p>
                  <p style="margin: 0 0 8px 0; font-size: 14px; color: #333;"><strong style="color: #666;">Location:</strong> ${escapeHtml(String(propertyInfo.city || ""))}${propertyInfo.city && propertyInfo.state ? ", " : ""}${escapeHtml(String(propertyInfo.state || ""))} ${escapeHtml(String(propertyInfo.zipCode || ""))}</p>
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top: 8px;">
                    <tr>
                      <td width="33%" style="font-size: 13px; color: #333;"><strong style="color: #666;">Purchase:</strong> ${escapeHtml(String(propertyInfo.purchasePrice || "N/A"))}</td>
                      <td width="33%" style="font-size: 13px; color: #333;"><strong style="color: #666;">Loan:</strong> ${escapeHtml(String(propertyInfo.requestedLoanAmount || "N/A"))}</td>
                      <td width="33%" style="font-size: 13px; color: #333;"><strong style="color: #666;">ARV:</strong> ${escapeHtml(String(propertyInfo.currentValue || "N/A"))}</td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px; text-align: center;">
              <a href="https://borrow.usdvcapital.com/admin" style="display: inline-block; background-color: #0171E2; color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 6px; font-weight: 600; font-size: 14px;">View in Admin Dashboard</a>
            </td></tr>
            <tr><td style="background-color: #000000; padding: 24px 40px; text-align: center;">
              <p style="margin: 0 0 4px 0; font-size: 12px; color: #888888;">Application ID: <span style="color: #ffffff;">${escapeHtml(application.id)}</span></p>
              <p style="margin: 0; font-size: 11px; color: #666666;">
                <a href="https://borrow.usdvcapital.com" style="color: #0171E2; text-decoration: none;">borrow.usdvcapital.com</a>
              </p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;

  try {
    const result = await resend.emails.send({
      from: `USDV Capital <${FROM_EMAIL}>`,
      to: [NOTIFICATION_EMAIL, "underwriting@usdvcapital.com"],
      subject: `New Application: ${escapeHtml(application.firstName)} ${escapeHtml(application.lastName)} - ${decisionLabel}`,
      html: emailHtml,
    });
    console.log("Admin notification email sent:", result.data?.id);
  } catch (error) {
    console.error("Failed to send admin notification email:", error);
  }
}

export async function sendBorrowerConfirmation(
  application: PreapprovalEmailData
) {
  if (!resend || !application.email) {
    console.log("Resend not configured or no email - skipping borrower confirmation");
    return;
  }

  const decisionKey = application.decision as keyof typeof DECISION_CONFIG;
  const config = DECISION_CONFIG[decisionKey];
  const decisionLabel = config?.label || "Under Review";
  const decisionColor = config?.color || "#f59e0b";
  const decisionBgColor = config?.bgColor || "#fffbeb";

  const decisionMessage =
    application.decision === "preliminarily_approved"
      ? "Great news! Based on your application, you meet our initial lending criteria. Our team will reach out within 1 business day to discuss next steps and finalize your term sheet."
      : application.decision === "needs_review"
      ? "Your application is currently under review by our lending team. We'll contact you within 2 business days with an update."
      : "Thank you for your application. While this particular loan may not fit our current programs, we'd love to discuss alternative options with you.";

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr><td align="center" style="padding: 40px 20px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
            <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
              <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
              <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
            </td></tr>
            <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>
            <tr><td style="padding: 40px 40px 24px 40px;">
              <h2 style="margin: 0 0 16px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 26px; color: #000000;">Thank You for Your Application!</h2>
              <p style="margin: 0; font-size: 16px; color: #555555; line-height: 1.6;">Dear ${escapeHtml(application.firstName)},</p>
            </td></tr>
            <tr><td style="padding: 0 40px 24px 40px;">
              <p style="margin: 0; font-size: 15px; color: #555555; line-height: 1.6;">We've received your pre-approval application and have completed our initial review.</p>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="background-color: ${decisionBgColor}; padding: 24px 28px; border-radius: 8px; border-left: 5px solid ${decisionColor};">
                  <h3 style="margin: 0 0 12px 0; font-size: 18px; color: ${decisionColor}; font-weight: 700;">Status: ${escapeHtml(decisionLabel)}</h3>
                  <p style="margin: 0; font-size: 15px; color: #444444; line-height: 1.6;">${decisionMessage}</p>
                </td></tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 8px 40px;">
              <h3 style="margin: 0; font-size: 18px; color: #000000; font-family: Georgia, 'Times New Roman', serif;">What Happens Next?</h3>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="padding: 16px 0; border-bottom: 1px solid #eee;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                      <td width="44" valign="top"><div style="width: 32px; height: 32px; background-color: #0171E2; border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 14px;">1</div></td>
                      <td valign="top">
                        <p style="margin: 0 0 4px 0; font-size: 15px; color: #000000; font-weight: 600;">Personal Outreach</p>
                        <p style="margin: 0; font-size: 14px; color: #666666;">A dedicated loan officer will call you within 1 business day</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
                <tr><td style="padding: 16px 0; border-bottom: 1px solid #eee;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                      <td width="44" valign="top"><div style="width: 32px; height: 32px; background-color: #0171E2; border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 14px;">2</div></td>
                      <td valign="top">
                        <p style="margin: 0 0 4px 0; font-size: 15px; color: #000000; font-weight: 600;">Term Sheet</p>
                        <p style="margin: 0; font-size: 14px; color: #666666;">Receive your personalized term sheet within 48 hours</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
                <tr><td style="padding: 16px 0;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                    <tr>
                      <td width="44" valign="top"><div style="width: 32px; height: 32px; background-color: #0171E2; border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 14px;">3</div></td>
                      <td valign="top">
                        <p style="margin: 0 0 4px 0; font-size: 15px; color: #000000; font-weight: 600;">Fast Closing</p>
                        <p style="margin: 0; font-size: 14px; color: #666666;">Close your loan in as little as 28 days - guaranteed!</p>
                      </td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px; text-align: center;">
              <a href="https://borrow.usdvcapital.com/schedule-call" style="display: inline-block; background-color: #0171E2; color: #ffffff; text-decoration: none; padding: 16px 48px; border-radius: 6px; font-weight: 600; font-size: 15px;">Schedule a Call</a>
            </td></tr>
            <tr><td style="padding: 0 40px 32px 40px; text-align: center;">
              <p style="margin: 0; font-size: 13px; color: #888888;">Your Application ID</p>
              <p style="margin: 4px 0 0 0; font-size: 16px; color: #000000; font-weight: 600; letter-spacing: 1px;">${escapeHtml(application.id)}</p>
            </td></tr>
            <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #888888;">Questions? Contact us at <a href="mailto:underwriting@usdvcapital.com" style="color: #0171E2; text-decoration: none;">underwriting@usdvcapital.com</a> or call <span style="color: #ffffff;">(888) 599-USDV</span></p>
              <p style="margin: 0; font-size: 12px; color: #666666;">
                <a href="https://borrow.usdvcapital.com" style="color: #0171E2; text-decoration: none;">borrow.usdvcapital.com</a>
              </p>
              <p style="margin: 16px 0 0 0; font-size: 10px; color: #555555; letter-spacing: 2px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;

  try {
    const result = await resend.emails.send({
      from: `USDV Capital <${FROM_EMAIL}>`,
      to: application.email,
      subject: `Your USDV Capital Application - ${decisionLabel}`,
      html: emailHtml,
    });
    console.log("Borrower confirmation email sent:", result.data?.id);
  } catch (error) {
    console.error("Failed to send borrower confirmation email:", error);
  }
}

// ─── Team Invitation Email ───────────────────────────────────────────────────

interface InviteEmailData {
  email: string;
  firstName: string | null;
  role: string;
  password: string;
  invitedBy: string;
}

const ROLE_LABELS: Record<string, string> = {
  superadmin: "Super Admin",
  admin: "Admin",
  underwriter: "Underwriter",
  processor: "Processor",
  viewer: "Viewer",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  superadmin: "Full system access including user management, all operations, and system settings.",
  admin: "Manage borrowers, pipeline, partners, and day-to-day operations.",
  underwriter: "Review and approve loan applications, score deals, and add notes.",
  processor: "Process loan applications, update statuses, and manage documents.",
  viewer: "Read-only access to dashboards and application data.",
};

export async function sendTeamInvitation(data: InviteEmailData) {
  if (!resendAllAccess) {
    console.log("Resend not configured - skipping invitation email");
    return;
  }

  const roleLabel = ROLE_LABELS[data.role] || data.role;
  const roleDescription = ROLE_DESCRIPTIONS[data.role] || "";
  const greeting = data.firstName ? escapeHtml(data.firstName) : "there";

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
        <tr><td align="center" style="padding: 40px 20px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">

            <!-- Header -->
            <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
              <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
              <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
            </td></tr>
            <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>

            <!-- Welcome -->
            <tr><td style="padding: 40px 40px 24px 40px;">
              <h1 style="margin: 0 0 8px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; color: #000000;">Welcome to Inspire</h1>
              <p style="margin: 0; font-size: 14px; color: #888888; letter-spacing: 1px;">USDV Capital Agentic Operations Platform</p>
            </td></tr>

            <!-- Body -->
            <tr><td style="padding: 0 40px 24px 40px;">
              <p style="margin: 0; font-size: 15px; color: #333333; line-height: 1.7;">
                Hey ${greeting},
              </p>
              <p style="margin: 16px 0 0 0; font-size: 15px; color: #333333; line-height: 1.7;">
                ${escapeHtml(data.invitedBy)} has invited you to join <strong>Inspire</strong>, our operations command center for managing lending operations, borrower pipelines, and AI agents.
              </p>
            </td></tr>

            <!-- Role Badge -->
            <tr><td style="padding: 0 40px 24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="background-color: #f0f4ff; padding: 20px 24px; border-radius: 8px; border-left: 4px solid #0171E2;">
                  <p style="margin: 0 0 4px 0; font-size: 12px; color: #0171E2; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Your Role</p>
                  <p style="margin: 0 0 8px 0; font-size: 18px; color: #000000; font-weight: 700;">${escapeHtml(roleLabel)}</p>
                  <p style="margin: 0; font-size: 14px; color: #555555; line-height: 1.5;">${escapeHtml(roleDescription)}</p>
                </td></tr>
              </table>
            </td></tr>

            <!-- Credentials -->
            <tr><td style="padding: 0 40px 24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="background-color: #f9fafb; padding: 20px 24px; border-radius: 8px;">
                  <p style="margin: 0 0 4px 0; font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Your Login Credentials</p>
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top: 12px;">
                    <tr>
                      <td style="padding: 8px 0; font-size: 14px; color: #666; width: 80px; vertical-align: top;">Email</td>
                      <td style="padding: 8px 0; font-size: 14px; color: #000; font-weight: 600;">${escapeHtml(data.email)}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; font-size: 14px; color: #666; vertical-align: top;">Password</td>
                      <td style="padding: 8px 0; font-size: 14px; color: #000; font-family: 'Courier New', monospace; font-weight: 600; letter-spacing: 0.5px;">${escapeHtml(data.password)}</td>
                    </tr>
                  </table>
                </td></tr>
              </table>
            </td></tr>

            <!-- Security Notice -->
            <tr><td style="padding: 0 40px 32px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr><td style="background-color: #fffbeb; padding: 16px 20px; border-radius: 8px; border-left: 4px solid #f59e0b;">
                  <p style="margin: 0; font-size: 13px; color: #92400e; line-height: 1.5;">
                    <strong>Important:</strong> Please change your password after your first login. Go to <strong>Settings &rarr; My Account</strong> to update it.
                  </p>
                </td></tr>
              </table>
            </td></tr>

            <!-- CTA -->
            <tr><td style="padding: 0 40px 40px 40px; text-align: center;">
              <a href="https://inspire.usdvcapital.com/login" style="display: inline-block; background-color: #0171E2; color: #ffffff; text-decoration: none; padding: 16px 48px; border-radius: 6px; font-weight: 600; font-size: 15px;">Sign In to Inspire</a>
            </td></tr>

            <!-- Footer -->
            <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #888888;">
                <a href="https://inspire.usdvcapital.com" style="color: #0171E2; text-decoration: none;">inspire.usdvcapital.com</a>
              </p>
              <p style="margin: 0; font-size: 10px; color: #555555; letter-spacing: 2px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
            </td></tr>

          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;

  try {
    const result = await resendAllAccess!.emails.send({
      from: `Inspire by USDV Capital <inspire@inspire.usdvcapital.com>`,
      to: data.email,
      subject: `You've been invited to Inspire — USDV Capital Operations`,
      html: emailHtml,
    });
    console.log("Team invitation email sent:", result.data?.id);
  } catch (error) {
    console.error("Failed to send team invitation email:", error);
  }
}

// ─── Quick App Confirmation ──────────────────────────────────────────────────

interface QuickAppEmailData {
  id: string;
  fullName: string;
  email: string;
  loanType: string;
  propertyState: string;
  propertyValue: string;
  financingNeeded: string;
}

export async function sendQuickAppConfirmation(app: QuickAppEmailData) {
  if (!resend || !app.email) return;

  const loanTypeLabels: Record<string, string> = {
    fix_and_flip: "Fix & Flip",
    bridge: "Bridge Loan",
    ground_up: "Ground-Up Construction",
    dscr_rental: "DSCR Rental",
    not_sure: "Not Sure Yet",
  };

  try {
    const result = await resend.emails.send({
      from: `USDV Capital <${FROM_EMAIL}>`,
      replyTo: "underwriting@usdvcapital.com",
      to: app.email,
      subject: `Application Received — ${loanTypeLabels[app.loanType] || app.loanType} in ${app.propertyState}`,
      text: `Thanks, ${app.fullName.split(" ")[0]}!\n\nWe've received your application and our team is reviewing your deal now. You'll hear from us within 24 hours.\n\nLoan Type: ${loanTypeLabels[app.loanType] || app.loanType}\nProperty State: ${app.propertyState}\nProperty Value: ${app.propertyValue}\nFinancing Needed: ${app.financingNeeded}\n\nWant to speed things up? Complete our detailed pre-qualification:\nhttps://borrow.usdvcapital.com/prequal?prefill=${app.id}\n\nunderwriting@usdvcapital.com | (888) 599-USDV`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
            <tr><td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
                <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
                  <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
                  <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
                </td></tr>
                <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>
                <tr><td style="padding: 32px 40px;">
                  <h2 style="margin: 0 0 16px; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; color: #000;">Thanks, ${escapeHtml(app.fullName.split(" ")[0])}!</h2>
                  <p style="color: #333; font-size: 15px; line-height: 1.6;">We've received your application and our team is reviewing your deal now. You'll hear from us within 24 hours.</p>
                  <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 24px 0; width: 100%; background: #f8f9fa; border-radius: 8px;">
                    <tr><td style="padding: 16px;">
                      <p style="margin: 0 0 8px; color: #666; font-size: 14px;"><strong>Loan Type:</strong> ${loanTypeLabels[app.loanType] || app.loanType}</p>
                      <p style="margin: 0 0 8px; color: #666; font-size: 14px;"><strong>Property State:</strong> ${app.propertyState}</p>
                      <p style="margin: 0 0 8px; color: #666; font-size: 14px;"><strong>Property Value:</strong> ${app.propertyValue}</p>
                      <p style="margin: 0; color: #666; font-size: 14px;"><strong>Financing Needed:</strong> ${app.financingNeeded}</p>
                    </td></tr>
                  </table>
                  <p style="color: #333; font-size: 15px; line-height: 1.6;">Want to speed things up? <a href="https://borrow.usdvcapital.com/prequal?prefill=${app.id}" style="color: #0171E2; font-weight: 600;">Complete our detailed pre-qualification</a> to get a faster decision.</p>
                </td></tr>
                <tr><td style="padding: 24px 40px; background: #f8f9fa; text-align: center;">
                  <p style="margin: 0 0 4px 0; font-size: 13px; color: #888;"><a href="mailto:underwriting@usdvcapital.com" style="color: #0171E2; text-decoration: none;">underwriting@usdvcapital.com</a> | (888) 599-USDV</p>
                  <p style="margin: 0; font-size: 12px; color: #aaa;"><a href="https://borrow.usdvcapital.com" style="color: #999; text-decoration: none;">borrow.usdvcapital.com</a></p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
      `,
    });
    console.log("Quick app confirmation email sent:", result.data?.id);
  } catch (error) {
    console.error("Failed to send quick app confirmation email:", error);
  }
}

// ========================================
// Borrower Magic Link Email
// ========================================

interface MagicLinkEmailData {
  email: string;
  token: string;
  baseUrl: string;
}

export async function sendBorrowerMagicLink(data: MagicLinkEmailData) {
  const sender = resendAllAccess || resend;
  if (!sender) return;

  const verifyUrl = `${data.baseUrl}/api/borrower/auth/verify?token=${data.token}`;

  try {
    const result = await sender.emails.send({
      from: `USDV Capital <notifications@borrow.usdvcapital.com>`,
      replyTo: "underwriting@usdvcapital.com",
      to: data.email,
      subject: "Sign in to your USDV Capital applications",
      text: `Sign in to USDV Capital\n\nClick the link below to securely access your applications:\n\n${verifyUrl}\n\nThis link expires in 15 minutes. If you didn't request this, you can safely ignore this email.\n\nunderwriting@usdvcapital.com | (888) 599-USDV`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
            <tr><td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
                <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
                  <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
                  <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
                </td></tr>
                <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>
                <tr><td style="padding: 40px;">
                  <h2 style="margin: 0 0 16px; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; color: #000;">Sign In to Your Applications</h2>
                  <p style="color: #333; font-size: 15px; line-height: 1.6; margin: 0 0 24px;">Click the button below to securely access your USDV Capital loan applications.</p>
                  <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                    <tr><td style="border-radius: 6px; background-color: #0171E2;">
                      <a href="${verifyUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">Sign In</a>
                    </td></tr>
                  </table>
                  <p style="color: #888; font-size: 13px; line-height: 1.5; margin: 24px 0 0;">This link expires in 15 minutes. If you didn't request this, you can safely ignore this email.</p>
                  <p style="color: #ccc; font-size: 11px; line-height: 1.5; margin: 16px 0 0; word-break: break-all;">${verifyUrl}</p>
                </td></tr>
                <tr><td style="padding: 24px 40px; background: #f8f9fa; text-align: center;">
                  <p style="margin: 0 0 4px 0; font-size: 13px; color: #888;"><a href="mailto:underwriting@usdvcapital.com" style="color: #0171E2; text-decoration: none;">underwriting@usdvcapital.com</a> | (888) 599-USDV</p>
                  <p style="margin: 0; font-size: 12px; color: #aaa;"><a href="https://borrow.usdvcapital.com" style="color: #999; text-decoration: none;">borrow.usdvcapital.com</a></p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
      `,
    });
    console.log("Magic link email sent:", result.data?.id);
  } catch (error) {
    console.error("Failed to send magic link email:", error);
  }
}

// ─── Document Request Email ──────────────────────────────────────────────────

interface DocumentRequestEmailData {
  recipientEmail: string;
  recipientName: string;
  items: { label: string; required: boolean }[];
  personalMessage?: string;
  uploadUrl?: string;
  senderName?: string;
}

export async function sendDocumentRequest(data: DocumentRequestEmailData) {
  const sender = resendAllAccess || resend;
  if (!sender) return null;

  const itemsHtml = data.items
    .map(
      (item) =>
        `<tr><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 14px;">${item.label}</td><td style="padding: 8px 12px; border-bottom: 1px solid #eee; font-size: 12px; color: ${item.required ? "#dc2626" : "#888"};">${item.required ? "Required" : "Optional"}</td></tr>`
    )
    .join("");

  const uploadButton = data.uploadUrl
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin: 24px auto;">
        <tr><td style="border-radius: 6px; background-color: #0171E2;">
          <a href="${data.uploadUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; font-size: 16px; font-weight: 600; color: #ffffff; text-decoration: none; border-radius: 6px;">Upload Documents</a>
        </td></tr>
      </table>`
    : "";

  const messageBlock = data.personalMessage
    ? `<div style="background: #f0f7ff; border-left: 3px solid #0171E2; padding: 12px 16px; margin: 16px 0; border-radius: 0 4px 4px 0;">
        <p style="margin: 0; font-size: 13px; color: #333; font-style: italic;">"${data.personalMessage}"</p>
        ${data.senderName ? `<p style="margin: 4px 0 0; font-size: 12px; color: #888;">— ${data.senderName}</p>` : ""}
      </div>`
    : "";

  try {
    const result = await sender.emails.send({
      from: `USDV Capital <notifications@borrow.usdvcapital.com>`,
      replyTo: "underwriting@usdvcapital.com",
      to: data.recipientEmail,
      subject: "Documents Needed — USDV Capital Loan Application",
      text: `Hi ${data.recipientName},\n\nWe need the following documents to continue processing your loan:\n\n${data.items.map((i) => `- ${i.label}${i.required ? " (Required)" : ""}`).join("\n")}\n\n${data.personalMessage ? `Note from your loan officer: ${data.personalMessage}\n\n` : ""}${data.uploadUrl ? `Upload your documents here: ${data.uploadUrl}\n\n` : ""}Questions? Contact underwriting@usdvcapital.com or (888) 599-USDV`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5;">
            <tr><td align="center" style="padding: 40px 20px;">
              <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.07);">
                <tr><td style="background-color: #000000; padding: 32px 40px; text-align: center;">
                  <img src="https://borrow.usdvcapital.com/assets/usdv-logo-white.png" alt="USDV Capital" style="height: 45px; width: auto; margin-bottom: 12px;" />
                  <p style="margin: 0; font-size: 10px; color: #888888; letter-spacing: 3px; text-transform: uppercase;">INSTITUTIONAL QUALITY. INDIVIDUAL ACCESS.</p>
                </td></tr>
                <tr><td style="background-color: #0171E2; height: 4px;"></td></tr>
                <tr><td style="padding: 40px;">
                  <h2 style="margin: 0 0 16px; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; color: #000;">Documents Needed</h2>
                  <p style="color: #333; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">Hi ${data.recipientName},</p>
                  <p style="color: #333; font-size: 15px; line-height: 1.6; margin: 0 0 20px;">We're making progress on your loan application and need the following documents to continue:</p>
                  ${messageBlock}
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #eee; border-radius: 4px; margin: 20px 0;">
                    <tr style="background: #f8f9fa;"><th style="padding: 8px 12px; text-align: left; font-size: 12px; color: #666; font-weight: 600;">Document</th><th style="padding: 8px 12px; text-align: left; font-size: 12px; color: #666; font-weight: 600;">Status</th></tr>
                    ${itemsHtml}
                  </table>
                  ${uploadButton}
                  <p style="color: #888; font-size: 13px; line-height: 1.5; margin: 24px 0 0;">You can also reply to this email with documents attached, or email them to <a href="mailto:underwriting@usdvcapital.com" style="color: #0171E2;">underwriting@usdvcapital.com</a>.</p>
                </td></tr>
                <tr><td style="padding: 24px 40px; background: #f8f9fa; text-align: center;">
                  <p style="margin: 0 0 4px 0; font-size: 13px; color: #888;"><a href="mailto:underwriting@usdvcapital.com" style="color: #0171E2; text-decoration: none;">underwriting@usdvcapital.com</a> | (888) 599-USDV</p>
                  <p style="margin: 0; font-size: 12px; color: #aaa;"><a href="https://borrow.usdvcapital.com" style="color: #999; text-decoration: none;">borrow.usdvcapital.com</a></p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
      `,
    });
    console.log("Document request email sent:", result.data?.id);
    return result.data?.id || null;
  } catch (error) {
    console.error("Failed to send document request email:", error);
    return null;
  }
}
