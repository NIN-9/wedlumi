# Wedlumi architecture

## Stage #00 application

The client is a static React single-page application built with Vite and strict TypeScript. `src/app` owns routes and page composition; `src/i18n` owns Swedish and English content and language preference; `src/styles` defines semantic design tokens and responsive presentation; `public/brand` contains the approved static identity assets. The small feature set does not need a state-management or data-fetching layer.

BrowserRouter provides `/` for the public home page, `/planera` for a labelled design preview and a not-found route for all other paths. Cloudflare Workers static assets use SPA fallback so direct links resolve to the client router. The selected language is stored as the `wedlumi-language` preference in localStorage. Failure to access localStorage does not prevent language switching for the current page.

Vitest covers focused application behavior. Playwright covers browser navigation, persistence, keyboard access and selected viewport widths. GitHub Actions runs checks on pull requests and pushes to `main`.

## Planned service boundary

Later private product data will use Supabase Auth, PostgreSQL, Row Level Security and Storage. The wedding project is the primary authorization and data boundary. Frontend code must never contain a service-role key. Public website and guest access must expose only explicitly published information through narrowly scoped server-side logic.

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
