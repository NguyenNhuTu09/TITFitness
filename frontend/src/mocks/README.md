# Social API mocks (MSW)

The follow / feed / notification screens are built against `docs/api/social-v1.yaml` before the backend has every
endpoint. These mocks answer those endpoints in the browser with in-memory data (`db.js`), so a whole flow works.

```bash
VITE_MOCK_SOCIAL=1,2,3,4 npm run dev   # mock the phases whose backend has not landed yet ("all" = every phase)
npm run dev                            # no mocks: everything goes to the real backend
```

- Only the social endpoints of the listed phases are mocked; login, foods and plans still use the real backend.
- Mock people have ids `mock-user-1` … `mock-user-12`; real accounts join the data the first time they are seen.
- Every response waits 200–600 ms; add `?__fail=1` to a request to see the error state.
- `contract.test.js` checks the mock answers against the schemas in the yaml, so the mocks cannot drift.
- Tests use the same handlers through `src/test/mockServer.js` (`useMockServer()`).
- When a backend phase merges, drop that phase from `VITE_MOCK_SOCIAL`; the handlers stay for tests.
- Live on the real backend so far: phases 1–4 REST (PR 25, 27, 28, 29); the WebSocket comes with backend PR 30. Until then `VITE_REALTIME=1` turns notifications on against the real API. Mocked phases keep their own follow data, so a follow made on the real backend does not unlock mocked FOLLOWERS content.
