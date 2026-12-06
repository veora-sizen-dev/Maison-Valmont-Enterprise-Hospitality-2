> **Status:** Template — requires owner completion and legal review.

# Dependency Vulnerability Audit Report

**Product:** `Maison Valmont — Enterprise Hospitality Platform` (`v2.0.0` · Production Edition)  
**Owner:** `[OWNER_LEGAL_NAME]`  
**Audit Command:** `bun audit --json`  
**Generated (UTC):** `2026-12-06T10:36:52.023Z`

## 1. Severity Summary

| Severity | Advisory Count | Release Gate Policy |
| --- | ---: | --- |
| Critical | **0** | FAIL BUILD if `> 0` |
| High | 22 | Triage & patch upstream transitive chains before GA |
| Moderate | 10 | Evaluate reachability & schedule update |
| Low | 1 | Monitor |
| Info / Unknown | 0 | Monitor |
| **Total Advisories** | **33** | **8 affected package(s)** |

## 2. Affected Packages (Transitive & Build-Tooling Chains)
- `@grpc/grpc-js`
- `@opentelemetry/core`
- `glob`
- `minimatch`
- `postcss`
- `postcss-selector-parser`
- `tar`
- `uuid`

## 3. Advisory Register

| Package | Severity | Advisory | Vulnerable Versions | Reference |
| --- | --- | --- | --- | --- |
| `@grpc/grpc-js` | `HIGH` | @grpc/grpc-js: In certain configurations, getAuthContext can return unauthorized certificates as though they were authorized | `<1.13.6` | https://github.com/advisories/GHSA-m9gg-hp2v-232j |
| `postcss` | `HIGH` | PostCSS: Arbitrary file read and information disclosure via attacker-controlled sourceMappingURL in CSS comments | `<=8.5.11` | https://github.com/advisories/GHSA-6g55-p6wh-862q |
| `postcss` | `HIGH` | PostCSS: Path Traversal in Previous Source Map Auto-Loading (sourceMappingURL) leads to Arbitrary .map File Disclosure | `<=8.5.17` | https://github.com/advisories/GHSA-r28c-9q8g-f849 |
| `tar` | `HIGH` | node-tar UnpackSync never completes sync-stream extraction after any failing entry (PEND/UNPEND imbalance) | `>=7.5.22 <8.0.0` | https://github.com/advisories/GHSA-25mm-r35j-6hgm |
| `tar` | `HIGH` | node-tar: Incomplete NUL-byte truncation in ustar, GNU, and PAX names causes name differentials and async crashes | `<8.0.0` | https://github.com/advisories/GHSA-wpwg-r92p-fjjh |
| `tar` | `HIGH` | node-tar parses PAX extended headers by newline-splitting instead of length-delimiting, causing record dropping and forged-field injection | `>=7.5.0 <8.0.0` | https://github.com/advisories/GHSA-rgjp-p5j7-w36x |
| `tar` | `HIGH` | node-tar: Archive framing differential from PAX size still being applied to GNU/PAX meta entries via ReadEntry and related size/precedence inconsistencies | `<8.0.0` | https://github.com/advisories/GHSA-qv2w-fc3h-pm27 |
| `tar` | `HIGH` | node-tar: Newline injection in PAX extended-header records enables entry-attribute forgery (path overwrite → npm postinstall RCE on Windows) | `<8.0.0` | https://github.com/advisories/GHSA-mpg7-vg3p-wc3m |
| `tar` | `HIGH` | node-tar: Symlink containment bypass via nested symlink + '..' (lexical linkpath check) | `<8.0.0` | https://github.com/advisories/GHSA-mhqm-9wj8-w7r4 |
| `tar` | `HIGH` | node-tar: Symlink linkpath containment bypass via entry paths ending in '/.' | `>=7.5.5 <8.0.0` | https://github.com/advisories/GHSA-jmj2-9c5q-vw73 |
| `tar` | `HIGH` | node-tar: SymbolicLink extraction escapes the extraction directory on non-Windows hosts via a backslash separator differential | `<8.0.0` | https://github.com/advisories/GHSA-hqgx-p3r3-2cfg |
| `tar` | `HIGH` | node-tar: Symlink linkpath escape check is lexical: '..' after an in-archive symlink creates symlinks outside the extraction directory | `<8.0.0` | https://github.com/advisories/GHSA-gvrf-jx37-rjv5 |
| `tar` | `HIGH` | node-tar: Nested symlink target can escape node-tar extraction root | `>=7.5.22 <8.0.0` | https://github.com/advisories/GHSA-6wwr-g865-f46r |
| `tar` | `HIGH` | node-tar: Symlink target escapes the extraction directory through an in-archive symlink chain | `>=7.5.5 <8.0.0` | https://github.com/advisories/GHSA-4pf9-5fpx-xmr6 |
| `tar` | `HIGH` | node-tar: Symlink containment bypass via chained symlinks lets tar.x() create links that resolve outside the extraction directory (regression since 7.5.5) | `>=7.5.5 <8.0.0` | https://github.com/advisories/GHSA-3wwj-8j6r-q339 |
| `tar` | `HIGH` | node-tar async extraction deadlocks permanently when an entry's linkpath is a hierarchical relative of its own path | `>=7.5.22 <8.0.0` | https://github.com/advisories/GHSA-98v3-7xjr-fg83 |
| `tar` | `HIGH` | node-tar: Global PAX extended header injects attacker-controlled linkpath into tar.Parser entries, bypassing strict-mode validation | `<8.0.0` | https://github.com/advisories/GHSA-ffhw-4r4q-5cwv |
| `tar` | `HIGH` | node-tar: A small archive exhausts memory or CPU through path-reservation bookkeeping | `<8.0.2` | https://github.com/advisories/GHSA-7c32-79xj-j3jp |
| `tar` | `HIGH` | node-tar crashes the process with an uncaught exception on a 4-byte zstd magic header when the Node runtime lacks native zstd | `>=7.5.22 <8.0.0` | https://github.com/advisories/GHSA-72fp-85cc-g945 |
| `tar` | `HIGH` | node-tar PathReservations.getDirs() quadratic memory amplification via unbounded symlink linkpath depth — uncatchable OOM process kill | `<8.0.0` | https://github.com/advisories/GHSA-xm6h-2993-3ch9 |
| `tar` | `HIGH` | node-tar: Decompression within the ratio limit is buffered in memory without backpressure, and zero-size entries queue without bound | `<8.0.0` | https://github.com/advisories/GHSA-9hmx-4f52-v64x |
| `tar` | `HIGH` | node-tar: Denial of service via unbounded memory allocation bypassing maxDecompressionRatio | `<8.0.0` | https://github.com/advisories/GHSA-9239-v992-p74f |
| `@opentelemetry/core` | `MODERATE` | OpenTelemetry Core: Unbounded memory allocation in W3C Baggage propagation | `<2.8.0` | https://github.com/advisories/GHSA-8988-4f7v-96qf |
| `glob` | `MODERATE` | Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal | `>=9.0.0 <13.0.7` | https://github.com/advisories/GHSA-3g3m-2fjr-6pw4 |
| `glob` | `MODERATE` | Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces | `<=14.0.5` | https://github.com/advisories/GHSA-c6wh-w8c3-cv3g |
| `minimatch` | `MODERATE` | minimatch has potential denial of service via globparts amplification | `>=7.0.0 <11.0.1` | https://github.com/advisories/GHSA-g3hv-75wg-m249 |
| `minimatch` | `MODERATE` | minimatch: minimatch.escape() output matches more or less than the literal input | `>=7.4.0 <=11.0.7` | https://github.com/advisories/GHSA-c859-jr93-m5j4 |
| `postcss` | `MODERATE` | PostCSS: incomplete fix of GHSA-6g55-p6wh-862q — attacker-controlled sourceMappingURL reads arbitrary .map files when `from` is unset | `<=8.5.22` | https://github.com/advisories/GHSA-fxqj-rqcc-2cmp |
| `postcss` | `MODERATE` | PostCSS has XSS via Unescaped </style> in its CSS Stringify Output | `<8.5.10` | https://github.com/advisories/GHSA-qx2v-qp2m-jg93 |
| `postcss-selector-parser` | `MODERATE` | PostCSS: Quadratic complexity in flat selector parsing allows CPU exhaustion | `<6.1.5` | https://github.com/advisories/GHSA-rj75-hqrm-r3gf |
| `tar` | `MODERATE` | node-tar: ReadEntry pending PAX size reapplication permits metadata-body file smuggling  | `>=7.0.0 <8.0.0` | https://github.com/advisories/GHSA-p96f-8xj2-g85p |
| `uuid` | `MODERATE` | uuid: Missing buffer bounds check in v3/v5/v6 when buf is provided | `<11.1.1` | https://github.com/advisories/GHSA-w5hq-g745-h8pq |
| `@grpc/grpc-js` | `LOW` | @grpc/grpc-js: The server transmits some error messages thrown by method handlers to the client in status messages | `<1.13.6` | https://github.com/advisories/GHSA-f596-whhp-79r4 |

## 4. Remediation & Triage Notes
- Zero `critical` advisories were detected in the current dependency graph (`critical = 0`).
- Before final customer shipment, run `bun update` (or apply lockfile `overrides` / `resolutions` for patched `postcss`, `tar`, `glob`, `minimatch`, `@grpc/grpc-js`, `@opentelemetry/core`, `postcss-selector-parser`, and `uuid` versions) and re-run `node scripts/generate-security-pack.mjs`.
- Full machine-readable output is preserved in `/security/dependency-audit.json` and `/security/sbom.cdx.json` (CycloneDX `1.5`).
