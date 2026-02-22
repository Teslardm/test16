# Zhoolo Signal Bot Admin Panel - Design Guidelines

## Design Approach

**Selected Approach:** Design System-Based (Material Design for Admin/Dashboard)
**Justification:** This is a utility-focused admin dashboard requiring clear information hierarchy, efficient data display, and standardized interaction patterns. Material Design provides robust components for data-dense interfaces with excellent accessibility and consistency.

---

## Typography System

**Font Family:** 
- Primary: 'Inter' or 'Roboto' from Google Fonts
- Monospace: 'Roboto Mono' for IDs and technical data

**Type Scale:**
- Page Headers: text-3xl font-bold (30px)
- Section Headers: text-xl font-semibold (20px)
- Card Titles: text-lg font-medium (18px)
- Body Text: text-base (16px)
- Secondary/Meta Text: text-sm (14px)
- Captions/Labels: text-xs font-medium uppercase tracking-wide (12px)

**Hierarchy Implementation:**
- Dashboard title: Large, bold, prominent at top
- Statistics labels: Small caps, medium weight
- User data: Regular weight for values, medium for labels
- Timestamps: Smaller, muted styling

---

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, and 8
- Micro spacing: p-2, gap-2 (8px) - between related elements
- Standard spacing: p-4, gap-4 (16px) - card padding, button spacing
- Section spacing: p-6, gap-6 (24px) - between card sections
- Major spacing: p-8, gap-8 (32px) - page margins, section breaks

**Grid System:**
- Statistics Cards: grid grid-cols-4 gap-4 (4-column layout on desktop)
- Responsive: grid-cols-1 md:grid-cols-2 lg:grid-cols-4
- User List: Single column, full-width table layout
- Modal Overlays: max-w-2xl centered with p-6

**Container Structure:**
- Main wrapper: min-h-screen with p-8
- Content area: max-w-7xl mx-auto
- Cards: rounded-lg with shadow-lg elevation
- Tables: w-full with proper spacing

---

## Component Library

### Navigation & Header
**Top Navigation Bar:**
- Fixed positioning with shadow
- Left: "Zhoolo Signal Bot Admin" logo/title (text-2xl font-bold)
- Right: Admin username display + logout button
- Height: h-16 with px-8 horizontal padding
- Separation line below

### Dashboard Statistics Section
**Statistics Cards (4-card grid):**
- Card structure: Rounded corners (rounded-lg), elevated shadow
- Interior padding: p-6
- Layout: Icon top-left, large number center, label below
- Number display: text-4xl font-bold
- Label: text-sm uppercase tracking-wide
- Icon size: 40x40px contained in rounded square
- Cards: Total Users, Validated Accounts, Validated Deposits, Success Rate

### User Management Table
**Table Structure:**
- Full-width with rounded container
- Header row: Sticky positioning, elevated treatment
- Columns: Username | Telegram ID | Current Step | Account Status | Deposit Status | Actions
- Row padding: py-4 px-6
- Alternating row treatment for readability
- Hover state: Slight elevation or treatment change

**User Row Elements:**
- Username: text-base font-medium with @prefix
- ID: text-sm monospace font
- Step indicator: Badge component (e.g., "Step 3/5")
- Status badges: Inline rounded pills
  - Pending: Outlined style
  - Validated: Filled style with checkmark icon
  - Rejected: Outlined with X icon
- Screenshot thumbnails: 60x60px rounded with border, clickable for full view

**Action Buttons:**
- Grouped in flex layout with gap-2
- Primary validation buttons: px-4 py-2 rounded-md
- Icons + text labels (e.g., "✓ Validate Account")
- Button widths: min-w-32 for consistency
- Spacing between button groups: gap-4

### Screenshot Viewing
**Modal Overlay:**
- Full-screen dimmed backdrop
- Centered modal: max-w-4xl
- Image display: max-h-screen with object-contain
- Controls below: Validate/Reject buttons (px-6 py-3)
- Close button: Absolute top-right corner
- User context displayed: Username, submission date

### Mass DM Interface
**Form Layout:**
- Card container: max-w-3xl mx-auto with p-8
- Form sections with gap-6 spacing
- Message type selector: Radio buttons in horizontal layout
- Text area: min-h-32 with rounded border
- File upload zone: Dashed border, p-8, centered text
- Preview area: Conditional display with p-4
- Send button: Full-width, prominent, py-4 text-lg
- Progress bar during send: Animated width transition
- Results display: Grid of success/failure counts

### Statistics Dashboard Detail
**Top Section Layout:**
- Grid of 4 statistics cards with gap-4
- Each card contains:
  - Icon container (48x48px)
  - Primary metric (text-5xl font-bold)
  - Metric label (text-sm)
  - Percentage change indicator (optional, text-xs with arrow icon)

**User Activity Chart (if included):**
- Container: mt-8 with rounded-lg card
- Height: h-64 minimum
- Chart library integration placeholder
- Legend below chart with gap-4 spacing

### Form Elements
**Input Fields:**
- Height: h-12 for text inputs
- Padding: px-4
- Border radius: rounded-md
- Focus: Ring treatment (ring-2)
- Labels: text-sm font-medium mb-2
- Error messages: text-sm mt-1

**Buttons:**
- Primary actions: h-12 px-6 rounded-md font-medium
- Secondary actions: h-10 px-4 rounded-md
- Icon buttons: w-10 h-10 rounded-md (square)
- Button groups: flex gap-2 or gap-3

**Badges/Pills:**
- Inline display with rounded-full
- Padding: px-3 py-1
- Text: text-xs font-medium
- Icon integration: 16x16px inline

---

## Page Layouts

### Login Page
- Centered card: max-w-md mx-auto mt-20
- Card padding: p-8
- Logo/title centered at top
- Form inputs stacked with gap-4
- Submit button: w-full at bottom
- Background: Full viewport with subtle pattern or gradient

### Main Dashboard
- Fixed navigation header (h-16)
- Main content area: pt-24 (accounts for fixed header)
- Statistics grid: First element, mb-8
- User table: Full-width card below statistics
- Pagination controls: mt-6 centered

### User Detail View (if separate page)
- Two-column layout on desktop: 2/3 details, 1/3 actions
- User info card: p-6 with avatar placeholder
- Timeline of actions: Vertical with connecting lines
- Screenshot gallery: Grid of 2 columns

---

## Interaction Patterns

**Loading States:**
- Skeleton screens for table rows (h-16 with animated pulse)
- Spinner for button loading: 16x16px inline with text
- Progress bar for batch operations: h-2 rounded-full

**Empty States:**
- Centered in container with p-12
- Icon: 64x64px
- Heading: text-xl
- Description: text-sm max-w-md mx-auto
- Call-to-action button if applicable

**Confirmation Dialogs:**
- Modal overlay with max-w-md
- Icon at top (48x48px) - warning or question mark
- Title: text-xl font-semibold
- Message: text-base
- Action buttons: Flex layout, gap-3, justify-end
- Destructive actions emphasized

**Toast Notifications:**
- Fixed positioning: top-right with top-4 right-4
- Width: w-96
- Padding: p-4
- Auto-dismiss or close button
- Icon + message layout with gap-3
- Slide-in animation

---

## Responsive Behavior

**Desktop (lg: 1024px+):**
- 4-column statistics grid
- Full table with all columns visible
- Side-by-side layouts for forms

**Tablet (md: 768px - 1023px):**
- 2-column statistics grid
- Table: Hide less critical columns, keep actions visible
- Stacked form layouts with full-width inputs

**Mobile (< 768px):**
- Single column statistics (stacked cards)
- Card-based user list instead of table
- Each user as a card with p-4
- Actions as bottom drawer or full-width buttons
- Simplified navigation with hamburger menu

---

## Accessibility Implementation

- All interactive elements: Minimum 44x44px touch target
- Focus indicators: Visible ring treatment on all focusable elements
- Form labels: Explicitly associated with inputs
- ARIA labels for icon-only buttons
- Keyboard navigation: Tab order follows visual hierarchy
- Status updates announced to screen readers
- Error messages linked to form fields
- High contrast ratios maintained throughout

---

## Images

**No hero images** - This is a utility dashboard, not a marketing site.

**Functional Images:**
- User screenshot thumbnails in table (60x60px)
- Full-size screenshot viewing in modal overlay
- Placeholder avatar icons for users without photos (40x40px circular)
- Mass DM preview images (max-w-md within form)

**Icon Usage:**
- Heroicons or Material Icons library via CDN
- Statistics cards: 40x40px contained icons
- Table actions: 20x20px inline icons
- Navigation: 24x24px icons
- Status indicators: 16x16px icons in badges

All icons should be inline SVG or icon font for crisp rendering at any scale.