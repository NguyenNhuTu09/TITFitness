# API contracts

`social-v1.yaml` is the contract for follow, profiles, content visibility, feed and notifications
(OpenAPI 3.1, paths relative to `/api/v1`). The backend and the frontend are built against it at the same time:

- **Backend** implements it. A contract test compares it with the spec springdoc generates (`/v3/api-docs`):
  every path, method and required field of the phases already delivered must be there.
- **Frontend** mocks it with MSW (`frontend/src/mocks`, enabled with `VITE_MOCK_SOCIAL`). A Vitest test checks the
  mock data against the schemas here, so the mocks cannot drift from the contract.

Every operation has `x-phase` (1 to 4), the delivery phase it belongs to:

| Phase | Scope |
| --- | --- |
| 1 | Follow, followers / following lists, profile with counts, privacy settings, bio |
| 2 | Visibility of foods, exercises and plans; viewing and copying other people's plans |
| 3 | Feed, explore plans, suggestions |
| 4 | Notifications (REST + WebSocket under `x-websocket`), follow requests, blocks |

## Rules

1. Only a pull request that changes nothing but the contract may change this file. Backend and frontend PRs do not edit it.
2. Adding an optional field is always allowed; clients ignore fields they do not know.
3. Renaming or removing a field, or changing its type or meaning, needs a contract PR first, then code in both apps.
4. Mention the contract PR to the other side before it merges.

Lint locally: `npx @redocly/cli lint docs/api/social-v1.yaml`.
