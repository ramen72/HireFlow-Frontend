# HireFlow-Frontend

# HireFlow Frontend

A production-oriented Next.js frontend for the HireFlow recruitment and applicant tracking SaaS.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn-style reusable components
- TanStack Query
- React Hook Form
- Zod
- Sonner
- Lucide React
- next-themes

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL`.
3. Start the frontend:
   ```powershell
   npm run dev
   ```
4. Run checks:
   ```powershell
   npm test
   npm run build
   ```

## Backend contract

The frontend calls only the endpoints documented in the project requirements. Authentication uses backend-managed cookies for the secure session lifecycle; refresh tokens must not be stored in browser storage.

Documented endpoints are listed in `docs/api-integration.md`.

## Architecture

- `src/app`: route groups and role dashboards
- `src/features`: feature services, hooks, schemas, and types
- `src/components`: reusable UI and layout components
- `src/lib/api`: centralized fetch and response/error handling
- `src/lib/auth`: authentication types
- `src/lib/permissions`: centralized RBAC utilities
- `src/providers`: application, query, theme, and auth providers

The organization, recruitment, and reporting screens intentionally do not use invented mock endpoints. They remain visible as secured foundations until matching backend contracts are supplied.
