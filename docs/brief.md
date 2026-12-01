# Consigliere Barbershop — Brief

Portfolio project by Agamemnon. What the product is and the rules agreed for it. How it is built: [design.md](design.md).

## Context
- Fictional brand: **Consigliere** (gangster-film theme). Footer: built by Agamemnon.
- Pricing, queue rules and membership follow a working barbershop in Samarinda; its name and logo are not used. No client yet.
- One brand, 3 branches in Samarinda. **Not multi-tenant.** Name, logo, and colors live in one config file.
- Goal: a portfolio piece that could genuinely be used.

## Principles
- People want a barber visit to be effortless (walk in, tell the cashier, sit down). The system adds convenience for those who want it and never makes things harder for those who don't.
- Customer web is **100% mobile-first**: fast, as few steps as possible, vertical top-to-bottom flow, no horizontal swiping, details expand downward when tapped.
- Staff and admin side must be just as easy: one tap per action, so the live queue stays accurate.

## Customer personas
1. **Shy:** wants to see every service, price, and barber without having to ask.
2. **Hates queuing:** wants to see the queue per barber and which branch is quiet, take a queue number and pay from their phone, and arrive right on time.
3. **Walk-in:** checks the queue on the counter tablet, registers at the cashier, leaves (e.g. to eat), comes back for their turn.
4. **Loyal to one barber:** wants to know which branch their barber is at today (barbers rotate between branches) and their days off.
5. **Owner:** wants to modernize and be a pioneer among barbershops.

## Pricing (from a real pricelist)
- **Haircut price depends on barber level:** Regular 80K, Senior 95K, Premium 110K, Executive 125K. A branch can mix levels (e.g. 1 executive, 1 senior, 3 regular).
- **Chemical:** toning 150K, coloring fashion from 300K, curly perm short 400K / long 600K, cold wave short 500K / long 700K, rootlift 90K, down perm 175K.
- **Refreshment:** peel of mask full face 50K, face refreshment 50K, hair refreshment 50K, ear candle 30K, wash & styling 35K, classic shaving 70K, peel of mask nose 25K.
- **Package:** Rootlift + Down Perm 250K.
- Patterns to support: price variants, "starting from" prices, packages, short description per service.
- Cashless only. WhatsApp number for complaints.

## Queue
- One queue per barber; online and walk-in customers share it.
- Online customers must pay first before they enter the queue (no fake bookings). Booking needs no account: name + WhatsApp number.
- If a customer is late when their turn comes: wait 5 minutes, then they move back **one** position only.

## Membership (real barbershop concept, made digital)
- Sign-up 30K: full name, date of birth, phone number, 6-digit PIN. Web login with phone number + PIN; WhatsApp OTP only for a forgotten PIN.
- Digital member card with a QR code the cashier scans.
- 1 point per multiple of 50K; 10 points = 50K off.
- 50% discount in the birthday month, haircuts only (confirmed with a real cashier). Chemical, refreshment and other services are not discounted. Keep it as an admin setting, defaulting to haircut only.
- Prepaid balance: top up 300K → 330K, top up 500K → 575K. Top-up packages and bonuses are set by admin. Top up at the cashier or by QRIS from the phone. Balance history is kept.
- Every membership number is editable by admin.
- If this is ever used for real: check Bank Indonesia rules on stored value / e-money first.

## The four parts of the system
1. **Customer web (phone):** services and prices; barbers per branch with level, schedule, and days off; live queue per barber; take a queue number and pay; member card, points, balance, birthday discount.
2. **Cashier screen (DESKTOP, wide screen):** one column per barber on duty that day; call / done buttons; add walk-in; scan member; take payment.
3. **Counter tablet (faces customers, display only):** queue per barber with estimated wait. No payment screen: payment runs on the EDC machine (card or QRIS), where the cashier enters the amount; the cashier marks it paid in the system.
4. **Admin/owner (desktop-first, still responsive so the owner can check today on a phone):** a real business back office, not just reservations: prices, services, packages; daily barber rotation between branches; days off; barber level promotions; membership and balance rules; revenue reports per branch, barber and service; customer counts; schedules.
- **One system:** one database and backend, with role-based views for customer, cashier, tablet and admin. No separate admin system.
- The barbershop TV keeps playing classy content (music, F1, etc.). A thin queue strip on the TV is optional and off by default.

## Later (not in the first version)
Hairstyle recommendation from a face photo, multi-tenant.
