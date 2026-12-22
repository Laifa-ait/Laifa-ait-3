# Security Summary

**Reviewed Files**: 52
**Issues Resolved**: 14

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Commission Unit Mismatch & Missing Category Precedence | `src/utils/money.ts`, `src/domains/order/services/orderPlacement.service.ts`, `src/domains/order/services/orderStatus.service.ts`, `src/domains/admin/services/adminProduct.service.ts` | 725, 221, 367 | Percentage commission rates (`5` for 5%) were multiplied directly as ratios (`500%`), causing silent 0 DA seller payouts, and category commissions from `settings/categories` were bypassed during checkout. | High | Fixed | Added `normalizeCommissionRate`, fail-closed `calculateCommissionBreakdown`, and `resolveCommissionHierarchy` (seller > category > 10% global) in `src/utils/money.ts`, wired cached category rates into order placement, and added a dry-run migration script. |
| Escrow Confirmation Bypass in Firestore Rules | `firestore.rules`, `src/tests/escrowConfirmationSecurity.test.ts` | 308, 366 | `orders/{orderId}` update rules blocked status and payment fields but omitted `confirmedByBuyer` and payout fields, allowing client-side confirmation tampering. | High | Fixed | Added `confirmedByBuyer`, `confirmedByBuyerAt`, `deliveryPhoto`, `payoutAmount`, `sellerEarned`, `commissionAmount`, `commissionRateApplied`, `escrowReleasedAt`, and `disputeStatus` to forbidden update keys, added an append-only buyer-only `orders/{orderId}/confirmations/{uid}` sub-collection rule, and added a dedicated security test suite. |
| Permissive Production CSP Framing & WebSockets | `src/middlewares/security.ts` | 141, 166 | Production CSP allowed third-party Google/AI Studio domains in `frame-ancestors` and bare `ws:`/`wss:` in `connect-src`. | High | Fixed | Restricted production `frame-ancestors` to `'self'`, `olmart.dz`, and `www.olmart.dz` (opt-in preview flag only), and removed bare `ws:`/`wss:` from production `connect-src`. |
| IP Spoofing & Unauthenticated Quota Burn | `src/domains/marketing/analytics.routes.ts`, `src/domains/seller/shopPublic.routes.ts`, `src/middlewares/rateLimiters.ts` | 168, 183 | Sponsorship tracking and VIP prelaunch password checks read untrusted `x-forwarded-for.split(",")[0]`, and sponsorship tracking accepted unauthenticated Firestore writes. | High | Fixed | Switched client IP extraction strictly to Express `req.ip` across both endpoints, added `sponsorshipTrackLimiter` (30 req/min), and enforced `authenticateToken`. |
| Public Shop Coupons Enumeration | `src/domains/seller/shopPublic.routes.ts`, `src/middlewares/rateLimiters.ts`, `firestore.indexes.json` | 133 | `GET /api/v1/public/shops/:sellerId/coupons` had no dedicated rate limiter and ran an unbounded Firestore query. | Medium | Fixed | Applied `publicCouponsLimiter` (20 req / 5 min per IP), bounded Firestore query to `.limit(20)` with max 10 active public coupons returned, kept private coupon filtering active, and added the `(sellerId, isActive)` composite index. |
| Unbounded Product Catalog Fallback Reads | `src/domains/product/controllers/productCatalog.controller.ts` | 252, 383 | Fallback queries fetched up to 200–250 documents in memory on unindexed or filtered catalog paths. | Medium | Fixed | Replaced all `.limit(200)` and `.limit(250)` calls with bounded caps derived from `offset + limit` capped strictly at 100. |
| Firebase App Check Missing Protection | `src/lib/appCheck.ts`, `src/lib/firebase.ts`, `src/lib/api.ts`, `src/middlewares/appCheck.ts`, `app.ts`, `.env.example` | — | API traffic and Firebase client requests lacked App Check attestation to deter automated scraping and token abuse. | Medium | Fixed | Implemented client `ReCaptchaEnterpriseProvider` initialization, automatic `X-Firebase-AppCheck` header injection on API calls, and Express verification middleware with `APP_CHECK_MONITOR` and fail-closed `APP_CHECK_ENFORCE` modes. |
| Missing 2FA on Sensitive Admin Mutations | All mutating routers under `src/domains/admin/routes/` + admin write routes in `src/domains/ai/ai.routes.ts` | — | Numerous admin mutation endpoints did not enforce `require2FA`. | Medium | Fixed | Applied `require2FA` middleware uniformly across all mutating admin routes. |
| Internal Error Details Exposed on HTTP 500 | All controllers & routers under `src/domains/` (27 files) | — | Raw `error.message` strings were returned to API clients on unexpected HTTP 500 errors across domain endpoints. | Medium | Fixed | Logged raw error details server-side via `safeLogger.error` and returned generic client-safe error messages on every HTTP 500 path (0 remaining leaks). |
| Case Mismatch Hiding Return Disputes | `src/domains/order/controllers/OrderDisputeController.ts`, `src/services/adminRepository.ts` | 359, 104 | Buyer return requests wrote `'RETURN_REQUESTED'` while the admin dashboard queried `"return_requested"`. | Medium | Fixed | Standardized writes to `"return_requested"` and updated the admin counter query to include both lowercase and legacy uppercase values. |
| Global Client Error Suppression Script | `index.html`, `public/ws-filter.js` | 6 | An early `<script>` suppressed unhandled rejections and runtime errors via `stopImmediatePropagation()`. | Low | Fixed | Removed `<script src="/ws-filter.js">` from `index.html` and deleted `public/ws-filter.js`. |
| Non-Reproducible Container Builds & Node Engine Drift | `Dockerfile`, `package.json` | 2, 34 | Unpinned `node:22-alpine` tags, `apk upgrade --no-cache`, `|| npm install` fallbacks, and `engines.node >=20` created build and runtime drift. | Low | Fixed | Pinned both stages to `node:22-alpine@sha256:1314fb30...`, removed `apk upgrade` and `|| npm install`, enforced `npm ci`, and aligned `engines.node` to `>=22.18.0`. |
| Missing Firestore Composite Indexes | `firestore.indexes.json` | 273, 298 | Multi-field queries on `sponsored_campaigns`, `user_store_follows`, `supportTickets`, and `coupons` lacked index declarations. | Low | Fixed | Added composite index definitions matching all active backend queries. |
| Environment Database ID Fail-Closed Guard | `config/firestore-databases.json`, `Dockerfile`, `cloudbuild.yaml`, `.cloudbuild/staging.yaml`, `src/lib/firebase.ts`, `src/config/firebase-admin.ts` | 91 | Firestore database IDs were duplicated across configs and missing production `FIREBASE_DATABASE_ID` fell back silently. | High | Fixed | Centralized environment targets in `config/firestore-databases.json` (production: `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`, staging/test: `(default)`) and enforced fail-closed startup in `src/config/firebase-admin.ts` when `NODE_ENV === "production"` lacks `FIREBASE_DATABASE_ID` or fails named DB mapping. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Financial Integrity | `src/utils/money.ts` | Normalizes percentage and ratio commission rates, applies seller > category > global (10%) precedence, and rejects out-of-range rates fail-closed before any payout is recorded. |
| Escrow Access Control | `firestore.rules` | Blocks client SDK writes to buyer receipt confirmation and settlement fields on `orders/{orderId}`. |
| Browser Framing & Transport Policy | `src/middlewares/security.ts` | Enforces nonce-based production CSP, strict `frame-ancestors`, and explicit Firebase WebSocket hosts. |
| Admin Authentication & 2FA | `src/middlewares/auth.ts`, `src/domains/admin/routes/*` | Enforces token verification, server-verified admin role checks, and session-scoped `require2FA` on all mutating admin routes. |
| Error Handling Hygiene | `src/domains/**` | Strips raw internal exception strings from all HTTP 500 responses while preserving structured server-side `safeLogger.error` logging. |
| Audit & Anti-Abuse Controls | `src/domains/marketing/analytics.routes.ts` | Uses Express trusted proxy IP resolution, bounded 60-second deduplication, strict rate limiting, and token authentication. |

## PoC Verification

### 1. Commission Rate Normalization (5% on 10,000 DA Order)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Financial Calculation Unit Mismatch |
| Impact | High |
| Affected File | `src/domains/order/services/orderPlacement.service.ts:724`, `src/domains/order/services/orderStatus.service.ts:224` |
| Test Scenario | Shop document with `commissionRate: 5` (percentage) on a 10,000 DA order, plus malicious/corrupted `commissionRate: 150` |

#### How It Was Fixed
Centralized commission parsing in `calculateCommissionBreakdown` (`src/utils/money.ts`), converting values in `(1, 100]` to ratios (`raw / 100`) and throwing an error whenever a rate exceeds 100% or commission exceeds net merchandise.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `shop.commissionRate = 5` enters `calculateCommissionBreakdown(10_000, 5)` | Value enters normalizer |
| 2 | `normalizeCommissionRate(5)` detects `raw > 1 && raw <= 100` and returns `0.05` | Normalized to 5% ratio |
| 3 | Computes `commissionAmount = 500`, `sellerEarned = 9_500`; `raw = 150` throws immediately | **Handled Safely** |

#### Conclusion
**Fix Verified** - Percentage commission rates no longer zero out seller earnings, and invalid rates abort transactions fail-closed.

### 2. Escrow Confirmation Tampering on `orders/{orderId}`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Field-Level Access Control in Firestore Rules |
| Impact | High |
| Affected File | `firestore.rules:308` |
| Test Scenario | Seller client SDK attempts `updateDoc(orderRef, { confirmedByBuyer: true })` before calling status transition to `delivered` |

#### How It Was Fixed
Extended the immutable field deny-list in `firestore.rules` for `orders/{orderId}` to explicitly forbid non-admin updates to `confirmedByBuyer`, `confirmedByBuyerAt`, `deliveryPhoto`, and all payout/commission settlement fields.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-admin update touches `confirmedByBuyer` on `orders/{orderId}` | Evaluated by `allow update` rule |
| 2 | `!incoming().diff(existing()).affectedKeys().hasAny([... 'confirmedByBuyer' ...])` evaluates to `false` | Rule rejects write |
| 3 | Firestore denies the client mutation before any server payout check can see `confirmedByBuyer == true` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Only server-side Admin SDK transactions or administrators can record buyer receipt confirmation and payout figures.

### 3. Sponsorship Analytics `X-Forwarded-For` Spoofing & Unauthenticated Writes

#### Summary
| Field | Value |
|---|---|
| Issue Type | Header Spoofing & Missing Authentication / Rate Limit |
| Impact | High |
| Affected File | `src/domains/marketing/analytics.routes.ts:171` |
| Test Scenario | Unauthenticated POST to `/api/v1/sponsorship/analytics/track` with forged header `X-Forwarded-For: 1.2.3.4` |

#### How It Was Fixed
Removed direct `x-forwarded-for` parsing in favor of Express `req.ip`, added `sponsorshipTrackLimiter` (30 req/min), and applied `authenticateToken` to the endpoint.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Forged request hits `POST /api/v1/sponsorship/analytics/track` | Enters `sponsorshipTrackLimiter` then `authenticateToken` |
| 2 | Missing valid Bearer token is rejected with HTTP 401; authenticated calls resolve IP solely via `req.ip` | Header spoofing ignored |
| 3 | Deduplication key binds to real trusted IP and bounded 60s TTL cache | **Handled Safely** |

#### Conclusion
**Fix Verified** - Attackers can neither bypass deduplication by spoofing `X-Forwarded-For` nor burn Firestore write quota anonymously.

### 4. Firebase App Check Enforcement on `/api/v1`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Application Attestation on API Endpoints |
| Impact | Medium |
| Affected File | `src/middlewares/appCheck.ts:27`, `app.ts:129`, `src/lib/appCheck.ts:20`, `src/lib/api.ts:77` |
| Test Scenario | Automated bot sends unattested requests to `/api/v1/protected` with `APP_CHECK_ENFORCE=true` while health probes still hit `/healthz` |

#### How It Was Fixed
Implemented client `ReCaptchaEnterpriseProvider` initialization, automatic `X-Firebase-AppCheck` header attachment in `src/lib/api.ts`, and `appCheckMiddleware` mounted on `/api/v1` supporting safe rollout (`APP_CHECK_MONITOR=true`) and fail-closed enforcement (`APP_CHECK_ENFORCE=true`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Bot calls `/api/v1/protected` without `X-Firebase-AppCheck` or with a forged token | Enters `appCheckMiddleware` |
| 2 | `admin.appCheck().verifyToken()` is absent/rejects while `APP_CHECK_ENFORCE=true` | Returns HTTP 401 without leaking internal token error text |
| 3 | Legitimate browser client attaches verified `X-Firebase-AppCheck` token; Cloud Run probes hit `/healthz` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Verified by `src/tests/appCheck.test.ts` across passthrough, monitoring, fail-closed enforcement, valid token pass, and health probe bypass modes.

