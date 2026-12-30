# PRODUCT.md — LIEM BARBER SHOP MULTI-CHAIN OS V6.0 TITANIUM

## Product Identity
- **Product:** LIEM BARBER SHOP — Multi-Chain O2O Booking, POS & Franchise Command OS (Since 2015)
- **Category:** Vertical Multi-Branch Luxury Grooming SaaS & O2O Operations OS
- **Canonical Production URL:** `https://liembarbershop-os.pages.dev/`
- **Footprint:** 21 real branches across TP. Hồ Chí Minh (15), Biên Hòa (1), and Hà Nội (5)
- **Target Audiences & Modes:**
  1. **Surface A (`/book` — Mode: Persuade · Mobile-First):** Walk-in & returning gentlemen booking a haircut in <= 30 seconds from mobile/Zalo/Chrome.
  2. **Surface B (`/pos` — Mode: Operate · Landscape Tablet 1024x768+):** Barbers, chemical specialists, receptionists, and cashiers managing live chairs, walk-in queue, chemical timers, itemized tickets, EMVCo VietQR settlement, and 58/80mm thermal receipts.
  3. **Surface C (`/hq` — Mode: Operate/Read · Desktop Console):** Brand founder, branch managers, and accountants reconciling branch revenue, multi-entity MST taxpayers, commissions, audit logs, and HMAC-verified backups.
  4. **Surface D (`/queue` — Mode: Read · Waiting-Room Display):** High-contrast live waiting-room board for clients in the shop.

## Non-Negotiable Product Invariants
- Zero client-side auth bypasses; zero plaintext PINs in UI or client bundles.
- Every financial event is branch-scoped (`branchId`), staff-ID-scoped (`stylistId`), Vietnam-time (`Asia/Ho_Chi_Minh`), integer VND, and idempotent (`idempotencyKey`).
- Offline-first resilience via Dexie IndexedDB with explicit offline/pending indicators; electronic transfer confirmation requires explicit verification (never faked offline).
- Compliant with Vietnam Law 91/2025/QH15 (PDPL consent separation) and Decree 254/2026/ND-CP (Taxpayer/MST + E-Invoice MTT adapter architecture).
