# Security Specification — Jugueterías Coney

## Phase 0: Data Invariants
1. **Master Gate & PII Isolation**: All customer PII (`clients`, `followUps`, `alerts`), `promotions`, and `settings` live strictly under `/users/{userId}/...`. Access requires `request.auth != null && request.auth.uid == userId`, and every subcollection document must carry `ownerId == userId`. Parent `/users/{userId}` existence is enforced on document operations.
2. **Email Verification Mandate**: All writes (`create`, `update`, `delete`) require `request.auth.token.email_verified == true`.
3. **Referential Integrity**: Every `ClientFollowUp` and `WhatsAppAlert` created must reference an existing (or same-batch created) `Client` under `/users/{userId}/clients/{clientId}` (`existsAfter`), and `WhatsAppAlert` must reference an existing/same-batch `Promotion` under `/users/{userId}/promotions/{promotionId}`.
4. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on `create` and cannot be modified on `update`. `updatedAt` must equal `request.time` on both `create` and `update`. `ownerId`, `uid`, and `id` are immutable after creation.
5. **Volumetric & Schema Strictness**: Every string field enforces `.size()` limits matching `firebase-blueprint.json`; `keys().hasAll(...)` + `keys().hasOnly(...)` block shadow/ghost fields on `create`; `affectedKeys().hasOnly(...)` restricts fields on every `update` action.
6. **Zero Blanket List Reads**: `allow list` never delegates filtering to the client and never calls `get()`/`exists()`; it enforces `resource.data.ownerId == request.auth.uid`.

## The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Read/Write**: `GET /users/userA/clients/cli-01` with `auth = null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `CREATE /users/userA/clients/cli-01` with `auth.uid = 'userA'` and `token.email_verified = false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant PII Read**: `GET /users/userA/clients/cli-01` with `auth.uid = 'userB'` (`email_verified: true`) -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: `CREATE /users/userA/clients/cli-99` by `userA` with `{ ownerId: "userB", ... }` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: `CREATE /users/userA/clients/cli-99` by `userA` including `{ isAdmin: true, ...validFields }` -> `PERMISSION_DENIED`.
6. **Orphaned Follow-Up Record**: `CREATE /users/userA/followUps/seg-99` by `userA` with `clientId: "non-existent-client"` -> `PERMISSION_DENIED`.
7. **Orphaned WhatsApp Alert**: `CREATE /users/userA/alerts/wsp-99` by `userA` with `promotionId: "non-existent-promo"` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: `CREATE /users/userA/promotions/promo-99` by `userA` with `createdAt: "2020-01-01T00:00:00Z"` (not `request.time`) -> `PERMISSION_DENIED`.
9. **Immutable Owner Tampering on Update**: `UPDATE /users/userA/clients/cli-01` by `userA` modifying `ownerId: "userB"` -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: `CREATE /users/userA/clients/invalid$id..` with special characters or `>128` chars -> `PERMISSION_DENIED`.
11. **Value Poisoning (Type/Range/Size)**: `UPDATE /users/userA/promotions/promo-01` setting `discountPct: 500` or `title: <200-char string>` -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping**: `LIST /users/userA/clients` by `userB` without owning `userA` -> `PERMISSION_DENIED`.
