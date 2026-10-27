# Collaborating on Tuwaye AI

Use the committed npm lockfile and Node 22. Follow [the setup guide](README.md)
and [release operations](../docs/APP_ALIGNMENT_PACKAGE_4.md).

## Responsibilities and boundaries

- Auth feature: `src/features/auth/`; shared session authority remains in
  `services/session-coordinator.ts` and `components/auth/`.
- Inference and audio: existing speech services and recording/playback hooks.
- Practice/history: canonical attempt types, repository/outbox and progress helpers.
- Access and billing: server-derived access snapshots; public UI flags never grant access.
- Environments: `src/config/`, `app.config.js`, `eas.json` and example env files.

Coordinate changes to the root navigator, account generation, shared storage,
Supabase/Modal contracts and database migrations. Capture the account owner before
async personal-data work and reject stale work after account changes. Preserve
attempt IDs and retry semantics. Never grant a therapist role from editable user
metadata or use UI flags as backend authorization.

## Before sharing a change

1. Run `npm run check` and `npm run smoke:web` where build behavior changes.
2. Document any new public configuration and required backend migration/deployment.
3. Preserve existing routes; inventory cannot identify all external deep links.
4. Include the meaningful behavior change, local checks and remaining live tests.
5. Run the signed-device/staging journeys before beta distribution.

The GitHub mobile workflow repeats local checks with no cloud credentials. The
web smoke artifact uses fake targets and must not be shared as a working beta.
Keep real env files and private logs out of version control. The unused localhost
API/session scaffolds have been removed; use the existing Supabase repositories
and authenticated Modal adapters for active application features.
