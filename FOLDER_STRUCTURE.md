# Mobile folder conventions

Migration is incremental. Authentication was the first extracted feature. The
adult/child foundation now adds `src/features/learning/` and
`src/features/communication/`; see `../docs/PRODUCT_STAGE_1.md`. Existing
practice, communication, therapy and profile screens remain in their current
locations until their individual migration is reviewed and checked.

```text
app/                         Expo Router routes/layouts; retain stable public paths
src/
  config/                    Runtime/build validation and public target pins
  features/
    auth/
      screens/               Login, signup, confirmation and recovery UI
      hooks/                 useAuth
      services/              Auth API, email actions and callback parsing
      store/                 In-memory email/recovery state
  shared/
    components/              Root error boundary
services/                    Existing repositories, account coordinator and speech services
components/                  Established shared UI and auth/navigation guards
hooks/                       Established hooks; useAuth compatibility export
store/                       Shared auth/access/session state
utils/                       Established helpers and owner-scoped persistence
scripts/                     Configuration, inventory, route types and build smoke check
tests/                       Offline behavior/regression tests
```

New feature behavior belongs under its feature directory. Keep business logic out
of new route wrappers. Import within a feature directly rather than through an
old compatibility export. Keep cross-feature account/session authority in the
shared coordinator; do not create a second persistent Supabase client.

For each move, preserve route and asset references, run inventory and typecheck,
then exercise the affected flows. Keep the old import path as a small export while
callers migrate. Do not delete a route just because no source file imports it.
The module inventory is a review aid and does not prove dynamic code is unused.
