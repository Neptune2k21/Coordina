# Security Policy

Coordina is a pre-MVP project with a workspace-based authorization model. Security issues are taken seriously, especially anything involving authentication, token handling, workspace isolation, invitation codes, or data exposure across tenants.

## Supported Versions

The active development branch is currently supported for security fixes.

| Version | Supported |
| --- | --- |
| `master` | Yes |
| Released packages | Not yet applicable |

## Reporting a Vulnerability

Do not open a public issue for a suspected vulnerability.

Report security concerns privately through GitHub:

```text
https://github.com/Neptune2k21/Coordina/security/advisories/new
```

If GitHub private advisories are unavailable, contact the repository owner directly through the profile associated with the project.

Please include:

| Detail | Why it helps |
| --- | --- |
| Affected area | Authentication, workspace access, API, frontend, CI, dependency, or infrastructure |
| Reproduction steps | Lets the maintainer confirm the issue quickly |
| Expected impact | Helps prioritize the fix |
| Environment | Local, CI, browser, OS, dependency versions |
| Suggested mitigation | Optional, but welcome |

## Automated Scanning

| Tool | What it checks | Where results appear |
| --- | --- | --- |
| CodeQL | Our C#, TypeScript, C++ and GitHub Actions code, on pull requests, on `master` and weekly | Security tab and pull request checks |
| Dependabot | Our dependencies | Security tab and its own pull requests |

## Response Expectations

Expected handling:

| Step | Target |
| --- | --- |
| Initial acknowledgement | Within 5 business days |
| Triage | As soon as reproducible details are available |
| Fix plan | Based on severity and exploitability |
| Public disclosure | After a fix is available, when appropriate |

These targets are best-effort while the project is maintained by a small team.

## Current Security Model

Current protections are foundation-level, not production hardening:

| Area | Behavior |
| --- | --- |
| Password storage | PBKDF2 with per-password random salt |
| Authentication | Short-lived JWT access tokens (15 minutes by default), kept in memory by the web app and never in `localStorage` or `sessionStorage` |
| Sessions | A refresh token in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie scoped to `/auth`, stored server-side as a SHA-256 hash and rotated on every use |
| Session theft | Reusing a refresh token that was already rotated revokes every token of that sign-in. A reuse within 10 seconds of the rotation is refused without revoking, so two tabs reloading together do not sign the user out |
| Sign-out | `POST /auth/logout` revokes the sign-in on the server and clears the cookie |
| CSRF | Only `/auth/refresh` and `/auth/logout` use the cookie. Besides `SameSite=Strict`, they require an `X-Requested-With` header, which other origins cannot send without failing the CORS preflight |
| Password guessing and sign-up spam | `POST /auth/login` and `POST /auth/register` share a limit per client IP: 10 attempts per minute by default (`RateLimiting__Auth__PermitLimit`, `RateLimiting__Auth__WindowSeconds`). Beyond it, the API answers `429` with a `Retry-After` header. `/auth/refresh` is not limited: its token cannot be guessed, and limiting it would sign out people who share an address |
| Workspace isolation | Queries are scoped by authenticated user membership |
| Invite codes | One-time use, expiration-aware, stored as SHA-256 hashes |
| Owner permissions | Invite creation, member removal, and workspace deletion require owner role |
| Uploaded files | Never public: the API sends a file to people who can read its page, and checks again on every request. Only images recognised by their content show inline; everything else downloads, with `nosniff` and a `Content-Security-Policy` that allows nothing. Images lose their metadata, such as where a photo was taken, and programs are refused |
| Viruses | Files are scanned by ClamAV before they are stored, and again every week. While the antivirus does not answer, a new file stays closed. A server that does not scan has to say so in its configuration |
| What the server does with files | It never runs or decodes them. They are stored under a random name, readable by the API's user only, and ClamAV runs isolated from the database |
| Scripts in the browser | The web build has a `Content-Security-Policy` that only runs the app's own scripts and only calls its API |
| Upload abuse | Limits per file, per project, per user and per minute (see `docs/environment.mdx`) |
| Document content | The API refuses documents with links that could run a script (`javascript:`, `data:`), and the editor does not render them |
| Unauthorized access | Protected endpoints require bearer authentication |

## Security Expectations for Contributors

When changing security-sensitive code:

1. Enforce authorization in backend services or endpoint flow.
2. Treat frontend checks as UX only.
3. Avoid logging tokens, passwords, invite codes, or connection strings.
4. Do not commit `.env`, secrets, database dumps, or local certificates.
5. Add tests for access control behavior.
6. Prefer explicit failure modes over broad exception handling.
7. Keep dependencies current and review security advisories.
8. Never store tokens in browser storage; the refresh token belongs in its cookie only.

## Secrets

Local development uses `.env`, which is ignored by Git. The checked-in `.env.example` is documentation only and must not be used as production configuration.

Production deployments must use:

| Secret | Requirement |
| --- | --- |
| `Auth__SigningKey` | High entropy, private, rotated when exposed |
| `Auth__AccessTokenMinutes`, `Auth__RefreshTokenDays` | Access and refresh token lifetimes (15 minutes, 14 days by default) |
| `POSTGRES_PASSWORD` | Unique per environment |
| Database connection settings | Stored in the deployment secret manager |

## Out of Scope

The current project does not yet include:

| Capability | Status |
| --- | --- |
| Email verification | Not implemented |
| Password reset | Not implemented |
| Rate limiting behind a reverse proxy | The limit uses the connection's address. Behind a proxy or load balancer, every client shares the proxy's address until forwarded headers are configured for that proxy |
| Audit logging | Not implemented |
| Production deployment hardening | Not documented yet |

These gaps should be addressed before handling real production users.
