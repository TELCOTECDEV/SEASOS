# Test Plan - Coherence Process (Sea SOS)

## Scope

This suite validates workflow coherence for:
- inspector assignment and status transitions
- inspector report submission (note + media)
- guarded route access by role
- high-load read-path behavior (10k virtual users scenario)

## Backend test commands

- Unit tests:
  - `npm run test:unit`
- Integration tests:
  - `npm run test:integration`
- Full coherence tests:
  - `npm run test:coherence`

## 10k users load test (k6)

Prerequisite: k6 installed on the machine.

- Default 10k target:
  - `npm run test:load:10k`
- Custom target/base URL/token:
  - `k6 run -e BASE_URL=http://localhost:5000 -e TARGET_VUS=10000 -e AUTH_TOKEN=<token> perf/k6/coherence-10k.js`

## Acceptance thresholds

From `perf/k6/coherence-10k.js`:
- `http_req_failed < 1%`
- `http_req_duration p95 < 2000ms`
- `http_req_duration p99 < 3500ms`

## Notes

- The k6 scenario stresses read-heavy endpoints used in dashboards and global monitoring.
- Authenticated check on `/api/socket/health` is enabled when `AUTH_TOKEN` is provided.
- For write-path load (assignment/report), run a separate non-production scenario with seeded data.
