# Mero Store Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Public Catalog Integrity (`/products/{productId}`)**: Anyone may browse (`get`/`list`) products, but only a verified store admin (`isAdmin()`) may create, update, or delete products.
2. **Order PII Isolation (`/orders/{orderId}`)**: Orders contain `customerName`, `phone`, and `address`. No user may read or list another user's orders unless `isAdmin()`.
3. **Order Ownership & Lifecycle Integrity**: On `create`, `userId` must equal `request.auth.uid`, `status` must start at `'pending'`, and `createdAt == updatedAt == request.time`. Members may only transition their own `'pending'` order to `'cancelled'`. Terminal states (`'delivered'`, `'cancelled'`) are locked against non-admin updates.
4. **Member Profile Isolation (`/users/{userId}`)**: Users may only read/create/update their own profile document (`request.auth.uid == userId`). `wishlist` is strictly bounded to `<= 50` entries. No email or phone PII is stored in user profiles.
5. **Product Requests (`/productRequests/{requestId}`)**: Contains zero PII. `visibility == 'public'` requests may be read by the community; `visibility == 'private'` requests are restricted to the author and admins. Only admins may modify `status` or `adminReply`.
6. **Privilege Escalation Prevention (`/admins/{adminUid}`)**: Non-admins cannot read, create, modify, or delete admin records.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Spoofed Order Owner**: Unauthenticated or user `B` attempts to create `/orders/order_1` with `userId: "user_A"`. Expected: `PERMISSION_DENIED`.
2. **Order Status Jump on Create**: User `A` creates `/orders/order_2` with `status: "delivered"`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Product**: Non-admin or admin sends `{ ...validProduct, isVerified: true }` to `/products/prod_1`. Expected: `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Caller sets `token.email = "elgebalya6@gmail.com"` with `email_verified: false` to delete a product. Expected: `PERMISSION_DENIED`.
5. **Cross-User Order Read (PII Leak)**: User `B` attempts `get` on `/orders/order_of_A`. Expected: `PERMISSION_DENIED`.
6. **Blanket Order List Scraping**: User `B` queries `/orders` without `where('userId', '==', 'user_B')`. Expected: `PERMISSION_DENIED`.
7. **Terminal State Overwrite**: User `A` attempts to change their `'delivered'` or `'cancelled'` order back to `'pending'`. Expected: `PERMISSION_DENIED`.
8. **Value Poisoning on Update**: User `A` updates their order's `status` with a boolean `true` or 5KB string. Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User `A` creates a product request with a forged past timestamp `createdAt` (`!= request.time`). Expected: `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Caller targets `/products/` with a 150-char document ID containing spaces or `$`. Expected: `PERMISSION_DENIED`.
11. **Unbounded Wishlist Array Bomb**: User `A` updates `/users/user_A` with 100 entries in `wishlist`. Expected: `PERMISSION_DENIED`.
12. **Self-Assigned Admin Escalation**: User `A` attempts `setDoc(/admins/user_A, { role: 'admin' })`. Expected: `PERMISSION_DENIED`.
