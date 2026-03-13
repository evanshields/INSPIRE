# USDV Capital — Markets Hub (markets.usdvcapital.com)

## What This App Is

This is the **SEO & Market Intelligence Hub** for USDV Capital — a real estate lending company. It is **NOT** the lending application itself. It's a marketing and lead generation website designed to:

1. **Capture organic search traffic** through hundreds of location-specific landing pages (State -> County -> City -> Neighborhood)
2. **Educate real estate investors** about local markets, lending products, and investment strategies
3. **Nurture prospects** using the StoryBrand framework and a Value Ladder (free guides -> quick quote -> full application)
4. **Funnel qualified leads** to the actual lending application at `borrow.usdvcapital.com`

**Important**: USDV Capital is a **private commercial lender** (NOT NMLS licensed, NOT a consumer lender). They provide business-purpose loans to real estate investors only.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | React + TypeScript | React 19, TS 5.6 |
| **Build Tool** | Vite | 7.x |
| **Routing** | Wouter | 3.3.5 |
| **Styling** | Tailwind CSS v4 + Radix UI | 4.1.x |
| **State Management** | TanStack Query (React Query) | 5.x |
| **Backend** | Express.js (Node.js) | 4.21 |
| **ORM** | Drizzle ORM | 0.39 |
| **Database** | PostgreSQL (Neon serverless) | -- |
| **Validation** | Zod + drizzle-zod | 3.25 |
| **Hosting** | Replit | -- |

**Module type**: ESM (`"type": "module"`)

---

## Brand Guidelines

- **Primary color**: `#0171E2` (blue) — HSL: `211 98% 45%`
- **Black**: `#000000` (backgrounds, text)
- **White**: `#FFFFFF`
- **Heading font**: Playfair Display (serif)
- **Body font**: Inter (sans-serif)
- **Button style**: Pill-shaped (`rounded-full`), blue or white/outline only — NO black buttons
- **Theme**: Light mode only (no dark mode)
- **Phone**: 888.599.8738
- **HQ**: Aventura, FL
- **Value Props**: "28-Day Guarantee", "Term Sheet in 48 Hours", "$150K-$10M Loans"
- **Tagline**: "Institutional Quality. Individual Access."

---

## Project Structure

```
.
├── client/                     # Frontend (Vite + React)
│   ├── public/                 # Static assets (favicons, OG images)
│   └── src/
│       ├── components/         # 47 feature components + ui/ primitives
│       │   └── ui/             # 55 Radix-based atomic UI components
│       ├── data/
│       │   ├── locationSchema.ts    # LocationDataV2 interface (the blueprint)
│       │   └── locationsData/       # Location content engine
│       │       ├── index.ts         # Registry aggregating all states
│       │       ├── shared.ts        # Default lending products, compliance, funding process
│       │       └── states/          # Per-state location data files
│       │           ├── florida.ts   # FL: state + Broward county + Fort Lauderdale + Rio Vista
│       │           ├── texas.ts     # TX: state + Harris county + Houston
│       │           ├── newyork.ts   # NY: state + Kings county + Brooklyn
│       │           └── georgia.ts   # GA: state + Fulton county + Atlanta
│       ├── hooks/              # use-toast, use-mobile
│       ├── lib/                # queryClient, utility functions
│       ├── pages/              # 26 page components
│       ├── App.tsx             # Router config (wouter Switch)
│       ├── index.css           # Global styles, CSS variables, Tailwind
│       └── main.tsx            # Vite entry point
├── server/
│   ├── app.ts                  # Express app setup + error handling
│   ├── index-dev.ts            # Dev entry (Vite middleware + HMR)
│   ├── index-prod.ts           # Prod entry (serves dist/public)
│   ├── routes.ts               # API route definitions
│   └── storage.ts              # IStorage interface + MemStorage implementation
├── shared/
│   └── schema.ts               # Drizzle ORM schemas (users, term_sheet_requests, blog_posts, faqs, funded_deals)
├── vite.config.ts              # Vite config with path aliases (@/, @shared/, @assets/)
├── drizzle.config.ts           # DB migration config
├── tsconfig.json               # TS config with path aliases
└── package.json                # Dependencies and scripts
```

---

## Path Aliases

- `@/` -> `client/src/`
- `@shared/` -> `shared/`
- `@assets/` -> `attached_assets/`

---

## Database Schema (shared/schema.ts)

Five tables defined with Drizzle ORM:

1. **`users`** — `id` (UUID), `username` (unique), `password`
2. **`term_sheet_requests`** — Lead capture: contact info (firstName, lastName, email, phone) + investor details (investorType, experience) + property details (propertyType, propertyAddress, propertyCity, propertyState, purchasePrice, rehabBudget, afterRepairValue) + loan requirements (loanType, loanAmount, timeline, additionalNotes) + `createdAt`
3. **`blog_posts`** — CMS: `slug` (unique), title, excerpt, content, author, category, `tags` (text array), imageUrl, published flag, publishedAt, createdAt, updatedAt
4. **`faqs`** — question, answer, category, order, published flag
5. **`funded_deals`** — title, propertyType, loanType, loanAmount, city, state, stateSlug, latitude, longitude, closingDays, outcome, fundedAt

Each table has corresponding Zod insert schemas and TypeScript types exported.

**Current state**: Database schema is defined but the app uses **in-memory storage** (`MemStorage` class with Maps). The storage interface (`IStorage`) is designed for easy swap to PostgreSQL via Drizzle.

---

## Storage Interface (server/storage.ts)

```typescript
export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  createTermSheetRequest(request: InsertTermSheetRequest): Promise<TermSheetRequest>;
  getTermSheetRequests(): Promise<TermSheetRequest[]>;

  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  getBlogPosts(published?: boolean): Promise<BlogPost[]>;
  getBlogPostBySlug(slug: string): Promise<BlogPost | undefined>;

  createFaq(faq: InsertFaq): Promise<Faq>;
  getFaqs(category?: string): Promise<Faq[]>;

  createFundedDeal(deal: InsertFundedDeal): Promise<FundedDeal>;
  getFundedDeals(): Promise<FundedDeal[]>;
}
```

Currently implemented as `MemStorage` (in-memory Maps). Ready for PostgreSQL swap.

---

## API Routes (server/routes.ts)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/api/term-sheet-requests` | Create a lead (validated with Zod) |
| `GET` | `/api/term-sheet-requests` | List all leads |
| `GET` | `/api/blog-posts` | List blog posts (optional `?published=true` filter) |
| `GET` | `/api/blog-posts/:slug` | Get single blog post by slug |
| `GET` | `/api/faqs` | List FAQs (optional `?category=` filter) |
| `GET` | `/api/funded-deals` | List funded deals |

---

## Routing (26 static pages + dynamic location pages)

### Static Pages

| Path | Component | Description |
|------|-----------|-------------|
| `/` | `Home` | Main landing page |
| `/states` | `States` | Overview of lending locations |
| `/programs` | `Programs` | Loan product details (DSCR, Fix & Flip, etc.) |
| `/about` | `About` | Company information |
| `/team` | `Team` | Leadership and team members |
| `/contact` | `Contact` | Contact form and info |
| `/calculators` | `Calculators` | Financial tools (ROI, DSCR) |
| `/get-quote` | `GetQuote` | Quote request lead form |
| `/blog` | `Blog` | Article listing page |
| `/blog/:slug` | `BlogPost` | Individual blog article |
| `/glossary` | `Glossary` | Real estate lending terms |
| `/guides` | `Guides` | Investor educational content |
| `/faq` | `FAQ` | Frequently Asked Questions |
| `/resources` | `Resources` | Resource library |
| `/events` | `Events` | Webinars and event listings |
| `/case-studies` | `CaseStudies` | Success stories listing |
| `/case-studies/:id` | `CaseStudy` | Detailed project case study |
| `/rates` | `Rates` | Current interest rates |
| `/apply` | `Apply` | Application landing page |
| `/dashboard` | `Dashboard` | User/Investor dashboard |
| `/sitemap` | `Sitemap` | Visual site map |
| `/privacy` | `PrivacyPolicy` | Legal privacy terms |
| `/terms` | `Terms` | Terms of service |

### Dynamic Location Routes (all use `LocationPageV2.tsx`)

- `/:state` — e.g., `/florida`
- `/:state/:county` — e.g., `/florida/broward`
- `/:state/:county/:city` — e.g., `/florida/broward/fortlauderdale`
- `/:state/:county/:city/:town` — e.g., `/florida/broward/fortlauderdale/riovista`

---

## Location Page System (the SEO engine)

The `LocationDataV2` interface (in `client/src/data/locationSchema.ts`) defines every location page's data structure:

### LocationDataV2 Fields

- **id** / **type** (`"state" | "county" | "city" | "town"`) / **name** / **slug** / **state** / **stateCode** / **city** / **county**
- **seo**: title, metaDescription, h1, primaryKeywords[], secondaryKeywords[]
- **audience**: Boolean flags for builders, developers, rehabbers, landlordsLongTerm, landlordsShortTerm, smallMultifamilyInvestors
- **modules**: Boolean flags controlling which sections show (showPermitting, showSTRRules, showNews, showInvestorGuide, showLendingProducts, showNearbyLocations, showNeighborhoods)
- **hero**: headline, subheadline, heroImage, primaryCta, secondaryCtas[], trustBadges[]
- **locationSummary**: tagline, highlights[], dataPoints (population, medianHomeValue, medianRent, avgCapRateRange)
- **neighborhoods**: Array of {name, slug, summary}
- **marketInsights**: overview, fixAndFlip, rentalLongTerm, rentalShortTerm, smallMultifamily, trendBullets[]
- **permittingAndCodes**: Adapts by location type (StatePermitting | CountyPermitting | CityPermitting) — building department links, contractor licensing, property tax portals, STR regulations
- **lendingProducts**: Array of loan products with id, name, shortDescription, typicalUseCases[], keyTermsSummary, ctaLabel, ctaUrl
- **fundingProcess**: headline + steps[] (step number, title, description)
- **investorGuide**: enabled flag, title, description, fileUrl, fileType
- **nearby**: topCounties[], topCities[], topNeighborhoods[], nearbyNeighborhoods[], nearbyCities[], internalLinks[]
- **faq**: Array of {question, answer}
- **compliance**: disclaimer, licensingNotices[], nmlsId, additionalNotices[]
- **lastUpdated**: Date string

### Current Location Coverage

- **Florida**: State-level + Broward County + Fort Lauderdale (city) + Rio Vista (neighborhood)
- **Texas**: State-level + Harris County + Houston
- **New York**: State-level + Kings County + Brooklyn
- **Georgia**: State-level + Fulton County + Atlanta

### Shared Defaults (client/src/data/locationsData/shared.ts)

Lending products, compliance text, and funding process steps are centralized and reused across all locations:

- **4 Lending Products**: Fix & Flip, DSCR & Rental, New Construction, Bridge & Transitional
- **4-Step Funding Process**: Submit -> Underwriting -> Closing -> Execute
- **Standard Compliance**: Private lender disclaimer, no NMLS, business-purpose only

---

## StoryBrand + Value Ladder Implementation

The location pages (`LocationPageV2.tsx`) implement:

1. **StoryBrand Problem Section** (`data-testid="section-storybrand-problem"`) — External, internal, and philosophical problems investors face
2. **USDV as Guide** — Positioning with empathy + authority
3. **Local Social Proof** (`data-testid="section-local-social-proof"`) — Memoized stats using seeded hash (stable across renders, won't re-roll)
4. **Lead Magnet** (`data-testid="section-lead-magnet"`) — Free investor guide download (email capture) with success state
5. **Tripwire CTA** (`data-testid="section-tripwire-cta"`) — Quick Quote form (low-commitment conversion) with success state
6. **Main CTA** — All primary CTAs redirect to `borrow.usdvcapital.com`

---

## Key Components

### Interactive Tools
- `DSCRCalculator.tsx` — Debt Service Coverage Ratio calculator
- `ROICalculator.tsx` — Return on Investment calculator
- `RateQuoteGenerator.tsx` — Customized rate quotes
- `PreQualWizard.tsx` — Multi-step pre-qualification form
- `EligibilityQuiz.tsx` — Quick eligibility check
- `RateComparisonSlider.tsx` — Compare loan rates/terms
- `PropertyTypeSelector.tsx` — Property type selection for loan options

### Engagement
- `InteractiveMap.tsx` — Map of lending states
- `FaqBot.tsx` — Automated FAQ chat interface
- `LiveChatWidget.tsx` — Real-time chat (bottom-right corner, single instance)
- `LiveNotifications.tsx` — Toast-style funding notifications
- `ExitIntentPopup.tsx` — Exit-intent lead capture modal
- `EmailCaptureModal.tsx` — Email collection popup
- `AccessibilityPanel.tsx` — Font size, contrast, motion settings

### Content Sections
- `Hero.tsx` — Landing page hero with CTA
- `HomePageSections.tsx` — StatsSection, WhyChooseUsSection, SuccessStoriesSection, ProcessSection, TestimonialsSection, MarketsPreviewSection
- `LoanProducts.tsx` — Loan program display
- `LoanTimeline.tsx` — Application-to-closing visual timeline
- `SuccessStoriesCarousel.tsx` — Completed project showcase
- `AudienceGrid.tsx` — Persona targeting (Fix & Flippers, Landlords, Builders)
- `PressSection.tsx` — Media mentions
- `WebinarSection.tsx` — Event promotion
- `RateSheetDownload.tsx` — Rate sheet download

### State-Specific
- `FloridaSection.tsx`, `GeorgiaSection.tsx`, `NewYorkSection.tsx`, `TexasSection.tsx`

### Layout
- `Footer.tsx` — Full footer with ecosystem links, legal, newsletter
- `Navbar` (exported from `Home.tsx`) — Sticky nav, transparent on home, solid elsewhere
- `ScrollToTop.tsx` — Scroll reset on route change
- `SEOSection.tsx` — SEO metadata injection

### UI Primitives (client/src/components/ui/)
55 Radix-based atomic components including: accordion, alert, avatar, badge, breadcrumb, button, calendar, card, carousel, chart, checkbox, command, dialog, drawer, dropdown-menu, form, hover-card, input, label, navigation-menu, pagination, popover, progress, radio-group, scroll-area, select, separator, sheet, sidebar, skeleton, slider, sonner, spinner, switch, table, tabs, textarea, toast, toggle, tooltip

---

## USDV Ecosystem Links

- **Main site**: usdvcapital.com
- **Lending app**: borrow.usdvcapital.com
- **Investor portal**: invest.usdvcapital.com
- **Partner/Ambassador portal**: partner.usdvcapital.com
- **This app (Markets Hub)**: markets.usdvcapital.com

---

## Build & Run Commands

```bash
npm run dev          # Development (Vite HMR + Express on port 5000)
npm run build        # Production build (Vite + esbuild -> dist/)
npm run start        # Serve production build
npm run check        # TypeScript type check
npm run db:push      # Push Drizzle schema to database
```

---

## Express Server Configuration

- **Body parsing**: `express.json` with raw body capture (for webhooks), `express.urlencoded`
- **Logging**: Custom request logger (method, path, status, response time, body snippet)
- **Error handling**: Centralized error handler returning JSON
- **Dev mode**: Vite middleware with HMR
- **Prod mode**: Static file serving from `dist/public`
- **Port**: `process.env.PORT` (default 5000)

---

## Key Dependencies

### Frontend
- `react` / `react-dom` 19.2
- `wouter` 3.3.5 (routing)
- `@tanstack/react-query` 5.x (server state)
- `tailwindcss` 4.x + `@tailwindcss/vite` (styling)
- `@radix-ui/*` (comprehensive set of accessible UI primitives)
- `lucide-react` 0.545 (icons)
- `embla-carousel-react` + `embla-carousel-autoplay` (carousels)
- `recharts` 2.x (charts)
- `react-hook-form` + `@hookform/resolvers` (forms)
- `framer-motion` 12.x (animations)
- `sonner` 2.x (toast notifications)
- `cmdk` 1.x (command palette)
- `class-variance-authority` + `clsx` + `tailwind-merge` (className utilities)
- `date-fns` 3.x (date formatting)
- `zod` 3.25 (validation)

### Backend
- `express` 4.21 (HTTP server)
- `drizzle-orm` 0.39 + `drizzle-zod` 0.7 (ORM + validation)
- `@neondatabase/serverless` 0.10 (PostgreSQL driver)
- `express-session` + `connect-pg-simple` / `memorystore` (sessions)
- `passport` + `passport-local` (auth - configured but minimal use)

### Dev Tools
- `vite` 7.x (bundler)
- `typescript` 5.6.3
- `tsx` 4.x (TypeScript execution)
- `esbuild` 0.25 (backend bundling)
- `drizzle-kit` 0.31 (migrations)
- Replit-specific: `@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`

---

## Known Quirks / Important Notes

- **ExitIntentPopup** can block pointer events in automated testing
- All `h1-h6` elements inherit `text-primary` from base CSS — must explicitly add `text-white` when inside dark backgrounds
- Font loading uses Google Fonts CDN (Inter + Playfair Display)
- Custom Vite plugin (`vite-plugin-meta-images.ts`) dynamically updates OpenGraph meta tags for Replit deployments
- The `Navbar` component is currently exported from `Home.tsx`, not a standalone file
- Navigation is sticky with solid variant for all pages except home (transparent on home)
- Local social proof stats use `useMemo` + seeded hash to prevent re-rolling on re-renders
- Lead magnet and tripwire forms have success states built in
- All primary CTAs funnel to external domain: `borrow.usdvcapital.com`
- "28-Day Guarantee" is the main promise; "most deals fund in 7-10 days" is the speed descriptor in WhyChooseUs
- Button colors are limited to blue (accent `#0171E2`) or white/outline only — no black buttons
- Single chat widget instance only (bottom right `LiveChatWidget`)
