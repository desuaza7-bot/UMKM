# Security Specification — Belanja UMKM Tugu Selatan

## 1. Data Invariants
1. **User Role Integrity**: Every user document in `/users/{userId}` has strict schema keys, non-spoofable `uid == userId`, and self-registration is locked to `role == 'pembeli'` unless performed by the verified Admin (`desuaza7@gmail.com` or an Admin record).
2. **Product Ownership**: Every product in `/products/{productId}` references a valid `merchantId`. Pedagang can only create/update/delete products where `merchantId == request.auth.uid`; Admin can manage all products. Inactive products (`isActive == false`) are hidden from public reads.
3. **Order Relational & State Integrity**: Every order in `/orders/{orderId}` must reference an existing `/products/{productId}` document (`exists()`), enforce `request.time` for `createdAt`/`updatedAt`, lock `customerId`, `merchantId`, `productId`, and `createdAt` against modification, and prevent updates once an order reaches terminal state (`selesai` or `dibatalkan`) except by Admin.
4. **PII Isolation**: User PII (`email`, `phone`) and customer delivery addresses (`customerPhone`, `deliveryAddress`) are never publicly readable; `/users/{userId}` is restricted to owner or Admin, and `/orders/{orderId}` is restricted to Admin, the order's `customerId`, the order's `merchantId`, or the assigned/eligible `driverId`.

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Privilege Escalation**: Creating `/users/{uid}` with `role: 'admin'` as a non-admin user.
2. **Role Tampering on Update**: Updating `/users/{uid}` to change `role` from `'pembeli'` to `'pedagang'` or `'admin'`.
3. **Unverified Email Bypass**: Attempting write with `request.auth.token.email == 'desuaza7@gmail.com'` when `email_verified == false`.
4. **Shadow Field Injection**: Creating `/products/{id}` with an extra ghost key `isVerified: true`.
5. **Cross-Merchant Product Hijack**: Pedagang A updating Pedagang B's product (`existing().merchantId != request.auth.uid`).
6. **Orphaned Order Creation**: Creating `/orders/{id}` with a non-existent `productId`.
7. **Client Timestamp Forgery**: Creating `/orders/{id}` with backdated `createdAt != request.time`.
8. **Order Terminal State Tampering**: Driver or Pedagang updating an order whose `status == 'selesai'`.
9. **Driver Price Manipulation**: Driver updating `totalAmount` or `unitPrice` while marking delivery `dikirim`.
10. **PII Scraping via List**: Non-admin user calling `list` on `/users` or listing orders belonging to another merchant/customer.
11. **ID Poisoning**: Creating a document with a 500-character ID or invalid characters (`../admin`).
12. **Blanket Delete**: Non-admin user attempting to delete an order in `/orders/{id}`.
