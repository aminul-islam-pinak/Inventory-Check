# GadgetFiya Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document in `/products/{productId}` must have a valid ID (`^[a-zA-Z0-9_-]{1,128}$`), a non-empty `name` (`<= 200` chars), a valid uppercase `category` (`<= 60` chars), `stock` in `['available', 'out_of_stock']`, `tag` in `['none', 'offer', 'new', 'hot']`, and server-enforced `createdAt`/`updatedAt` timestamps.
2. Only verified store admins (bootstrapped owner `aminulislam2025.skz@gmail.com` with `email_verified == true` or a UID listed in `/admins/{uid}` with `email_verified == true`) may create, update, or delete `/products`, `/storeSettings`, or `/admins`.
3. Public storefront visitors may read `/products` and `/storeSettings/public` without exposing `/admins` or allowing arbitrary writes.
4. `createdAt` and `updatedBy` integrity: `createdAt` is immutable after creation, `updatedBy` must equal `request.auth.uid`, and `updatedAt` must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `create` on `/products/p1`
2. Authenticated non-admin user `create` on `/products/p1`
3. Unverified email spoof (`email: "aminulislam2025.skz@gmail.com"`, `email_verified: false`) attempting `create` on `/products/p1`
4. Shadow field injection (`isFeatured: true`) on `/products/p1` create
5. Shadow field injection (`extra: "hack"`) on `/products/p1` update
6. Invalid stock value (`stock: "unlimited"`) on `/products/p1` update
7. Oversized `name` (`> 200` chars) or `imageUrl` (`> 2000` chars) resource poisoning
8. Forged `createdAt` timestamp (client-provided past/future date instead of `request.time`)
9. Mutating `createdAt` during an `update` on `/products/p1`
10. Spoofed `updatedBy` (`updatedBy: "other-uid"`) on `/products/p1` write
11. Invalid path ID (`productId` > 128 chars or containing `$` / spaces)
12. Non-admin `list` or `create` on `/admins/hackerUid`
