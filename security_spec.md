# SMART FARMER — Firestore Security Specification

## Data Invariants
1. A user cannot self-assign `admin` role during registration (`users/{userId}` restricts creation to `farmer` or `buyer`).
2. Personally identifiable information (`phone`, `email`, `fullAddress`) lives strictly in `privateContacts/{userId}` and is readable only by its owner or a verified admin.
3. Public discovery collections (`farmerProfiles`, `buyerProfiles`, `listings`, `buyerRequirements`) contain zero phone numbers, emails, or home street addresses.
4. One mobile number maps to one account via `phoneIndex/{phoneKey}` with immutable ownership and no updates.
5. Private operational records (`lands`, `crops`, `soilReports`, `expenses`, `notifications`) strictly scope `get` and `list` to `resource.data.ownerId == request.auth.uid` (or `recipientId`).
6. Two-party trade records (`offers`, `videoCalls`, `agreements`, `payments`, `orders`) strictly scope `get` and `list` to `farmerId` or `buyerId`.
7. All timestamp fields require server-assigned `request.time`.
8. Unverified email tokens cannot write PII or trade documents (`email_verified == true` or `phone_number != null`).
9. Clients cannot mark advance payments as settled/paid (`payments.status` only allows `awaiting_gateway`, `pending_verification`, `cancelled`).
10. Contact form submissions allow public `create` with `status == 'new'` but restrict `read`/`update`/`delete` to admins.

## Adversarial Test Cases ("Dirty Dozen")
1. Self-assigned admin role on `users/{uid}` create -> DENIED.
2. Spoofed unverified admin email (`email_verified: false`) -> DENIED.
3. Cross-user read of `privateContacts/{otherUid}` -> DENIED.
4. Cross-user write to `lands/{id}` with forged `ownerId` -> DENIED.
5. Shadow field injection (`isVerified: true`) on `listings/{id}` create -> DENIED.
6. Duplicate mobile number registration in `phoneIndex/{phoneKey}` -> DENIED.
7. Buyer mutating `pricePerKg` directly on an already `accepted` offer -> DENIED.
8. Client forging `payments.status: "paid"` on `payments/{id}` -> DENIED.
9. Unscoped `list` query on `orders` by non-participant -> DENIED.
10. Injecting 10KB document ID into `crops/{hugeId}` -> DENIED (`isValidId`).
11. Backdating `createdAt` timestamp from client clock -> DENIED (`request.time`).
12. Reading `contactMessages` as a standard farmer/buyer -> DENIED.
