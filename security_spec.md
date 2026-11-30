# Security Specification — Gestão Orçamentária

## 1. Data Invariants
1. **Default-Deny Baseline**: Every path not explicitly matched is denied for all reads and writes.
2. **Ownership Isolation**: Every `/gastos/{gastoId}` document MUST have `ownerId == request.auth.uid`, and every `/configuracoes/{userId}` document MUST have `userId == request.auth.uid` and `ownerId == request.auth.uid`.
3. **Verified Identity for Writes**: All write operations (`create`, `update`, `delete`) require an authenticated user with `request.auth.token.email_verified == true`.
4. **Strict Schema & No Shadow Fields**: Incoming payloads MUST match the exact allowlisted key sets defined in `firebase-blueprint.json` with strict types, enums, string lengths, and numeric bounds.
5. **Immutable Ownership & Server Timestamps**: `ownerId` and `data` (on `gastos`) cannot be altered after creation; `data` (on create) and `updatedAt` (on create/update) MUST equal `request.time`.
6. **Secure List Queries**: `allow list` on `/gastos` strictly enforces `resource.data.ownerId == request.auth.uid`; `allow list` on `/configuracoes` is completely denied.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Creating a `gastos` doc without `request.auth`.
2. **Unverified Email Write**: Creating a `gastos` doc with `email_verified: false`.
3. **Identity Spoofing on Create**: Creating a `gastos` doc with `ownerId: "other-user"`.
4. **Shadow Field Injection on Gasto**: Adding `isAdmin: true` to a `gastos` create payload.
5. **Client-Spoofed Timestamp**: Creating a `gastos` doc with a past client timestamp instead of `request.time`.
6. **Invalid Category Enum**: Setting `categoria: "Crypto"` outside the 6 allowed categories.
7. **Description Resource Exhaustion**: Setting `descricao` to a 500-character string (`> 160`).
8. **Negative or Zero Expense Value**: Setting `valor: -50` or `valor: 0`.
9. **ID Poisoning**: Creating a document with an invalid ID containing spaces or > 128 chars.
10. **Cross-User Metas Hijack**: Writing to `/configuracoes/victim-uid` while authenticated as `attacker-uid`.
11. **Shadow Field Injection on Metas**: Updating `/configuracoes/{uid}` with an extra field `role: "admin"`.
12. **Blanket List Scraping**: Listing `/gastos` without filtering by `ownerId == request.auth.uid`, or listing `/configuracoes`.
