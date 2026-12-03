# Security Policy

Report vulnerabilities privately to security@commonwire.civicplexus.org (do not open a public issue).
We acknowledge within 3 business days and aim to fix critical issues within 14 days.

Design commitments:
- Subscriber PII is never written to the public archive or public APIs.
- The communications archive is append-only and SHA-256 hash-chained; tampering is detectable via `/archive`.
- Roles live in a separate `user_roles` table checked server-side; never in client storage.
- Provider credentials are server-only environment variables.
