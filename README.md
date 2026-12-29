<p align="center">
  <img src="public/gradepilot.svg" alt="GradePilot logo" width="64" height="64" />
</p>

<h1 align="center">GradePilot</h1>

<p align="center">
  Local-first student grade analytics, GPA planning, and deadline tracking built with React, TypeScript, Tailwind CSS, and Recharts.
</p>

---

## Overview

**GradePilot** helps students track subjects, weighted categories, assignments, and upcoming deadlines right in the browser. All data is saved automatically to `localStorage` with JSON backup/restore—no account or external backend is required to get started.

## Features

- **First-run Onboarding** — Choose between exploring with pre-loaded demo data or starting with a clean gradebook, plus set your name and preferred grading scale immediately.
- **Dashboard & Grade Analytics** — Real-time unweighted/weighted GPA, overall average, subject cards, category breakdowns, trend detection, and interactive Recharts visualizations.
- **My Subjects & Subject Details** — Weighted categories or total-points grading modes, course weighting (Regular, Honors, AP/IB), target grades, and per-assignment history.
- **Bulk Grade Entry Table** — Enter an entire semester's assignments in spreadsheet-style rows (`Data Entry`) with inline validation, row duplication, and atomic bulk saving.
- **Deadline Calendar** — Monthly grid with overdue/missing indicators, one-click completion, and **click-to-add deadlines** directly on any date cell.
- **Study Planner & Achievements** — Prioritized daily study sessions based on session length, deadlines, missing work, and course risk, plus milestone tracking.
- **GPA Calculator & Grade Simulator** — Mixed-format GPA calculations and "what-if" target-score modeling.
- **Reports & Forecast** — Weekly momentum summary, final-grade projections, Web Share / clipboard sharing, and `.txt` export.
- **Semesters & Archive** — Archive completed grading periods safely before starting a new semester.
- **AI Academic Assistant** — Built-in offline analytics engine answering grade, target, priority, and study-plan questions (with optional custom backend proxy URL support in Settings).
- **Accessibility & Keyboard UX** — Grouped sidebar navigation, global `Ctrl/Cmd + K` search dialog, native focus-trapped `<dialog>` modals, `aria-current` states, light/dark themes, and WCAG-friendly contrast.
- **Privacy Policy & Terms of Use** — Built-in legal pages documenting local-first storage, data controls, optional external endpoints, and informational estimate disclaimers.

## Screenshots

| View | Preview |
| --- | --- |
| Dashboard (Desktop & Dark Mode) | _Add `docs/screenshots/dashboard.png`_ |
| Deadline Calendar (Click-to-Add) | _Add `docs/screenshots/calendar.png`_ |
| Bulk Grade Entry Table | _Add `docs/screenshots/data-entry.png`_ |
| Grade Analytics & Simulator | _Add `docs/screenshots/analytics.png`_ |

> To populate screenshots locally, run `npm run dev`, capture the views above at `1440×900` into `docs/screenshots/`, and replace the placeholders with Markdown image links (e.g. `![Dashboard](docs/screenshots/dashboard.png)`).

## Tech Stack

- **Framework:** React 18, TypeScript 5, Vite 6
- **Styling & Motion:** Tailwind CSS 3, Framer Motion, `@fontsource-variable/inter`
- **Icons & Charts:** Lucide React, Recharts
- **Testing:** Vitest 2, jsdom, React Testing Library (`@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build

# Preview production build locally
npm run preview
```

### Running Tests

```bash
# Run full test suite once
npm test

# Run tests in watch mode
npm run test:watch
```

Test coverage currently includes:
- `src/engine/gradeEngine.test.ts` — weighted/total-points calculations, missing work, simulations, target grades, Smart GPA, overall analytics.
- `src/services/aiAssistant.test.ts` — offline rule-based assistant intents and external endpoint adapter (success + fallback).
- `src/context/GradeContext.test.tsx` — onboarding state, subject/assignment CRUD, bulk insert, archiving, JSON import/export validation, dark theme.
- `src/test/uiScenarios.test.tsx` — onboarding modal flow, bulk grade entry validation/save, calendar click-to-add deadline, Privacy Policy & Terms of Use navigation.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + K` / `Cmd + K` | Open global search dialog |
| `Esc` | Close active modal, drawer, or popover |
| `Tab` / `Shift + Tab` | Navigate controls (focus is trapped inside open modals) |

## Project Structure

```text
src/
├── components/
│   ├── layout/          # AppShell, Navigation, SearchDialog, FloatingAssistant
│   ├── modals/          # AssignmentModal, SubjectModal, OnboardingModal
│   └── ui/              # Primitives (Dialog, Modal, Card, Toast, Badges), RichText
├── context/             # GradeContext (state, persistence, bulk actions, onboarding)
├── data/                # Sample academic dataset
├── engine/              # Grade, GPA, simulation, and analytics engine (+ tests)
├── pages/               # Dashboard, Subjects, Analytics, Calendar, Planner, Reports,
│                        # DataEntry, Semesters, GPA, Simulator, Assistant, Settings,
│                        # PrivacyPolicy, TermsOfUse
├── services/            # AI Assistant (local analytics & optional proxy adapter + tests)
├── test/                # Vitest setup & UI scenario tests
├── types/               # Shared TypeScript interfaces
└── utils/               # Local timezone date helpers
```

## Privacy & Data Storage

GradePilot currently stores all records exclusively in your browser under `localStorage` (`gradepilot_data_v1` and `gradepilot_onboarding_done_v1`). Use **Settings → Export Data (.json)** regularly to back up your data. See the in-app **Privacy Policy** and **Terms of Use** pages (linked in the footer) for full details.
