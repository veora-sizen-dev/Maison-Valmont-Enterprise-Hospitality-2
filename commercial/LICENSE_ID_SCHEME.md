> **Status:** Template — requires owner completion and legal review. *(Permissible-use scope: Template — requires scholarly and legal review.)*

# Commercial License ID Scheme & Certificate Specification

**Product:** Maison Valmont — Enterprise Hospitality Platform (`v2.0.0` · Production Edition)  
**Product ID:** `maison-valmont-hospitality-saas`  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Licensing Desk:** `[CONTACT_EMAIL]`

---

## 1. Human-Readable License ID Format

```text
MV-PE2-<TIER>-<YEAR>-<ACCOUNT_HEX8>-<CHECKSUM_HEX4>
```

| Segment | Meaning | Allowed Values / Rule |
| --- | --- | --- |
| `MV` | Product Prefix | Fixed (`Maison Valmont`) |
| `PE2` | Edition & Major Version | Fixed (`Production Edition v2`) |
| `<TIER>` | Commercial Tier | `SGL` (Single Property), `ENT` (Multi-Property Enterprise), `SRC` (Internal Source Edition) |
| `<YEAR>` | Issue Year (UTC) | 4-digit integer (`2026`, etc.) |
| `<ACCOUNT_HEX8>` | Random / Account Identifier | 8 uppercase hex chars (`[A-F0-9]{8}`) |
| `<CHECKSUM_HEX4>` | Format Integrity Tag | First 4 uppercase hex chars of `SHA-256("MV-PE2-<TIER>-<YEAR>-<ACCOUNT_HEX8>")` |

**Example (Syntactic Sample Only — Not an Active License):**  
`MV-PE2-ENT-[YEAR]-1A2B3C4D-E5F6`

---

## 2. Offline Signed Certificate Token Format (`MV1`)

When optional offline verification is enabled by `[OWNER_LEGAL_NAME]` (`REQUIRE_LICENSE_KEY=true`), certificates may carry a signed payload string:

```text
MV1.<base64url(JSON_payload)>.<base64url(HMAC_SHA256(base64url_payload, LICENSE_SIGNING_SECRET))>
```

Required JSON payload fields:
- `licenseId` — Matches the License ID regex above
- `productId` — Must equal `"maison-valmont-hospitality-saas"`
- `edition` — Must equal `"Production Edition"`
- `tier` — `"SGL" | "ENT" | "SRC"`
- `licensee` — Legal entity name of the customer
- `permissibleUseScope` — `"lawful_halal_commercial_only"` (governed by `legal/permissible-use.json`; optional in legacy tokens, required when policy validation is active)
- `revocationStatus` — `"active" | "suspended" | "revoked_breach" | "revoked_refund" | "expired"` (tokens with any status other than `"active"` fail offline verification when `REQUIRE_LICENSE_KEY=true`)
- `issuedAtUtc` — ISO-8601 UTC timestamp
- `expiresAtUtc` — ISO-8601 UTC timestamp or `null` for perpetual `v2.x` entitlement

---

## 3. Default Runtime Behavior

The bundled verifier (`/commercial/license-verifier.mjs`) is **disabled by default** (`REQUIRE_LICENSE_KEY` unset or `false`). Running the application or build pipeline without a license token never errors, blocks requests, or degrades features unless the deployer explicitly opts into enforcement.

---

*Template — requires owner completion and legal review.*
