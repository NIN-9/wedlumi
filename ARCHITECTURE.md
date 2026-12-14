# Wedlumi architecture

## Stage #00 application

The client is a static React single-page application built with Vite and strict TypeScript. `src/app` owns routes and page composition; `src/i18n` owns Swedish and English content and language preference; `src/styles` defines semantic design tokens and responsive presentation; `public/brand` contains the approved static identity assets. The small feature set does not need a state-management or data-fetching layer.

BrowserRouter provides `/` for the public home page, `/planera` for a labelled design preview and a not-found route for all other paths. Cloudflare Workers static assets use SPA fallback so direct links resolve to the client router. The selected language is stored as the `wedlumi-language` preference in localStorage. Failure to access localStorage does not prevent language switching for the current page.

Vitest covers focused application behavior. Playwright covers browser navigation, persistence, keyboard access and selected viewport widths. GitHub Actions runs checks on pull requests and pushes to `main`.

## Approved future service boundary — 2026-12-14

The product owner selected Neon PostgreSQL for Wedlumi because the available Supabase free projects are exhausted. This decision applies to Wedlumi only. Cloudflare Workers will host protected server APIs; PostgreSQL remains the relational data store. Neon Auth, based on Better Auth, is the intended authentication option, subject to technical validation against current official Neon and Cloudflare Workers documentation in stage #01. Neon is not a drop-in replacement for the Supabase SDK, Supabase Auth, or Supabase-specific RLS helpers such as `auth.uid()`; do not assume API, policy, or session-context compatibility.

Before private data is introduced, validate registration and email verification, sign-in/sign-out, password reset, session behavior, server-side identity verification, and secure binding of the verified user identity to PostgreSQL RLS context. Use least-privilege database roles and safely scope identity/context for every transaction when connections are pooled. Never expose a database URL, password, token, or other secret in browser code or `VITE_*` variables. Normal user requests must not use a privileged role that bypasses RLS. Keep test and production environments/data separate, choose an EU region where available, use versioned migrations, and minimize personal data for GDPR obligations. Add file storage only when a specific need is approved; it is not part of this decision.

The conceptual relational model below remains unchanged. Stage #00 has no Neon integration, project, dependency, database, migrations, auth configuration, or business tables. Re-check current Neon Auth, pooling, RLS, and Workers compatibility documentation before stage #01 implementation.

TanStack Query and Zod may be introduced when real data features arrive, after their use is justified by the feature. They are intentionally absent in stage #00. Database migrations must be version controlled. Test and production projects/data must remain separate.

## Conceptual relational model

Planned central tables are `profiles`, `weddings`, `wedding_members`, `wedding_days`, `venues`, `events`, `invitation_groups`, `guests`, `event_guests`, `invitations` and `rsvp_responses`.

- UUID primary keys and explicit foreign keys identify records. Add indexes for actual project-scoped query and join patterns.
- A wedding project owns its days, venues, events, invitation groups and guests. Project-scoped compound foreign keys or equivalent constraints must prevent a record from relating entities from different weddings.
- `wedding_members` supports a user in several projects and multiple owners or administrators per project. Prevent removal or demotion of the last owner in a transaction or database-enforced operation.
- Invitation groups can include multiple individual guests. Per-event guest eligibility is represented separately from invitation delivery and each guest's RSVP response.
- Keep invitation delivery/status separate from RSVP status. A guest may respond individually to only allowed events.
- Days, event times and venues may be unset or provisional. Events may cross midnight; retain an explicit project timezone and model timestamps without assuming the browser timezone.
- Store project timezone, currency and language explicitly. Future money values use exact decimal precision or integer minor units, never floating point.
- Use versioned migrations and project-scoped RLS policies. Real two-account and negative cross-project authorization tests are mandatory before private data is introduced.

These are architectural intentions, not created database objects. Stage #00 creates no business tables, migrations, auth configuration or database project.
