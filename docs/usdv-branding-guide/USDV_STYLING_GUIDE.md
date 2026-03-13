# USDV Capital Borrower Portal - Styling & Branding Guide

## Brand Identity

### Brand Colors
- **Primary Blue**: `#0171E2` (used for CTAs, active states, links, icons)
- **Primary Blue Hover**: `#0160c0` (darker shade for button hover)
- **Black**: `#000000` (headers, navigation bars)
- **White**: `#FFFFFF` (backgrounds, text on dark surfaces)

### Brand Contact Info
- Phone: (833) 990-USDV
- Email: underwriting@usdvcapital.com
- Website: borrow.usdvcapital.com

---

## Typography

### Font Families
Load from Google Fonts:
```html
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
```

- **Headings**: `Playfair Display` (serif) - used for page titles, section headers, step titles
- **Body / UI**: `Inter` (sans-serif) - used for labels, descriptions, inputs, buttons
- **Signature fields**: `Georgia, serif` with italic style

### Font Usage Patterns
```css
/* Page titles (e.g., "Get Pre-Qualified", "Thanks, Test!") */
font-family: 'Playfair Display', Georgia, serif;
font-weight: 400; /* normal, not bold */
font-size: 1.875rem; /* text-3xl, or 2.25rem/text-4xl on md+ screens */

/* Section card headers (e.g., "Contact Info", "Loan Details") */
font-family: 'Playfair Display', Georgia, serif;
font-weight: 400;
font-size: 1.25rem; /* text-xl */

/* Step question titles in Quick App (e.g., "What type of loan...") */
font-family: 'Playfair Display', Georgia, serif;
font-weight: 400;
font-size: 1.5rem; /* text-2xl, or 1.875rem/text-3xl on md+ */

/* Body text, labels, descriptions */
font-family: Inter, system-ui, -apple-system, sans-serif;
font-size: 0.875rem; /* text-sm for labels and descriptions */
font-size: 0.75rem; /* text-xs for minor hints */

/* Electronic signature field */
font-family: Georgia, serif;
font-style: italic;
font-size: 1.125rem; /* text-lg */
```

---

## Color System (CSS Variables)

### Light Mode (`:root`)
```css
:root {
  --background: 0 0% 100%;           /* white */
  --foreground: 0 0% 9%;             /* near-black text */
  --border: 220 13% 91%;             /* very light gray borders */
  --card: 0 0% 98%;                  /* slightly off-white card bg */
  --card-foreground: 0 0% 9%;
  --primary: 210 99% 45%;            /* #0171E2 blue */
  --primary-foreground: 210 99% 98%; /* white text on blue */
  --secondary: 220 13% 88%;
  --secondary-foreground: 220 13% 15%;
  --muted: 220 13% 91%;
  --muted-foreground: 220 13% 35%;   /* gray text for descriptions */
  --accent: 220 10% 93%;
  --accent-foreground: 220 10% 15%;
  --destructive: 0 84% 45%;          /* red */
  --destructive-foreground: 0 84% 98%;
  --input: 220 13% 75%;
  --ring: 210 99% 45%;               /* focus ring = primary blue */
  --radius: 0.5rem;
}
```

All CSS color variables use `H S% L%` format (space-separated, NOT wrapped in `hsl()`). Reference them as `hsl(var(--variable-name))` in your CSS.

---

## Layout Patterns

### 1. Quick Application (`/apply`) - Typeform Style
```
[Black header with logo]
[Progress bar - thin, primary blue fill]
[Centered content area, max-width: 32rem (max-w-lg)]
  - Step counter: "Step X of 7" (text-xs, text-muted-foreground, centered)
  - Question title: Playfair Display, text-2xl md:text-3xl, centered
  - Card-style selection buttons OR input fields
  - Next/Previous buttons at bottom
```
- Background: `bg-background` (white)
- Header: `bg-black` with white logo
- Progress bar: `h-1.5 bg-primary` width calculated by step percentage
- Card selections: `border-2 rounded-md p-4`, selected = `border-primary bg-primary/5`, unselected = `border-border`
- Animations: Framer Motion slide transitions (300ms ease-in-out)

### 2. Pre-Qualification (`/prequal`) - Wizard with Step Icons
```
[White header with logo + nav links (Home, Consultation)]
[Page title: "Get Pre-Qualified" - Playfair Display, centered]
[Subtitle: gray text]
[Step progress bar with circular icons connected by lines]
[Card with form fields]
[Previous / Next buttons]
```
- Background: white with light gray (`bg-gray-50` page bg on some views)
- Container: `max-w-4xl mx-auto`
- Step circles: `w-10 h-10 rounded-full border-2`, completed = `bg-primary border-primary text-white`, current = `border-primary text-primary`, future = `border-gray-300 text-gray-400`
- Step connecting lines: `h-0.5`, completed = `bg-primary`, future = `bg-gray-300`
- Form card: standard Card component with padding
- Section headers inside card: Playfair Display icon + title

### 3. Full Application (`/application`) - Sidebar Wizard
```
[Black sticky header with logo + app ID + saving indicator]
[Two-column layout:]
  [Left sidebar: section navigation (hidden on mobile)]
  [Main content area with Card]
  [Back / Save & Continue buttons below card]
```
- Header: `bg-black text-white py-4 px-6 sticky top-0 z-50`
- Sidebar: `w-64 bg-white border-r`, sticky, hidden below `lg` breakpoint
- Sidebar nav items: `px-3 py-2.5 rounded-md text-sm`
  - Active: `bg-[#0171E2] text-white font-medium`
  - Completed (past): `text-green-700 bg-green-50` with green checkmark
  - Accessible: `text-gray-700 hover:bg-gray-100`
  - Locked: `text-gray-400 cursor-not-allowed`
- Mobile breadcrumbs: horizontal scroll, same color coding
- Main area: `max-w-4xl`, standard Card
- Card header: icon (text-[#0171E2]) + CardTitle (text-xl) + track badge
- Track badge: `text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full`
- Page background: `bg-gray-50`

---

## Component Patterns

### Buttons
```
/* Primary CTA (blue) */
className="bg-[#0171E2] hover:bg-[#0160c0] text-white"

/* Outline / Secondary */
variant="outline"

/* Navigation buttons */
Back: variant="outline" with ArrowLeft icon
Next: bg-[#0171E2] with "Save & Continue" text + ArrowRight icon
```

### Form Fields
```
/* Field layout */
Two-column grid: className="grid gap-4 sm:grid-cols-2"
Three-column grid: className="grid gap-4 sm:grid-cols-3"
Full-width: className="grid-cols-1"

/* Field group structure */
<div className="space-y-1.5">
  <Label className="text-sm font-medium">{label}</Label>
  <Input ... />  or  <Select ... />
</div>

/* Currency inputs */
Display formatted: $XXX,XXX
Store raw number
Placeholder: "$0"
```

### Selection Cards (Loan Type, Transaction Type)
```
/* Unselected */
className="text-left p-4 rounded-md border-2 border-gray-200 hover:border-gray-300 transition-colors"

/* Selected */
className="text-left p-4 rounded-md border-2 border-[#0171E2] bg-blue-50 transition-colors"

/* Card content */
<div className="font-medium">{label}</div>
<div className="text-sm text-muted-foreground mt-1">{description}</div>
```

### Yes/No Toggle Buttons (Background Questions)
```
/* Container */
className="flex items-start gap-4 p-3 border rounded-md"

/* Yes button - selected */
className="px-3 py-1 rounded text-sm border bg-red-50 border-red-300 text-red-700"

/* No button - selected */
className="px-3 py-1 rounded text-sm border bg-green-50 border-green-300 text-green-700"

/* Either - unselected */
className="px-3 py-1 rounded text-sm border border-gray-200"
```

### Calculated/Read-Only Display Fields
```
/* Standard calculated field */
className="h-9 flex items-center px-3 bg-gray-50 border rounded-md text-sm font-medium"

/* Highlighted calculated field (e.g., totals) */
className="h-9 flex items-center px-3 bg-blue-50 border border-blue-200 rounded-md text-sm font-semibold text-[#0171E2]"
```

### Success/Confirmation Screen
```
<div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
  <Card className="max-w-lg w-full text-center">
    <CardContent className="pt-8 pb-8 space-y-6">
      <!-- Green circle with check icon -->
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <Check className="w-8 h-8 text-green-600" />
      </div>
      <h2 className="text-2xl font-bold">Title</h2>
      <p className="text-muted-foreground">Description...</p>
      <Button className="bg-[#0171E2] hover:bg-[#0160c0]">CTA</Button>
    </CardContent>
  </Card>
</div>
```

### Quick App Confirmation Page (with summary + optional fields)
```
/* Success header */
Green circle check icon (w-12 h-12 bg-green-100 rounded-full)
Title: Playfair Display, text-3xl md:text-4xl
Subtitle: text-muted-foreground

/* Summary card */
Dark background: bg-gray-800 text-white rounded-xl p-6
Label/value pairs in a grid, labels are text-gray-400, values are text-white font-medium

/* CTA buttons */
Primary: bg-[#0171E2] with arrow icon, pill-shaped
Secondary: variant="outline" with arrow icon

/* Optional additional info section */
Dark card: bg-gray-800 rounded-xl p-6
Form fields inside with dark styling
Submit button: bg-[#0171E2] w-full
```

---

## Spacing & Layout Rules

- **Page padding**: `p-4 sm:p-6 lg:p-8`
- **Container max-width**: `max-w-4xl` for forms, `max-w-lg` for confirmation screens
- **Card content spacing**: `space-y-6` between sections, `space-y-3` or `space-y-4` between fields
- **Field gap in grids**: `gap-4`
- **Button spacing**: `gap-4` between back/next buttons
- **Section separator**: `border-t` with `mt-6 pt-4`
- **Border radius**: `rounded-md` (0.375rem) for inputs/cards/buttons

---

## Icon Usage

Uses **Lucide React** icons throughout:
- `ArrowLeft`, `ArrowRight` - navigation
- `Building2` - entity
- `Users` - ownership
- `User` - guarantor
- `Shield` - background questions
- `DollarSign` - financial/budget sections
- `Briefcase` - experience
- `Home` - property
- `Phone` - contacts
- `FileText` - documents/loan type
- `ClipboardList` - scope of work / exit strategy
- `Send` - submit/certification
- `Plus`, `Trash2` - add/remove items
- `Check` - completed steps, success
- `AlertCircle` - info notices
- `ChevronRight` - breadcrumbs
- `Scale` - legal

---

## Header Patterns

### Black Header (Quick App, Full App)
```html
<header className="bg-black text-white py-4 px-6 flex items-center justify-between gap-4 sticky top-0 z-50">
  <a href="/"><img src={logo} alt="USDV Capital" className="h-8" /></a>
  <div className="text-sm text-gray-400">Context text</div>
</header>
```

### White Header (Pre-Qual, Landing)
```html
<header className="bg-white/95 backdrop-blur-sm border-b sticky top-0 z-50">
  <div className="container mx-auto px-4 py-4 flex items-center justify-between">
    <a href="/"><img src={logo} alt="USDV Capital" className="h-12" /></a>
    <nav className="flex items-center gap-6">
      <a href="/" className="text-sm font-medium hover:text-primary">Home</a>
      <a href="/consultation" className="text-sm font-medium hover:text-primary">Consultation</a>
    </nav>
  </div>
</header>
```

---

## Status & Decision Colors

- **Approved / Success**: `bg-green-100 text-green-700`, or `bg-green-50 border-green-300`
- **Under Review / Warning**: `bg-yellow-100 text-yellow-700`
- **Denied / Error**: `bg-red-100 text-red-700`, or `bg-red-50 border-red-300`
- **Draft / Neutral**: `bg-gray-100 text-gray-700`
- **Active / Primary**: `bg-blue-100 text-blue-800`, or `bg-[#0171E2] text-white`

---

## Key Tailwind Classes Used Throughout

```
/* Text hierarchy */
text-foreground          - default text (near-black)
text-muted-foreground    - secondary/description text (gray)
text-[#0171E2]           - brand blue accent text (links, icons)
text-white               - text on dark backgrounds

/* Backgrounds */
bg-background            - white page background
bg-gray-50               - slightly tinted page background
bg-white                 - card/panel backgrounds
bg-black                 - header backgrounds
bg-blue-50               - selected state, highlighted areas
bg-green-50              - success/completed states
bg-red-50                - error/warning states

/* Interactive states */
border-2 border-[#0171E2] bg-blue-50    - selected card
border-2 border-gray-200 hover:border-gray-300  - unselected card
bg-[#0171E2] hover:bg-[#0160c0]         - primary button
```

---

## Logo

The USDV Capital logo is a white-on-transparent PNG used on dark headers, and a dark version for light headers. The logo includes "USDV CAPITAL" text with a tagline. Standard height: `h-8` to `h-12` depending on context.
