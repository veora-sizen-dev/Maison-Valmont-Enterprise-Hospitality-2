# Production Release Readiness

## Code and build

- [ ] Release commit reviewed; working tree clean.
- [ ] Lint passed.
- [ ] Typecheck passed.
- [ ] Unit/integration tests passed.
- [ ] Critical E2E journeys passed.
- [ ] Production build passed on the target Node.js version.
- [ ] Dependency and secret scans reviewed.

## Data and security

- [ ] Security review completed; no open critical/high findings in scope.
- [ ] Auth, authorization, and tenant isolation verified.
- [ ] Migration is tested and compatible with deployment order.
- [ ] Backup exists and restore procedure is tested/recent.
- [ ] Secrets are configured in the target secret manager.
- [ ] Retention, deletion, and privacy requirements reviewed.

## Runtime and operations

- [ ] Target host supports the installed Next.js and Node.js versions.
- [ ] Runtime env vars and service identities verified.
- [ ] Database and provider connectivity verified.
- [ ] TLS, custom domain, auth callbacks, cookies, CSP/CORS verified.
- [ ] Health checks, logs, error reporting, and alerts configured.
- [ ] Autoscaling/concurrency/timeouts and cost controls reviewed.
- [ ] Rollback and recovery steps are clear.

## Approval

- [ ] Staging smoke tests passed.
- [ ] Product owner approved release.
- [ ] Production deployment explicitly authorized.
- [ ] Monitoring owner and post-deploy watch window assigned.
