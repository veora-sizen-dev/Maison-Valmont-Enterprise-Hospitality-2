# Operations and Reliability

## Service objectives

Define product-specific targets before launch. Do not invent an SLA. At minimum decide:

- Availability target and maintenance policy.
- Critical user journeys and acceptable latency.
- Maximum data loss (RPO) and recovery time (RTO).
- Backup schedule and restoration test cadence.
- Support coverage and incident escalation owner.

## Observability baseline

- Structured server logs with timestamp, severity, service, environment, request/correlation ID, route or operation, duration, and safe outcome code.
- Error tracking for unhandled exceptions and failed background work.
- Metrics for HTTP rate, latency, 4xx/5xx, DB pool saturation, job retries/age, webhook lag, auth abuse, and external provider latency.
- Trace expensive or cross-service operations where the platform supports it.
- Redact secrets, cookies, tokens, payment details, and sensitive personal fields.

## Alerts

Create alerts for sustained error-rate increases, critical route failures, database connectivity/pool exhaustion, failed migrations, stuck jobs, webhook backlog, auth abuse, storage quota failures, and unexpectedly high AI/provider spend. Tune thresholds to real baseline data.

## Incident response

1. Acknowledge and assign an incident owner.
2. Determine customer impact and affected components.
3. Contain ongoing harm (disable risky feature/credential, limit traffic, pause job consumer) with owner approval when necessary.
4. Preserve relevant logs/audit evidence without exposing sensitive data.
5. Restore service safely and validate critical journeys.
6. Communicate impact and status through the agreed channel.
7. Reconcile data and provider state.
8. Record root cause, timeline, contributing factors, and corrective actions.

See `checklists/INCIDENT_RESPONSE.md`.
