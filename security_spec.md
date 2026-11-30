# Security Specification — Gestão Orçamentária de Casal

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied for all reads and writes.
2. **Couple Email Allowlist & Verified Identity**: All read and write operations require an authenticated user whose `request.auth.token.email_verified == true` AND whose lowercase `request.auth.token.email` is in `authorizedCoupleEmails()`.
3. **Shared Couple Ledger with Bounded Array Guard**: Every `/gastos/{gastoId}` document MUST store `ownerId == request.auth.uid` (on create, immutable on update) and `allowedEmails` (bounded list of 1–2 allowlisted couple emails containing `request.auth.token.email.lower()`).
4. **Shared Budget Goals & Couple Salaries**: `/configuracoes/{configId}` strictly permits `configId == 'casal_metas'` with `updatedBy == request.auth.uid`, valid category amounts (`0..1,000,000`), valid `salarioLegends` and `salarioNandaii` (`0..10,000,000`), and `updatedAt == request.time`. `allow list` and `allow delete` are permanently denied.
5. **Strict Schema & No Shadow Fields**: Incoming payloads MUST match the exact allowlisted key sets defined in `firebase-blueprint.json` with strict types, enums, string lengths, and numeric bounds.
6. **Secure List Queries**: `allow list` on `/gastos` strictly enforces `isAuthorizedCoupleMember() && request.auth.token.email.lower() in resource.data.allowedEmails` without any `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Creating a `gastos` doc without `request.auth`.
2. **Unauthorized Email Read/Write**: Signed-in verified user outside `authorizedCoupleEmails()` attempting to read or create `gastos` or `configuracoes/casal_metas`.
3. **Unverified Email Spoofing**: Request claiming an authorized couple email with `email_verified: false`.
4. **Identity Spoofing on Create**: Creating a `gastos` doc with `ownerId: "other-user"`.
5. **Shadow Field Injection on Gasto**: Adding `isAdmin: true` to a `gastos` create payload.
6. **Client-Spoofed Timestamp**: Creating a `gastos` doc with a past client timestamp instead of `request.time`.
7. **AllowedEmails Array Poisoning**: Passing 3+ emails or an unauthorized third-party email in `allowedEmails`.
8. **Invalid Category Enum**: Setting `categoria: "Crypto"` outside the 6 allowed categories.
9. **Description Resource Exhaustion**: Setting `descricao` to a 500-character string (`> 160`).
10. **Negative Salary or Expense Value**: Setting `valor: -50` on `/gastos` or `salarioLegends: -100` on `/configuracoes/casal_metas`.
11. **Arbitrary Config Document Write / Hijack**: Writing to `/configuracoes/other_doc` instead of `/configuracoes/casal_metas`, or injecting shadow keys into `casal_metas`.
12. **Blanket List Scraping**: Listing `/gastos` without `array-contains` on the caller's email, or listing `/configuracoes`.
