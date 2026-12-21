# personal-olife

- Repo setup: complete. The repository has an initial commit and no remote or issue tracker configuration. This file is the local delivery record.
- Requirements: updated after the owner removed offline use. Creating, editing, and deleting require an online connection. Shared records and on-device AI remain in scope. See the [product brief](brief.md) and [design](../../docs/superpowers/specs/2026-12-12-personal-olife-design.md).
- Planning: revised. The [implementation plan](../../docs/superpowers/plans/2026-12-12-personal-olife-mvp.md) uses Next.js 16 App Router with the UNIXDEV folder pattern and server-confirmed writes.
- MVP-01: desktop inference feasibility demonstrated with the [disposable prototype](mvp-01/README.md). Chrome on Apple M4 generated Thai output locally for three fixtures in 34.0–38.0 seconds. Free-form quality fell short. Phone verification and model selection are pending.
- MVP-02: implemented and verified locally. See the [setup and source layout](../../README.md). `pnpm check` and `pnpm build` passed. The production build against an isolated PostgreSQL instance passed the Chrome checks for login protection, CRUD and progress, shared records in two browser sessions, request replay, stale edits, and offline rejection followed by manual retry. One session emulated a mobile viewport. Deployment and a physical-device trial remain pending.
- MVP-03 / FR-02: implemented and verified locally. The finance ledger supports server-backed income and expense entries and Bangkok-week totals. The example view uses fixture data. The production build passed checks in Chrome across two sessions against isolated PostgreSQL, including satang precision, week boundaries, edit conflicts, lost connections, and replay. Reviewed desktop and mobile layouts at 320–1440 CSS pixels and checked visible keyboard focus and text contrast.
- MVP-03 / FR-03: implemented in Next.js and Django. Subscription records support monthly and yearly cycles, an editable next billing date, and a shadcn-style date range filter.
- Next action: add wishlist entries to complete MVP-03. Evaluate fact selection and generation latency on the target phone in parallel.

### 2026-12-21 • Web UX and finance dates

- Migrated login, work, finance and subscriptions to Tailwind and shadcn/ui. Dashboard navigation, themes, loading, command palette, forms, confirmations, offline state and recovery use shared components.
- Finance supports single days and inclusive periods with from/to in the URL. The Django ledger accepts start/end or the existing week query. The default remains the Bangkok week. No database migration.
- Verified Chrome responsive layouts, editor dismissal and validation, calendar selection, demo totals, offline blocking, reauthentication, request replay after a lost response, and simultaneous Subscription edits. Temporary records removed. Run Django tests with DATABASE_URL=sqlite:///:memory: apps/api/.venv/bin/python apps/api/manage.py test finance.tests.
