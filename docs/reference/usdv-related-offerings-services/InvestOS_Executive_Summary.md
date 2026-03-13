# InvestOS — Executive Business Summary

## Company Overview

InvestOS is a white-label investment infrastructure platform built for fund managers and investment companies raising capital between $1M and $50M. The platform replaces the traditional "build vs. marketplace" dilemma by providing turnkey, branded investment portals that launch in 48 hours — not months — at a flat monthly fee with zero success fees.

**Founder & CEO**: Todd Billings, USDV Capital
- 8 funds raised personally
- $1.3B+ in assets transacted
- Built InvestOS to solve his own capital-raising pain points

---

## The Problem

Fund managers face three bad options when raising capital:

1. **Build Custom Infrastructure**: $500K+ development cost, 12+ months to launch, ongoing engineering maintenance
2. **Use a Marketplace** (Wefunder, Republic): Pay 6–8% of every dollar raised permanently, lose ownership of investor relationships, brand dilution
3. **Use Enterprise White-Label** (DealMaker): $10K+ setup, $2K/month, 4–8 week launch timelines, 2–4.5% transaction fees on top

All three options either cost too much, take too long, or surrender control of the most valuable asset — the investor relationship.

---

## The InvestOS Solution

InvestOS gives fund managers everything they need to run a compliant capital raise under their own brand:

- **48-hour launch** from signup to live offering
- **100% white-label** — investor sees the fund's brand, not InvestOS
- **0% success fees, 0% transaction fees, 0% per-investor fees**
- **Flat, predictable pricing** — no surprises as the raise scales
- **Own 100% of investor relationships** — no marketplace intermediary

---

## Supported Compliance Regimes

- Regulation D 506(b) — Private offerings to accredited investors (no general solicitation)
- Regulation D 506(c) — General solicitation permitted with verified accreditation
- Regulation A+ — Mini-IPO for both accredited and non-accredited investors (up to $75M)

**Important**: InvestOS does NOT support Regulation CF (Crowdfunding). InvestOS is not a registered broker-dealer.

---

## Platform Capabilities

| Capability | Description |
|---|---|
| Branded Investment Portals | Fully customizable checkout experience with org's logo, colors, and branding |
| Multi-Step Investor Checkout | Guided wizard: tier selection, investor details, accreditation, review & e-sign |
| Electronic Signatures | Typed-name e-signatures with IP capture and timestamp for legal compliance |
| Investment Tier Management | Configurable share classes with min/max amounts, capacity limits, and perks |
| Admin Dashboard | Orders, offerings, investors, and settings management in one place |
| Order Lifecycle Tracking | Full pipeline: pending → signed → countersigned → paid → completed |
| Multi-Tenant Architecture | Each client gets isolated data, branding, and configuration |
| Mercury Bank Integration | Payment processing infrastructure (ACH/wire) via Mercury Banking API |
| Accreditation Verification | Self-certification flow with fields for third-party verification integration |
| Embeddable Invest Button | Widget that fund managers can embed on their own websites (planned) |

---

## Revenue Model

### Primary Plans
| Plan | Price | Notes |
|---|---|---|
| Active Raising | $499/month | While actively raising capital |
| Annual Prepay | $5,990/year | Save ~$1,500/year, setup fee waived |
| Hibernation Mode | $99/month | Between raises — maintain investor access, send updates |

### One-Time Fees
| Fee | Amount | Notes |
|---|---|---|
| Platform Setup | $1,500 | Basic config + branding (waived with annual prepay) |
| Payment Plan Option | $500/mo × 3 | Alternative to lump sum |

### Add-On Services
| Service | Price |
|---|---|
| Premium Support | $500/month |
| White-Glove Onboarding | $2,500 one-time (free with annual) |
| Compliance Consulting | $250/hour |
| Marketing Services | $5,000–$25,000 |
| Custom Development | $10,000–$50,000 |

---

## Competitive Positioning

### Cost Comparison (Example: $5M raise over 6 months)

| Platform | Total Cost | You Own Investors? | Launch Time |
|---|---|---|---|
| **InvestOS** | **$4,494** | **Yes** | **48 hours** |
| DealMaker | ~$122,000 | Yes | 4–8 weeks |
| Wefunder | ~$396,000 | No | 4–8 weeks |
| Republic | ~$350,000 | No | 4–8 weeks |

### Cost Formulas
- **InvestOS**: $1,500 setup + ($499 x months)
- **DealMaker**: $10K setup + ($2K x months) + 2–4.5% of raise + per-investor fees
- **Wefunder**: 7.9% of raise + annual fee (0.5%, max $1K)
- **Republic**: 6–8% of raise

---

## Target Customers

1. **Emerging Fund Managers** — First-time fund managers launching 506(b) or 506(c) offerings who need professional infrastructure without enterprise budgets
2. **Real Estate Syndicators** — Sponsors raising capital for specific deals or funds, often doing multiple raises per year
3. **Growth-Stage Funds** — Established managers who want to own their investor relationships instead of paying marketplace fees on every raise
4. **Reg A+ Issuers** — Companies running mini-IPOs that need compliant checkout flows for both accredited and non-accredited investors

### Ideal Customer Profile
- Raising $1M–$50M per offering
- Wants to present like a $100M fund
- Values owning investor relationships
- Does or plans to do multiple raises
- Doesn't have $500K+ for custom tech
- Doesn't want to pay 6–8% per raise forever

---

## Business Lines & Stakeholders

InvestOS interacts with three primary stakeholder groups:

### 1. Fund Managers (Clients)
- Pay for the platform
- Configure branded portals
- Manage offerings and investor pipeline
- Countersign subscription agreements
- Track capital raised and order status

### 2. Investors (End Users)
- Discover offerings through fund manager's branded portal
- Complete investment checkout (select tier, provide details, accreditation, sign)
- Receive electronic subscription agreements
- Make payments via Mercury Bank (ACH/wire)

### 3. Partners / Ambassadors (Planned)
- Referral network for new fund manager clients
- Commission or fee-sharing arrangements
- Co-branded or white-label distribution

---

## Current Product Status

### Live & Functional
- Full marketing website with pricing, comparisons, and CTAs
- Investor checkout flow (4-step wizard with e-signatures)
- Admin dashboard (orders, offerings, investors, settings)
- PostgreSQL database with complete schema
- RESTful API for all CRUD operations
- Multi-tenant data isolation
- Demo tenant with seed data (Summit Ventures)

### In Development / Planned
- User authentication and login flows
- Role-based access control (fund_admin, investor_relations, compliance, read_only)
- Mercury Bank payment processing integration
- Subscription agreement PDF generation
- Email notifications (order confirmations, countersign requests)
- Embeddable "Invest Button" widget
- Investor portal (post-investment dashboard)
- Multi-organization admin support
- File uploads (logos, PPM documents)
- Audit trail and activity logging
- Partner/Ambassador management system
- Webhook system for external integrations

---

## Key Metrics to Track

- **ARR** (Annual Recurring Revenue) — from monthly and annual subscriptions
- **Active Tenants** — number of organizations with active offerings
- **Capital Facilitated** — total dollars raised through the platform
- **Conversion Rate** — investor checkout starts vs. completed orders
- **Time to Launch** — average hours from signup to live offering
- **Churn Rate** — monthly client retention (hibernation vs. cancellation)
- **Revenue per Tenant** — base subscription + add-on services

---

## Strategic Moat

1. **Price Transparency**: Flat fees while competitors take percentage cuts that scale with success
2. **Speed**: 48-hour launch vs. weeks or months
3. **Relationship Ownership**: Fund managers keep 100% of investor data and relationships
4. **Founder Credibility**: Built by someone who has personally raised through 8 funds ($1.3B+)
5. **Hibernation Model**: Clients stay on platform between raises at $99/mo instead of churning, creating sticky recurring revenue
