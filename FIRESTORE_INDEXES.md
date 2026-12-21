# Olmart Firestore Indexes Configuration

This document specifies all **44** composite indexes deployed in `firestore.indexes.json` across every Olmart domain (Security & Identity, Marketplace Catalog, Orders & Transactions, Real Estate Olma Immo, Unified Messaging, Disputes & Support, Marketing/Ads/Newsletter, and Olma Artisans).

---

## 📋 Comprehensive Composite Indexes Directory (44 indexes)

### 1. 🔐 Security & Identity (`users`, `login_history`) — 5 indexes
- `users`: `role` (ASC), `createdAt` (DESC) — Filter users by role with chronological sort.
- `users`: `status` (ASC), `createdAt` (DESC) — Filter pending/active accounts chronologically.
- `users`: `role` (ASC), `status` (ASC), `createdAt` (DESC) — Targeted admin seller onboarding queues.
- `users`: `role` (ASC), `totalRevenue` (DESC) — Top seller and artisan leaderboards.
- `login_history`: `userId` (ASC), `timestamp` (DESC) — Fast paginated user connection log lookups.

### 2. 🛍️ Marketplace Catalog & Store Follows (`products`, `user_store_follows`) — 5 indexes
- `products`: `sellerId` (ASC), `createdAt` (DESC) — Seller store product inventory view.
- `products`: `status` (ASC), `createdAt` (DESC) — Moderation queue and published product feeds.
- `products`: `salesCount` (DESC) — Best-seller product ranking.
- `products`: `status` (ASC), `salesCount` (DESC) — Public best-seller feeds filtered by active status.
- `user_store_follows`: `sellerId` (ASC), `createdAt` (DESC) — Seller follower lists sorted chronologically.

### 3. 📦 Orders & Transactions (`orders`) — 6 indexes
- `orders`: `status` (ASC), `createdAt` (DESC) — Order fulfillment pipeline by status.
- `orders`: `userId` (ASC), `createdAt` (DESC) — Buyer order history.
- `orders`: `sellerId` (ASC), `createdAt` (DESC) — Single-seller direct order lookups.
- `orders`: `userId` (ASC), `status` (ASC), `createdAt` (DESC) — Buyer filtered order history.
- `orders`: `sellerId` (ASC), `status` (ASC), `createdAt` (DESC) — Seller filtered orders.
- `orders`: `sellerIds` (CONTAINS / Array), `createdAt` (DESC) — Multi-seller split order routing and velocity checks.

### 4. 🏢 Real Estate (`real_estate_properties`, `real_estate_bookings`, `real_estate_visits`) — 11 indexes
- `real_estate_properties`: `status` (ASC), `location.geohash` (ASC) — Geospatial bounding box searches.
- `real_estate_properties`: `status` (ASC), `location.wilaya` (ASC), `createdAt` (DESC) — Regional listing searches.
- `real_estate_properties`: `status` (ASC), `propertyType` (ASC), `createdAt` (DESC) — Type filtering (villa, appartement, etc.).
- `real_estate_properties`: `status` (ASC), `listingType` (ASC), `createdAt` (DESC) — Listing mode (vente, location, etc.).
- `real_estate_properties`: `ownerId` (ASC), `createdAt` (DESC) — Owner properties dashboard.
- `real_estate_properties`: `ownerId` (ASC), `status` (ASC), `createdAt` (DESC) — Owner status-filtered properties.
- `real_estate_bookings`: `propertyId` (ASC), `status` (ASC) — Booking availability checks.
- `real_estate_bookings`: `tenantId` (ASC), `createdAt` (DESC) — Tenant booking history.
- `real_estate_bookings`: `ownerId` (ASC), `createdAt` (DESC) — Owner booking requests.
- `real_estate_visits`: `ownerId` (ASC), `createdAt` (DESC) — Owner property visit schedules.
- `real_estate_visits`: `visitorId` (ASC), `createdAt` (DESC) — Visitor schedule history.

### 5. 💬 Unified Messaging & Notifications (`conversations`, `user_notifications`) — 4 indexes
- `conversations`: `participants` (CONTAINS / Array), `updatedAt` (DESC) — User inbox message threads.
- `conversations`: `participants` (CONTAINS / Array), `type` (ASC), `updatedAt` (DESC) — User inbox filtered by channel type.
- `conversations`: `type` (ASC), `updatedAt` (DESC) — Channel filtering (order, support, direct).
- `user_notifications`: `recipientId` (ASC), `createdAt` (DESC) — Paginated user notification feeds.

### 6. ⚖️ Disputes & Support (`disputes`, `disputeMessages`, `supportTickets`, `supportMessages`) — 6 indexes
- `disputes`: `sellerId` (ASC), `createdAt` (DESC) — Seller dispute list sorted chronologically.
- `disputes`: `buyerId` (ASC), `createdAt` (DESC) — Buyer dispute list sorted chronologically.
- `disputeMessages`: `disputeId` (ASC), `createdAt` (ASC) — Chronological dispute thread messages.
- `supportTickets`: `userId` (ASC), `createdAt` (DESC) — User support ticket history.
- `supportTickets`: `status` (ASC), `updatedAt` (DESC) — Admin support queue ordered by last update.
- `supportMessages`: `ticketId` (ASC), `createdAt` (ASC) — Chronological support ticket thread messages.

### 7. 📣 Marketing, Sponsored Ads & Newsletter (`coupons`, `sponsored_campaigns`, `newsletter_subscribers`) — 6 indexes
- `coupons`: `isActive` (ASC), `createdAt` (DESC) — Active promotions sorted chronologically.
- `coupons`: `sellerId` (ASC), `isActive` (ASC) — Seller active coupon lookups.
- `sponsored_campaigns`: `placement` (ASC), `moderationStatus` (ASC) — Public ad slot retrieval by placement and moderation status.
- `sponsored_campaigns`: `productId` (ASC), `moderationStatus` (ASC), `status` (ASC) — Active campaign deduplication and moderation checks per product.
- `newsletter_subscribers`: `active` (ASC), `__name__` (ASC) — Cursor-paginated active subscriber batches.
- `newsletter_subscribers`: `active` (ASC), `segment` (ASC), `__name__` (ASC) — Cursor-paginated segmented subscriber batches.

### 8. 🛠️ Olma Artisans (`artisan_job_broadcasts`) — 1 index
- `artisan_job_broadcasts`: `status` (ASC), `createdAt` (DESC) — Active artisan job broadcasts sorted chronologically.

---

## 🛠️ How to deploy the indexes

### Method A: Firebase CLI
Deploy the local configuration defined in `firestore.indexes.json`:

```bash
firebase deploy --only firestore:indexes
```

### Method B: Firebase Console Auto-Link
If a complex query fails during runtime, Firestore outputs a direct provisioning URL in the server or browser logs. Clicking this link pre-fills the configuration directly in the Google Cloud / Firebase console.
