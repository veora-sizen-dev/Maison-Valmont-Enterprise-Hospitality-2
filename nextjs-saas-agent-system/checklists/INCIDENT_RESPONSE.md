# Incident Response Checklist

- [ ] Assign incident lead and severity.
- [ ] Identify affected services, users, tenants, regions, data, and time window.
- [ ] Stop ongoing harm (disable feature, revoke credential, pause queue, restrict endpoint) using approved authority.
- [ ] Preserve evidence and relevant logs while minimizing sensitive data exposure.
- [ ] Determine whether unauthorized access or data exposure occurred.
- [ ] Restore a safe service state; verify auth, primary journeys, and data integrity.
- [ ] Rotate/revoke affected secrets or sessions if needed.
- [ ] Notify stakeholders/customers/regulators only according to approved policy and legal requirements.
- [ ] Reconcile external provider, billing, webhook, and job state.
- [ ] Record timeline, root cause, contributing factors, customer impact, and corrective actions.
- [ ] Add regression tests, monitoring, and runbook improvements.
