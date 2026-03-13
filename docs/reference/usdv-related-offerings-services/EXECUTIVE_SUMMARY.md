# RealEstateCFO.ai — Executive Business Summary

## Company Overview

**RealEstateCFO.ai** is a technology-driven real estate finance platform that replaces traditional mortgage brokers for investment property investors. The platform combines portfolio management, loan brokerage, and financial analytics into a single subscription-based product backed by **USDV Capital** ($1.3B+ in institutional capital).

The brand operates under the **NEXUS** identity — representing the convergence of **Technology + Community + Capital** — positioning it as the central hub where serious real estate investors manage, finance, and grow their portfolios.

---

## The Problem We Solve

Real estate investors working with traditional mortgage brokers face:

- **Origination fees of 1.5–2.0%** on every loan — often $15,000–$30,000+ per deal
- **Junk fees** (processing, underwriting, admin) adding thousands more per transaction
- **No centralized system** to track portfolio performance, equity, and cash flow across properties
- **Fragmented financing process** with no visibility into competitive rates or lender options

---

## Our Solution

A subscription platform that gives investors:

1. **Portfolio Management** — Track every property's value, equity, rent, expenses, and mortgage in one place
2. **Lender Marketplace** — Submit loan applications once, receive competitive quotes from multiple lenders
3. **Financial Analytics** — Institutional-grade metrics: Cap Rate, IRR, Cash-on-Cash, Sharpe Ratio, Value at Risk
4. **Document Management** — Centralized storage for all property and loan documents
5. **Deal Economics** — Platform negotiates better terms, passing savings directly to the client

---

## Business Model

### Pricing

| Component | Amount |
|---|---|
| CORE Subscription | $2,497/month |
| Transaction Fee (1–2 deals/month) | $3,497/deal |
| Transaction Fee (3–5 deals/month) | $2,497/deal |
| Transaction Fee (6+ deals/month) | $1,497/deal |

### Revenue Sources
- **Recurring subscription fees** from borrower clients
- **Transaction fees** per closed loan deal
- **Future**: lender marketplace fees, ambassador referral commissions

### Client ROI
At the lowest volume tier, a client closing 2 deals/month at $1M avg loan saves approximately **$20,000–$40,000/month** in broker fees versus traditional channels — making the $2,497 subscription a straightforward ROI-positive decision.

---

## Target Market

**Primary**: Active real estate investors with 5+ properties and 2+ financing transactions per year

**Profile characteristics:**
- Portfolio value: $1M–$50M+
- Transaction cadence: 1–10 deals/month
- Property types: Single family, multi-family, commercial
- Financing needs: Bridge loans, fix-and-flip, DSCR rental loans, ground-up construction

**Secondary** (future): Real estate syndicators, fund managers, and institutional investors

---

## Current Platform State

### Live Features
- **Borrower Portal**: Full portfolio management with property CRUD, bulk CSV import, and real-time financial tracking
- **Loan Applications**: Multi-step application flow supporting 4 loan types (Bridge, Fix & Flip, DSCR, Ground-Up Construction)
- **Analytics Dashboard**: Cap rate, IRR, Cash-on-Cash, Sharpe Ratio, VaR, and benchmark comparisons
- **Document System**: Upload and manage deal documents per property and application
- **Lender Portal**: Quote submission and lead management for lenders
- **Admin Portal**: Full client management, impersonation ("View as Client"), and onboarding tools
- **Light/Dark Mode**: Full theme support with system preference detection
- **ROI Calculator**: Public-facing tool at `/roi-calculator` to demonstrate savings to prospects

### Current Clients
| Client | Portfolio | Status |
|---|---|---|
| Marcus Johnson | 12 properties, ~$5.8M | Demo / Sales account |
| Juan Sanchez | 13 properties, ~$12.8M | First paying client |

### Platform Administration
- Todd Billings (Platform Owner/Admin) manages all client accounts
- Admin tools include client impersonation, property backfill, and bulk onboarding via CSV

---

## Autonomous Agentic System Vision

RealEstateCFO.ai is the **borrower component** of a larger autonomous agentic business system being built to manage all three business lines:

| Business Line | Platform Component | Status |
|---|---|---|
| **Borrowers** | RealEstateCFO.ai (this app) | Active |
| **Investors** | Investor Portal (separate app) | Planned |
| **Partners/Ambassadors** | Ambassador Portal (separate app) | Planned |

The long-term vision is a fully integrated system where AI agents handle client onboarding, deal analysis, lender matching, and relationship management across all three portals with minimal human intervention.

---

## Technology Foundation

- **Frontend**: React 18 + TypeScript (mobile-first, PWA-capable)
- **Backend**: Node.js + Express + PostgreSQL (Neon serverless)
- **Infrastructure**: Hosted on Replit, Google Cloud Storage for documents
- **Security**: JWT authentication, role-based access control, multi-tenant data isolation
- **Analytics Engine**: Custom-built financial calculations (IRR, Sharpe, VaR)

---

## Near-Term Priorities

1. **Email delivery** — Automated client invitations and password reset flows
2. **Stripe integration** — Subscription billing and transaction fee collection
3. **Real lender integrations** — Live rate feeds and automated quote matching
4. **Investor portal** — Separate platform for the LP/investor business line
5. **Ambassador portal** — Referral tracking and commission management for partners
6. **Mobile app** — Native iOS/Android experience (PWA foundation already in place)

---

## Competitive Positioning

| Feature | Traditional Broker | Generic Software | RealEstateCFO.ai |
|---|---|---|---|
| Portfolio tracking | No | Partial | Yes |
| Loan brokerage | Yes | No | Yes |
| Institutional analytics | No | No | Yes |
| Multi-lender marketplace | No | No | Yes |
| Subscription model | No | Yes | Yes |
| Fee savings | No | No | Yes (1.5–2.0%) |

---

*This document reflects the platform state as of March 2026.*
