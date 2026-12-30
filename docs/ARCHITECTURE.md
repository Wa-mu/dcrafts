# Architecture

## Stack

Next.js App Router + TypeScript strict, Tailwind CSS, shadcn/ui, Lucide React; Motion only for useful transitions. Supabase PostgreSQL, Auth, Storage and transactional RPC; Zod validation, Zustand for guest cart if useful, Recharts for admin graphs. Install only when needed. Stable compatible versions, Node LTS supported by Next.js, npm lockfile. Server Actions/Route Handlers for authenticated commands; no separate Express/Laravel/VPS. GitHub and Vercel; native later with Expo.

## Boundaries

Browser -> Next.js server-side handlers -> Supabase (authenticated JWT/RLS and narrowly scoped RPC). Public read queries may use publishable key with restrictive policies. Server recomputes price, delivery charge, allowed options and stock. Service role bypasses RLS and should be exceptional, isolated in server-only modules with explicit auth checks. External payment secrets server-only. Never trust client-provided admin role, totals or payment status.

## Proposed structure (create as needed)

- src/app/(storefront)/ and (auth)/: public pages and shells
- src/app/account/, admin/, api/, auth/callback/: protected features
- src/app/layout.tsx, globals.css, manifest.ts: root UI and PWA
- src/components/ui/, layout/, storefront/, products/, checkout/, admin/, pos/
- src/features/{auth,products,cart,orders,payments,inventory,pos}/
- src/lib/supabase/, validations/, utils/ and src/services/, stores/, types/, config/
- supabase/migrations/, seed.sql (synthetic only)
- tests/unit/, integration/, e2e/
- public/images/, icons/, optional sw.js

Keep a modular single repo; no monorepo until native development. Browser-independent domain types and validation schemas can be extracted later. Use typed Supabase schema generation. No shared client bundle containing server modules, Node secrets or auth cookies.

## Contracts

- Catalog returns active products, media, variants, current price and availability.
- Quote accepts variant IDs, quantities, selections and fulfillment method; returns authoritative centavo total, estimated dates, validation errors.
- Checkout command uses UUID idempotency key scoped to user and a request fingerprint; creates order and stock reservation atomically, rejects insufficient stock/changed price and requires review of new quote.
- Proof submission references an owned order and verified private object path; submits metadata only, never marks paid.
- Order transition, payment verification, cancellation/refund and POS sale use server authorization, transactional RPC and audit history.
- Consistent errors (validation fields, conflict, unauthorized, retry), never leak secrets or SQL.
