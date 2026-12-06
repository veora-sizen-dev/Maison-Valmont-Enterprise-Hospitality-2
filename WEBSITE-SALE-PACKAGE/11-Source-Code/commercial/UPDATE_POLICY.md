> **Status:** Template — requires owner completion and legal review.

# Software Update & Maintenance Policy

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Release Contact:** `[CONTACT_EMAIL]`  
**Effective Year:** `[YEAR]`

---

## 1. Semantic Versioning & Release Channels

Releases follow Semantic Versioning (`MAJOR.MINOR.PATCH`):

- **Patch Releases (`2.0.x`):** Bug fixes, security patches, dependency updates, and non-breaking Firestore rule refinements. Included during the Licensee's active update window.
- **Minor Releases (`2.x.0`):** Backward-compatible hospitality modules, API enhancements, and compliance pack updates.
- **Major Releases (`3.0.0+`):** Architectural upgrades or breaking schema/API changes; subject to upgrade terms or new edition licensing as stated in `legal/COMMERCIAL_LICENSE.md`.

---

## 2. Security Patch Cadence

1. **Critical Advisories:** Investigated immediately; patch releases or mitigation guidance issued on an expedited schedule as documented in `/security/VULNERABILITY_DISCLOSURE.md`.
2. **Routine Dependency Hygiene:** Regenerate `/security/sbom.cdx.json` and `/security/DEPENDENCY_AUDIT.md` alongside every minor or patch release.
3. **Artifact Integrity:** Every release archive ships with an updated `/ip-evidence/SHA256SUMS.txt` and `/ip-evidence/release-manifest.json`.

---

## 3. Breaking Changes & Deprecation Notice

- Deprecated API routes, environment variables, or schema fields will receive at least `[90 calendar days]` advance notice in release notes before removal in the next major version (`3.0.0+`).
- No automatic telemetry or forced auto-update agents are embedded in the Software; Licensees retain full deployment control.

---

*Template — requires owner completion and legal review. Align notice periods and upgrade entitlements with your executed Order Form.*
