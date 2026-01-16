# Finzen App Overview

## What the App Delivers
- Unified personal finance hub: track income, expenses, budgets, goals, loans, investments, taxes, and credit health in one place.
- Multi-source import: CSV/XLSX uploads in-app; standalone PDF extraction script in `scripts/pdf-extract.js` to convert bank PDFs to transactions JSON.
- Retro 2D visual language: bold outlines, sharp corners, hard shadows; consistent custom components (buttons, cards, inputs, charts).
- Local-first UX: Zustand store with persistence; computed summaries for balance, monthly income/expenses, budget status, and net worth.

## Key Features (by area)
- Auth & Profile: register/login (JWT backend), profile details, member-since info.
- Transactions: add/edit/delete, credit/debit normalization, category/source/reference fields, balance capture, bulk import endpoint `/transactions/import`.
- Budgets: category limits, monthly spend tracking, remaining/percentage calculations.
- Goals: target amount/date, contributions history, auto status when completed.
- Loans: EMI tracking, remaining EMIs, active/closed status.
- Investments: basic portfolio entries with current value tracking.
- Tax: section-based deductions placeholder; old vs new regime planned.
- Notifications: in-app list with read state; reminders/alerts scaffolding.
- Credit (CIBIL): score with history and contributing factors.

## Tech Stack (current)
- Mobile: Expo/React Native (TypeScript), Zustand for state + AsyncStorage persistence, React Navigation, custom retro UI components.
- Backend: Express API (JWT auth), currently wired for Mongo/Mongoose (to be swapped to PostgreSQL next); endpoints kept stable: `/auth/register`, `/auth/login`, `/me`, `/transactions`, `/transactions/import`, `/health`.
- Parsing: `xlsx`/document picker in-app; `pdf-parse` for standalone PDF extraction.

## Data Shapes (frontend store)
- User: id, name, email, phone, pan, createdAt (+ optional avatar/dob).
- Transaction: id, date, description, amount, type (`credit|debit`), category, source, balance?, reference?, notes?, tags?.
- Budget/Goal/Loan/Investment: IDs with domain fields; see `src/store/useAppStore.ts` for full types and computed helpers.

## Current Gaps / Next Work
- Swap backend persistence from Mongo to PostgreSQL while keeping the same REST surface and JWT model.
- Resolve Metro bundler warning about duplicate `normalizeType` definition in `src/store/useAppStore.ts` if it reappears.
- Add Postgres connection config to backend `.env` and update README once migration is done.
