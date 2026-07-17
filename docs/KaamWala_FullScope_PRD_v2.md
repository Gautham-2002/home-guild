# KaamWala — Full Scope Product Requirements Document
**Version:** 2.0 (Full Product Vision)
**Author:** Founder
**Date:** June 2026
**Status:** Internal Strategy Document — Stakeholder Discussion
**Companion to:** KaamWala MVP PRD v1.0

---

> **How to read this document**
> This PRD covers the complete product from Day 1 through a 3-year horizon. It is organized into phases so any reader can clearly see what is being built now versus later. Every feature in this document either already exists in the MVP PRD (marked **[MVP]**) or is a post-MVP scope item. Post-MVP features are tagged **[Phase 2]** (months 7–18) or **[Phase 3]** (months 19–36+).

---

## Table of Contents

1. Product Philosophy & Principles
2. Full Product Architecture Overview
3. User Personas (Complete)
4. Customer App — Full Scope
5. Worker App — Full Scope
6. Worker Web Portal
7. Business / Enterprise App
8. AI & Intelligence Layer
9. Analytics & Reporting — Platform Level
10. Analytics — Worker Dashboard
11. Analytics — Customer Dashboard
12. Admin & Operations Platform
13. Trust, Safety & Compliance Framework
14. Notifications & Communication System
15. Payments, Wallet & Financial Services
16. Worker Welfare & Benefits Layer
17. Regulatory Compliance Framework
18. API & Integration Architecture
19. Tech Stack — Full Architecture
20. Data Model Overview
21. Pricing & Monetization — Full Model
22. Growth & Retention Systems
23. Internationalization & Localization
24. Security Architecture
25. Full Feature Roadmap (36-Month)
26. KPIs — Complete Metrics Framework
27. Risk Register — Full Scope
28. Glossary

---

## 1. Product Philosophy & Principles

Every product decision at KaamWala must be evaluated against these non-negotiable principles:

### Principle 1: The Worker is a Brand, Not a Commodity
No feature will be built that strips identity, pricing power, or reputation from a worker. Workers own their reviews, their portfolio, and their customer relationships. If a worker leaves KaamWala, their history and reputation travel with them (portable reputation, post-Phase 3).

### Principle 2: Radical Transparency, Both Directions
Customers see real prices from real workers before committing. Workers see exactly how much commission is taken and why. No opaque algorithms that silently penalize either side.

### Principle 3: Quality Over Growth Speed
We will not expand a city until the NPS in that city exceeds 55. We will not onboard a worker unless they pass KYC. Fast growth that breaks trust is not growth — it is destruction.

### Principle 4: Design for the Phone, for India, in Telugu/Hindi
The primary device is a ₹8,000 Android phone on a 4G connection. Every flow must work in Telugu, Hindi, and English. Every screen must load in under 2 seconds on a 4G connection with 50KB/s bandwidth.

### Principle 5: Earn Compliance, Don't Fight It
India's gig worker regulatory landscape is evolving rapidly. Rather than treat regulation as a threat, we proactively build compliance infrastructure — welfare funds, dispute resolution committees, transparent contracts — so regulation becomes a competitive advantage, not a liability.

---

## 2. Full Product Architecture Overview

KaamWala is a multi-sided marketplace with five distinct product surfaces:

```
┌──────────────────────────────────────────────────────────────────────┐
│                        KAAMWALA PLATFORM                             │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────┐  ┌────────────┐  │
│  │  Customer   │  │  Worker     │  │ Business / │  │   Admin /  │  │
│  │  Mobile App │  │  Mobile App │  │ Enterprise │  │  Ops Panel │  │
│  │  [iOS/Android]│ │ [iOS/Android]│ │ Web + App  │  │  (Web)     │  │
│  └──────┬──────┘  └──────┬──────┘  └─────┬──────┘  └─────┬──────┘  │
│         │                │               │                │         │
│  ┌──────▼────────────────▼───────────────▼────────────────▼──────┐  │
│  │                     Core Platform API (REST + GraphQL)         │  │
│  └──────────────────────────────┬─────────────────────────────── ┘  │
│                                 │                                    │
│  ┌──────────────────────────────▼────────────────────────────────┐  │
│  │                     Intelligence Layer (AI/ML)                 │  │
│  │   Matching Engine │ Pricing Intelligence │ Demand Forecasting  │  │
│  │   Fraud Detection │ Review Sentiment NLP │ Churn Prediction    │  │
│  └───────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │   Payments &     │  │  Notifications & │  │  Analytics &     │  │
│  │   Wallet Layer   │  │  Comms Engine    │  │  Data Platform   │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 3. User Personas (Complete)

### Persona 1: Priya — The Urban Homeowner [MVP]
- **Profile:** 32, married, IT professional, Kondapur Hyderabad, dual income household
- **Devices:** iPhone 14, MacBook at work
- **Behavior:** Books everything digitally — Swiggy, Amazon, Uber. Pays UPI instantly.
- **Pain:** Had a plumber ghost her twice. Urban Company too expensive for minor jobs.
- **Goal:** Reliable professional, transparent pricing, done quickly, no negotiating at the door
- **KaamWala use:** Posts a job, compares 3 bids, picks the best rated at fair price, re-books same worker

### Persona 2: Ramu — The Skilled Gig Worker [MVP]
- **Profile:** 34, electrician, from Nalgonda, living in Hyderabad, finds work via WhatsApp
- **Devices:** Redmi 10 (Android), WhatsApp primary communication
- **Behavior:** Gets 2–3 jobs a week through contacts, wants more, hates commissions
- **Pain:** Urban Company blocked his ID for a 4-star rating. No control. Onboarding cost ₹45,000.
- **Goal:** Steady work, set his own price, build a reputation, not feel like an employee
- **KaamWala use:** Sets up profile with portfolio, sets rate, gets bids, builds his 5-star record

### Persona 3: Venkat — The Building Manager [Phase 2]
- **Profile:** 45, manages a 200-unit apartment complex in Gachibowli
- **Devices:** Android mid-range, desktop at office
- **Behavior:** Needs 10–15 service jobs/month — plumbing, electrical, cleaning
- **Pain:** Coordinating multiple vendors is a nightmare. No consolidated billing. Workers don't show up.
- **Goal:** One platform, one invoice, trusted workers, monthly reporting
- **KaamWala use:** Business account, dedicated workers, monthly contract, consolidated invoices

### Persona 4: Lakshmi — The Women Worker [Phase 2]
- **Profile:** 28, home cleaning specialist and beautician, single mother, Secunderabad
- **Devices:** Basic Android, WhatsApp literacy
- **Behavior:** Was Urban Company partner, left due to ID blocking and abusive clients
- **Pain:** No platform verifies clients. Clients harass female workers with no accountability.
- **Goal:** Safe working environment, confirmed-safe clients, steady income
- **KaamWala use:** Women-safe mode: female-only jobs, verified households, co-worker check-in

### Persona 5: Ravi — The Multi-Skill Contractor [Phase 2]
- **Profile:** 38, runs a small 3-person team doing renovations, Bangalore
- **Devices:** Android, knows how to use forms and apps moderately well
- **Behavior:** Does end-to-end home renovations. Gets work from JustDial and referrals.
- **Pain:** No digital presence. Can't compete with UC's brand. No invoicing system.
- **Goal:** Professional profile, team management tools, digital invoicing
- **KaamWala use:** Team account, project-based jobs, team scheduling, client invoice generation

### Persona 6: Divya — The Repeat Power Customer [Phase 3]
- **Profile:** 41, homeowner with aging parents, needs regular home maintenance
- **Behavior:** High frequency, high trust needed. Has a "go-to" list of trusted workers.
- **Goal:** Recurring bookings, home health checklist, proactive reminders
- **KaamWala use:** Home profile (3BHK with fixtures), automated reminders, saved-worker quick-book

---

## 4. Customer App — Full Scope

### 4.1 Onboarding & Profile [MVP → Phase 3]

**MVP:**
- Mobile OTP, name, city, pincode

**Phase 2 — Home Profile:**
- Property type: apartment / independent house / villa / office
- BHK size, floor, age of property (key for recommendations)
- Appliance inventory: list ACs, geysers, RO filters, etc. (used for maintenance reminders)
- Preferred service window: weekdays / weekends / evenings

**Phase 3 — Household Intelligence:**
- Named rooms with appliance tags (e.g., "Master Bedroom — AC LG 1.5T, bought 2021")
- Property photos (for workers to arrive prepared)
- Household members and accessibility needs
- Historical service log auto-populated from past jobs

---

### 4.2 Discovery & Search [MVP → Phase 3]

**MVP:**
- Browse by category, filter by locality, rating, price, availability

**Phase 2 — Smart Search:**
- Natural language search: "my kitchen tap is leaking" → routes to Plumbing + surfaces top-rated plumbers
- Photo-based job posting: upload a photo of the problem → AI suggests category + description
- Voice-based job posting (Telugu / Hindi / English)
- Map view: see workers near me on a live map before posting

**Phase 3 — Predictive Discovery:**
- "You might need this soon" cards based on home profile and seasonality
  - Example: "AC service season is coming. Your LG unit from 2021 is due for a check-up."
  - Example: "Monsoon plumbing prep — 3 workers nearby offer this service."
- "Customers like you also booked" recommendations
- Trending services in your locality this week

---

### 4.3 Job Posting Flow [MVP → Phase 3]

**MVP:**
- Text description + optional photos, category, location, timing preference, optional budget

**Phase 2 — Smart Job Posting:**
- AI job description assistant: prompts structured questions ("Is water coming from the tap constantly or only when pressure applied?") to pre-fill a richer description workers can act on immediately
- Cost estimator: "Jobs like this in your area typically cost ₹400–₹800"
- Urgency toggle: ASAP (within 2 hours) / Today / Flexible
- Pre-booking: schedule a job 7 days out with a specific worker

**Phase 3 — Project-Based Posting:**
- Multi-phase project: e.g., bathroom renovation broken into demolition, tiling, plumbing, painting — each as a sub-job
- RFQ (Request for Quotation) mode: structured quote request with scope, timeline, and photos for larger jobs
- Bundle jobs: "I need plumbing + electrical done this Saturday" — platform suggests workers who can do both

---

### 4.4 Worker Discovery & Comparison [MVP → Phase 3]

**MVP:**
- Worker card: photo, name, category, rating, jobs done, starting price
- Full profile: portfolio, reviews, rate card

**Phase 2 — Comparison Mode:**
- Side-by-side compare: select up to 3 workers and compare their price, rating, response time, jobs completed, and portfolio
- "Why this worker" AI card: "Rajesh has done 12 plumbing jobs in your locality in the last 60 days with an avg. rating of 4.9"
- Worker availability calendar: see when a worker is free before requesting

**Phase 3 — Trust Deep Dive:**
- Video introduction: 30-second worker intro video on profile
- Skill verification badges from third-party assessors (ITI certified, manufacturer-trained, etc.)
- Specialization tags: "Water heater expert", "High-rise electrician", "Modular kitchen fitter"
- Work history heatmap: visual of how active the worker has been over last 6 months

---

### 4.5 Booking & Scheduling [MVP → Phase 3]

**MVP:**
- Post job → receive bids → accept one → confirm

**Phase 2 — Flexible Booking Modes:**
- **Instant Book:** For workers who enable it — customer books directly at listed rate, no bidding needed (like Uber's instant confirm)
- **Bid Mode:** [MVP] Worker submits price, customer chooses
- **Negotiation Mode:** Customer can counter-offer on a bid (worker can accept or decline)
- Slot-based booking: worker shows available 2-hour windows, customer picks
- Group booking: one customer books a worker for neighbor too (split billing)

**Phase 3 — Smart Scheduling:**
- AI-optimized scheduling: suggests the lowest-wait, best-rated worker available in the next 2 hours
- Recurring bookings: weekly / monthly / quarterly for regular services
- Calendar sync: booking syncs to customer's Google Calendar
- Route-aware scheduling: worker app shows optimized job order to minimize travel

---

### 4.6 In-Job Experience [MVP → Phase 3]

**MVP:**
- In-app chat, worker ETA, job confirmation screen

**Phase 2:**
- Live location tracking of worker while en-route
- Pre-arrival job brief: worker sends a "preparing for your job" message with estimated materials and arrival time
- In-job photo updates: worker sends progress photos mid-job (optional, for larger jobs)
- Parts & materials transparency: worker lists materials used with costs (customer sees before approving)
- Job timer: tracks how long job is taking (used for hourly rate jobs)
- Customer can extend job time in-app (for hourly jobs)

**Phase 3:**
- Video check-in: optional 1-minute video call at start of job to confirm scope
- Digital job card: structured record of what was done, parts replaced, warranty on work
- AR measurement assist: customer points phone at a wall/space, app measures it and includes in job brief (for carpentry/painting)

---

### 4.7 Payments [MVP → Phase 3]

**MVP:**
- UPI / card / wallet via Razorpay, escrow model, customer marks job complete

**Phase 2:**
- KaamWala Wallet: top-up wallet with UPI, get 2% cashback on wallet payments
- EMI option for large jobs (₹5,000+): integrate with Simpl or BNPL partner
- Split billing: split job cost between two customers (useful for shared apartments)
- Auto-pay for recurring bookings: set and forget

**Phase 3:**
- KaamWala Credits: earn credits for reviews, referrals, loyalty milestones
- Dynamic discounts: "Book in the next 4 hours and get 10% off" (demand smoothing)
- Home Maintenance Budget Tool: set a monthly home maintenance budget, track spend against it
- Invoice for businesses: GST-compliant invoice for corporate customers

---

### 4.8 Post-Job & Retention [MVP → Phase 3]

**MVP:**
- Photo-required review, blind review system, re-book same worker button

**Phase 2:**
- Video review option (30 seconds)
- Work quality guarantee: if customer is unhappy within 7 days of job, free redo by same worker or refund
- Tip feature: customer can tip worker post-job (100% goes to worker)
- "Save to My Workers" list: customer builds their personal trusted team
- NPS survey after every 3rd job

**Phase 3:**
- Home Maintenance Score: gamified score based on how well-maintained the customer's home is (based on service history)
- Annual Home Report: "In 2026, you spent ₹18,400 on home maintenance. You had 14 services. Your most-used worker was Rajesh."
- Referral tree: see how many friends you've brought to KaamWala and the earnings you've helped generate for workers

---

## 5. Worker App — Full Scope

### 5.1 Onboarding [MVP → Phase 3]

**MVP:**
- Mobile OTP, Aadhaar KYC, category, area, portfolio, rate card, availability

**Phase 2:**
- Multi-category onboarding: up to 5 categories
- Team registration: add team members under a master profile
- Skill self-assessment: short quiz per category (score used to surface in results for relevant queries)
- Video intro recording: 30-second intro shown on public profile
- Bank account / UPI linking for payouts
- ITI / certification upload (verified by ops)

**Phase 3:**
- Business registration: GST number for workers who are registered businesses
- Fleet management: for workers with a team + vehicle (logistics-aware routing)
- Brand customization: custom banner/color on profile for premium workers (paid feature)

---

### 5.2 Home Dashboard [MVP → Phase 3]

**MVP:**
- Open requests nearby, my bids, upcoming jobs, earnings summary, rating

**Phase 2 — Worker Command Center:**
- Today's schedule (timeline view): all confirmed jobs plotted on a map with travel time between them
- Earnings today / this week / this month with trend sparkline
- Win rate: how many bids result in accepted jobs (tracked over time)
- New vs. returning customers: % of jobs from customers who specifically re-requested me
- Pending actions: unpaid jobs, reviews to give, profile items incomplete
- Competitive pricing alert: "3 other plumbers in Kondapur are bidding ₹200 less than you on average this week"

**Phase 3 — Business Intelligence for Workers:**
- Revenue forecast for next month (based on historical patterns)
- Best performing services (which category earns most per hour)
- Customer retention rate: % of first-time customers who came back
- Demand heatmap: visual map of where jobs are being posted in my service area this week
- Seasonal demand calendar: "Expect 40% more AC jobs in April–May. Adjust your rates now."

---

### 5.3 Job Feed & Bidding [MVP → Phase 3]

**MVP:**
- Feed of nearby open jobs, submit bid (price + note), dismiss

**Phase 2:**
- Smart job filter: filter by: min job value, max distance, category, time of day, customer rating
- Quick bid: one-tap bid at my saved standard rate (no typing needed)
- Bid templates: pre-write 3 notes ("I'm available in 1 hour", "I'll bring all materials", etc.) for quick use
- Job complexity indicator: AI-tagged "simple / medium / complex" on each job based on description
- "Jobs for my skills" tab: AI surfaces jobs that specifically match worker's listed specializations
- Bid analytics: see how often my bids win vs. competitors in this category and locality

**Phase 3:**
- Auto-bid mode: set rules (e.g., "auto-bid at ₹600 for any plumbing job within 3km of me before 6pm") — manual review before it goes live
- Pre-bid questions: ask a customer a clarifying question before submitting price
- Bundle offer: bid on multiple open jobs from the same customer in one go (incentive for customer)

---

### 5.4 Job Management [MVP → Phase 3]

**MVP:**
- Job chat, mark job start, mark job complete

**Phase 2:**
- Pre-job checklist: worker checks off a list before arriving (tools needed, materials to buy, customer contact confirmed)
- Digital job card: during job — log what was done, what was replaced, what was advised
- Photo log: upload up to 10 photos (before + after) per job
- Material cost logger: log what materials were bought and at what cost (fed into invoice)
- Job timer: for hourly rate jobs, a running clock both worker and customer can see
- Raise issue: if customer is behaving abusively, worker can flag mid-job — ops is alerted
- Work guarantee commitment: worker can opt to offer a 7-day redo guarantee (displayed on profile, attracts more jobs)

**Phase 3:**
- Voice job notes: speak notes into the app, auto-transcribed to text for the job card
- Parts ordering: from within job card, order common materials from a partner supplier (delivered same day to job site)
- Historical property notes: if worker has visited the same customer before, see their previous notes about that property

---

### 5.5 Earnings & Payouts [MVP → Phase 3]

**MVP:**
- Job-wise earnings log, weekly payout via UPI, commission shown transparently

**Phase 2:**
- Real-time earnings dashboard: live total for today, this week, this month with daily bar chart
- Commission breakdown per job: exactly what % was taken and what they got
- Tax estimate: estimated income tax liability based on earnings (not advice — just a projection)
- Goal setting: "I want to earn ₹30,000 this month" — dashboard shows how many jobs needed
- Tip log: separate view for tips received (100% theirs)
- Payout speed options: standard (T+3) or instant payout (T+0 for ₹15 fee) — via UPI

**Phase 3:**
- KaamWala Worker Wallet: store earnings in wallet, earn interest (partner with a fintech)
- Working capital advance: borrow up to ₹10,000 against upcoming confirmed job earnings (tool purchase financing)
- Annual income certificate: downloadable for visa / loan applications
- GST filing assist: auto-generate GST summary for workers registered as businesses

---

### 5.6 Profile & Reputation Management [MVP → Phase 3]

**MVP:**
- Public profile, portfolio, rate card, reviews, verified badge

**Phase 2:**
- Portfolio organization: group photos by project type (e.g., "Bathrooms", "Wiring jobs", "Furniture")
- Review responses: reply publicly to customer reviews
- Reputation score: composite metric (rating + response rate + completion rate + review recency)
- Service guarantee badge: if worker offers 7-day redo guarantee
- Social share: share your KaamWala profile card to WhatsApp to attract direct customers (with referral tracking)

**Phase 3:**
- Portfolio video: upload a 60-second video showcasing best work
- External testimonials import: paste a customer WhatsApp message, verified by ops, added to profile as testimonial
- KaamWala Expert badge: top 10% of workers in a category in a city — special badge + priority placement
- Portable reputation URL: kaamwala.in/rajesh-electrician — worker's own professional link they can share

---

### 5.7 Worker Safety & Support [MVP → Phase 3]

**MVP:**
- Emergency button (dials 112 + alerts ops), job-specific chat, human support for ID issues

**Phase 2:**
- Route sharing: before starting travel, share GPS route with a trusted contact automatically
- Customer pre-screening: for first-time customers, see their verification status and history before accepting
- Abusive customer flag: flag a customer, ops reviews — repeat flagged customers are suspended
- Two-way rating transparency: worker can see their customer's rating to other workers before accepting job
- Worker mental health line: partner with a counseling service — free monthly sessions (post-Series A)

**Phase 3:**
- Community forum: peer support network for workers by city and category
- Worker WhatsApp community (KaamWala managed): announcements, tips, peer help
- Field accident insurance: ₹5 lakh coverage — funded from welfare fund (see Section 16)

---

## 6. Worker Web Portal

A desktop/tablet-friendly web interface for workers who prefer bigger screens (primarily for contractors and team workers).

**Phase 2 Features:**
- Full job management dashboard
- Team roster management (add/remove team members, assign jobs)
- Invoice generator: create professional PDF invoices with KaamWala branding
- Earnings export: download CSV of all jobs + earnings for accounting
- Portfolio management: easier multi-photo upload from desktop
- Detailed analytics (same as app but bigger screens, more charts)

**Phase 3 Features:**
- Project manager: for multi-day renovation projects with milestone tracking
- Client CRM: manage ongoing relationships with regular customers
- Bulk quoting: respond to multiple similar jobs at once with templated bids
- Business-grade profile: for workers registered as sole proprietors or small businesses

---

## 7. Business / Enterprise App

A separate product surface for commercial customers — apartment complexes, offices, co-working spaces, restaurants, small businesses.

**Phase 2 — Business Core:**
- Business account onboarding: GSTIN, company name, billing address
- Multiple users under one account (property manager + accounts team)
- Saved preferred workers: set a "primary plumber" who is always offered jobs first
- Job scheduling calendar: plan maintenance weeks ahead with visual calendar
- Team notifications: job updates go to both the booker and the facility manager
- Consolidated monthly invoices with GST

**Phase 3 — Enterprise Features:**
- SLA contracts: guaranteed response time SLAs (e.g., "critical issues resolved within 4 hours")
- Dedicated account manager (human) for contracts over ₹50,000/month
- White-label option: large apartment complexes can offer "Powered by KaamWala" maintenance services to residents
- Procurement module: platform sources materials + labor for renovation projects
- Facility maintenance dashboard: track all assets (ACs, lifts, generators) with service history
- API access: integrate KaamWala with their own facility management software

---

## 8. AI & Intelligence Layer

This is the deepest competitive moat — the platform gets smarter with every job. Here is the full scope of AI across the platform.

### 8.1 Smart Matching Engine [Phase 2]

Goes beyond showing "workers near you" to true intelligent matching:

**Matching Signals Used:**
- Worker's past jobs in the exact locality (hyperlocal performance, not just city-level)
- Category-specific experience (years + completed jobs)
- Customer's past preferences (did they prefer quick workers? cheaper workers? highest-rated?)
- Time-of-day availability (worker who is fresh in the morning vs. evening preference)
- Job complexity vs. worker skill level (a complex rewiring job routes to experienced electricians, not entry-level)
- Response speed (workers who respond to bids quickly are surfaced higher for ASAP jobs)
- Current workload (a worker with 3 jobs today is deprioritized for new urgent jobs)

**Output:**
- Ranked list of recommended workers shown to customer with reasoning ("Recommended because: 5 jobs near you, 4.9 rating, responds in under 10 minutes")
- Confidence score shown internally (not to user) — used to auto-assign if customer requests "Pick the best for me"

### 8.2 AI Pricing Intelligence [Phase 2]

**For Workers:**
- Real-time price nudge: "You bid ₹800. In this locality, jobs like this usually close at ₹950–₹1,100. Consider adjusting."
- Win probability estimator: "At ₹800, your estimated win probability is 72%. At ₹900, it drops to 45%."
- Peak pricing alert: "Demand for electricians in Gachibowli is 3x normal today. You can charge a premium."
- Seasonal pricing calendar: "AC service demand spikes in April. Recommended rate increase: 15%."

**For Platform:**
- Dynamic commission tier suggestions: identify workers who are undercharging and being exploited vs. workers who are overpriced and losing bids
- Market health monitoring: flag localities where worker supply is too low (< 5 available workers per 100 households)

**For Customers:**
- Fair price indicator: show a "Fair price range" for the job type before they review bids, so they don't lowball workers
- Budget optimizer: "To get this job done today, budget ₹900–₹1,200. Workers with ₹800 budgets take 6+ hours to match on average."

### 8.3 Natural Language Job Posting [Phase 2]

**Description AI:**
- Customer types or speaks: "My geyser stopped working this morning, it's an AO Smith 15L"
- AI structures this into: Category: Geyser Repair, Brand: AO Smith, Capacity: 15L, Issue: Not heating, Urgency: Today
- Auto-populates a professional job description that workers can act on immediately
- Asks follow-up questions if information is missing: "Is the pilot light on? Is there a warranty card?"

**Photo Analysis:**
- Customer uploads a photo of the issue (leaking pipe, broken switch, damaged furniture)
- AI identifies the problem category, suggests description, flags complexity level

### 8.4 Review & Sentiment Analysis [Phase 2]

**Review NLP Pipeline:**
- All text reviews processed through sentiment analysis (positive / negative / neutral per aspect)
- Extracted quality signals: "punctuality", "cleanliness", "quality of work", "communication", "pricing fairness"
- Worker profile shows per-attribute scores: Work Quality ⭐4.9 | Punctuality ⭐4.7 | Cleanliness ⭐4.8
- Trend detection: if a worker's punctuality scores drop over the last 10 reviews, ops is flagged
- Fake review detection: similarity clustering identifies suspiciously identical reviews

**Customer Review Coaching:**
- Post-job prompt: "What did you specifically like or dislike? (Tap to select)"
- Structured review form with attribute ratings + free text for more nuanced data collection

### 8.5 Demand Forecasting [Phase 2]

**City-Level Forecasting:**
- Predict job volume by category, locality, day of week, and time of day
- Use weather data: heavy rain → spike in plumbing + waterproofing demand
- Use festival calendar: Diwali → spike in electrical + painting; summer → AC service
- Use housing data: new apartment towers coming online → advance worker recruitment in that area

**Output:**
- Ops dashboard alert: "Gachibowli will be short 15 electricians on Sunday due to a large housing event. Outreach needed by Friday."
- Worker notification: "High demand for plumbers in Kondapur this weekend. Consider extending your service area."

### 8.6 Fraud & Abuse Detection [Phase 2]

**Signals monitored:**
- Off-platform transaction patterns (worker and customer both go silent after match — suspicious)
- Review ring detection (mutual high ratings between suspiciously connected accounts)
- Fake job posting (jobs posted but never accepted across multiple accounts from same IP/device)
- Price manipulation (worker bids, wins, then demands more cash in person — detected via dispute + review correlation)
- Account sharing (multiple logins from different devices on the same account)

**Response:**
- Soft flag: increase ops review frequency
- Hard flag: suspend pending human review
- Ban: permanent ban with documented reason, appealable within 30 days

### 8.7 Churn Prediction [Phase 3]

**Customer Churn:**
- Identify customers at risk of churning (no booking in 45 days, decreasing booking frequency, 1-star reviews)
- Trigger targeted re-engagement: personalized notification + ₹50 credit

**Worker Churn:**
- Identify workers at risk of leaving (declining bid submissions, fewer profile views, fewer job acceptances)
- Trigger: ops outreach call + earnings review + platform improvement suggestions

### 8.8 AI Chatbot & Support [Phase 2]

- Customer-facing bot handles: job status, rescheduling, cancellation, common questions
- Worker-facing bot handles: payout queries, commission questions, profile tips, ID issues
- LLM-powered (using Claude API or equivalent) for open-ended queries
- Seamless escalation to human ops with full context preserved
- Multilingual: Telugu, Hindi, English — auto-detected from device language

### 8.9 AI Scheduling Assistant [Phase 3]

- Customer can say: "I need 3 things done this weekend: AC service, bathroom tap fixed, and my sofa repaired"
- AI generates a full-day schedule: time slots, recommended workers, total estimated cost
- Customer approves with one tap
- Platform coordinates with all 3 workers automatically

---

## 9. Analytics & Reporting — Platform Level

The internal data platform that drives platform decisions.

### 9.1 Real-Time Operations Dashboard [Phase 2]

A live view for ops team:

**Live Metrics (refreshed every 60 seconds):**
- Jobs posted in last 1 hour: by city, by category
- Jobs awaiting first bid: alert if job is >30 minutes old with no bids
- Jobs confirmed (matched): % of today's postings that have a matched worker
- Jobs in progress: live count by city
- Jobs completed today
- Active disputes open
- Average time to first bid (rolling 24hr)
- Revenue today (GMV + platform commission)

**Locality Health Monitor:**
- Red/yellow/green status per locality (based on supply/demand ratio)
- Red = fewer than 3 available workers per 10 open jobs → ops alert

### 9.2 Supply & Demand Analytics [Phase 2]

**Supply Panel:**
- Total registered workers by city, category
- Active workers (≥1 job in last 30 days) vs. dormant workers
- Worker pipeline: applications in review
- KYC pass rate by city (ops efficiency metric)
- Worker tenure cohorts: of workers who joined in Jan, how many are still active?

**Demand Panel:**
- Job volume by city / category / day / hour
- Top 10 job types by frequency
- Top 10 localities by job density
- Average job value by category
- Repeat customer rate by city

**Match Health:**
- % of jobs that receive at least 1 bid (target: >85%)
- % of jobs that are completed (of those matched) (target: >75%)
- Average # of bids per job by category
- Average bid-to-acceptance time

### 9.3 Financial Dashboard [Phase 2]

- GMV (Gross Merchandise Value): daily, weekly, monthly, YTD
- Net Revenue (commission earned): same dimensions
- Average commission per job (tracks if workers are pricing up over time)
- Revenue by city, by category, by acquisition channel
- Refunds issued: amount + % of GMV (key trust health metric)
- Payment failure rate (UPI failures, etc.)
- Worker payout summary: total disbursed per week

### 9.4 Trust & Safety Analytics [Phase 2]

- Dispute rate: disputes / completed jobs (target: <5%)
- Dispute resolution time: median, p90
- Resolution outcome distribution: refund / redo / closed without action
- Worker suspension rate: # suspended / # active workers
- Customer suspension rate
- Review fraud detection rate: % of reviews flagged by AI as suspicious
- Emergency button activations: count, response time, outcome

### 9.5 Growth Analytics [Phase 2]

- New customer acquisition: by channel (organic search, referral, paid, apartment tie-up)
- Customer acquisition cost (CAC) by channel
- Customer LTV (Lifetime Value): tracked over 3-, 6-, 12-month cohorts
- D1 / D7 / D30 retention for customers
- D1 / D7 / D30 retention for workers
- NPS by city (customer)
- NPS by city (worker)
- Referral viral coefficient (K-factor)

### 9.6 Strategic / Executive Dashboard [Phase 3]

- City-level P&L: revenue, variable costs, contribution margin per city
- Unit economics per job: GMV → revenue → gross margin after payment processing costs
- Market share estimate by city (based on category demand density vs. estimated total market)
- Competitive intelligence: price benchmarking vs. Urban Company in same categories/localities
- Investor metrics: MoM growth, GMV trend, take rate trend, worker NPS, customer NPS

---

## 10. Analytics — Worker Dashboard

Every worker sees their own analytics — this is a key product differentiator. Workers treated as business owners, not employees, get business-owner data.

### 10.1 Earnings Intelligence [Phase 2]

- Daily / weekly / monthly earnings trend (bar chart)
- Earnings breakdown: by category, by job type, by locality
- Best day of week (historically, when do I earn most?)
- Best time of day to be online (when do most jobs in my area post?)
- Average job value trend (am I pricing correctly over time?)
- Comparison: "You earned ₹28,400 this month. Top plumbers in Kondapur earned an average of ₹34,000."

### 10.2 Job Performance Analytics [Phase 2]

- Bid win rate: submitted bids vs. accepted bids (how competitive am I?)
- Response time: average time from job post to my first bid (speed = competitive advantage)
- Job completion rate: accepted jobs I actually completed (a low rate hurts my ranking)
- Repeat customer rate: % of customers who re-booked me specifically
- Jobs by locality: where am I getting most work? (helps me decide where to expand service area)

### 10.3 Reputation Analytics [Phase 2]

- Rating trend over time (chart)
- Rating breakdown by attribute: Work Quality / Punctuality / Cleanliness / Communication
- Review sentiment cloud: most common positive and negative words in my reviews
- Profile view trend: how many customers viewed my profile this week?
- "Days since last review" counter (motivates asking customers to review)

### 10.4 Growth Tools [Phase 3]

- "How to improve your rank": actionable tips based on the worker's specific data ("Add 3 more portfolio photos to increase profile views by ~40%")
- Earnings goal tracker: set a monthly income goal, see daily required jobs to reach it
- Market demand feed: see which categories are booming in my city right now

---

## 11. Analytics — Customer Dashboard

Customers get a "Home Intelligence" view of their maintenance history.

**Phase 2:**
- Total spend on home maintenance (this year, all time)
- # of services completed
- Services by category (pie chart)
- My top workers (who have I hired most?)
- Upcoming reminders (based on past service dates)

**Phase 3:**
- Home Health Score: gamified score out of 100 for how well-maintained the home is
- Annual maintenance report: shareable PDF summary
- Cost vs. market benchmark: "You spent ₹22,000 on home maintenance in 2026. Average for a 3BHK in Hyderabad is ₹28,000."
- Appliance service tracker: for each logged appliance, last service date + recommended next date

---

## 12. Admin & Operations Platform

The internal platform for KaamWala's ops team. As the platform scales, this becomes mission-critical.

### 12.1 Worker Lifecycle Management [Phase 2]

- **Application Pipeline:** new registrations → KYC review → portfolio review → approved / rejected
- **KYC Reviewer:** side-by-side Aadhaar photo vs. selfie, with pass/fail + reason
- **Worker 360 View:** full profile, all jobs, all reviews, all flags, all support tickets in one place
- **Suspension Workflow:** warning → 48hr suspension → 7-day suspension → permanent (each step requires a documented reason and is appealable)
- **Human Point of Contact:** each worker assigned an ops POC (as required by Karnataka Gig Worker Act) — tracked in the system
- **Worker Outreach Queue:** workers who are at-risk of churn (AI-flagged) or dormant — outreach call log

### 12.2 Job Monitoring [Phase 2]

- **Live job tracker:** real-time status of all active jobs across all cities
- **Stuck job intervention:** jobs older than threshold with no match → ops manually calls nearby workers
- **Job timeline audit:** full chronological log of every event on every job (posted, bid, accepted, started, completed, reviewed, disputed)
- **Cancel rate monitor:** high cancel rates by specific workers or customers flagged for review

### 12.3 Dispute Resolution Center [MVP → Phase 2]

**MVP:** Basic queue with resolution options

**Phase 2:**
- Structured dispute intake form (customer and worker both submit their version)
- Evidence repository: all job photos, chat logs, payment records in one dispute view
- Resolution playbook: standardized decision framework for common dispute types
- Escalation tiers: Tier 1 (auto-resolve, <₹500) / Tier 2 (ops agent) / Tier 3 (ops manager)
- Resolution time SLA tracker: breach alerts for disputes older than 48 hours
- Post-resolution survey: did both parties feel the resolution was fair?
- Precedent database: past resolutions for similar disputes (ops knowledge base)

### 12.4 Financial Operations [Phase 2]

- Payment reconciliation: confirm every Razorpay payment matches every job completion
- Escrow monitor: flag jobs where payment is held but job is overdue for completion
- Refund processing queue: approve / reject refund requests with reason
- Payout management: review and approve weekly worker payouts in bulk
- Commission adjustments: one-time commission adjustments for goodwill / error correction
- Financial anomaly alerts: unusual payout amounts, duplicate transactions

### 12.5 City Expansion Toolkit [Phase 3]

- City launch checklist: standard playbook for launching in a new city
- Worker pipeline tracker: onboarding funnel by city before launch
- Locality density tracker: see which localities have enough supply to go live
- Go/no-go dashboard: real-time readiness score per new city (supply, demand pilots, ops coverage)

### 12.6 Internal Analytics for Ops [Phase 3]

- Ops team performance: average dispute resolution time per agent, KYC review speed
- Escalation heat map: which types of disputes are escalating most?
- Worker complaint taxonomy: what are workers most complaining about? (feeds product roadmap)
- Customer complaint taxonomy: same for customers

---

## 13. Trust, Safety & Compliance Framework

### 13.1 Worker Verification Stack [MVP → Phase 3]

| Level | Verification | When Required | Phase |
|---|---|---|---|
| L1 | Mobile OTP | All workers | MVP |
| L2 | Aadhaar OTP via DigiLocker | All workers | MVP |
| L3 | Selfie-to-Aadhaar photo match | All workers | MVP |
| L4 | Manual KYC review by ops | All workers (first 500 ops-reviewed, later AI-assisted) | MVP |
| L5 | Police verification check | Workers in beauty/wellness/access-to-home categories | Phase 2 |
| L6 | Reference check | Workers applying for premium tier | Phase 2 |
| L7 | Skill certification verification | Optional but shows badge | Phase 2 |
| L8 | Ongoing identity refresh | Aadhaar re-verify every 2 years | Phase 3 |

### 13.2 Customer Verification Stack [MVP → Phase 3]

| Level | Verification | When Required | Phase |
|---|---|---|---|
| L1 | Mobile OTP | All customers | MVP |
| L2 | Address confirmation (Google Maps + self-declaration) | All customers | MVP |
| L3 | Payment method on file | Customers with jobs over ₹2,000 | Phase 2 |
| L4 | Optional Aadhaar-lite for premium trust badge | Voluntary | Phase 2 |

### 13.3 During-Job Safety [MVP → Phase 3]

**MVP:**
- Emergency button on both apps
- Full address shared only after confirmation

**Phase 2:**
- Worker live location tracking (on by default while job is active — worker sees it's on)
- Customer can share worker's live location with a trusted contact
- In-app panic button: silent alert to ops team + registered emergency contact (without alerting potential aggressor)
- Worker check-in: for jobs longer than 2 hours, a silent in-app prompt ("Are you okay? Tap to confirm") — no response after 10 minutes → ops calls worker

**Phase 3:**
- Women-safe mode: female workers can filter to female-only customers, or verified "women-safe" households
- Verified Safe Home badge: households that have been verified through 5+ completed jobs with no complaints
- Community worker check-in: workers in the same area can be visible to each other (opt-in) — mutual safety layer

### 13.4 Review Integrity System [Phase 2]

- Photo upload required for review (MVP)
- Blind review system (MVP)
- Review gating: reviews not visible until job payment is fully settled
- Review flagging: either party can flag a review as inaccurate — review put in ops queue
- Review immutability: reviews cannot be deleted by platform except in cases of proven fraudulent review (documented process)
- Fake review ML: clustering of review text to detect ring behavior
- Customer review history visible to workers (2-star customers shown a "verify your expectations" prompt before booking)

### 13.5 Platform Conduct Policies [Phase 2]

**Worker Code of Conduct (displayed at onboarding, signed digitally):**
- No off-platform solicitation for first 6 months of using platform
- No harassment or inappropriate behavior toward customers
- No substitution (sending a different person than the booked worker)
- Accurate representation of skills and experience

**Customer Code of Conduct:**
- No harassment or verbal abuse of workers
- No false dispute claims
- No requesting off-platform payment to avoid commission
- Accurate job description (no scope expansion without re-booking)

**Consequences for violation:** warning → temporary suspension → permanent ban, with appeal window

---

## 14. Notifications & Communication System

### 14.1 Push Notification Architecture [Phase 2]

**For Customers:**
- Job posted → first bid received: "Ramesh (4.9★) just bid ₹850 on your plumbing job"
- Bid accepted → worker confirmed: "Your booking with Ramesh is confirmed for 3pm today"
- Worker en route: "Ramesh is 12 minutes away"
- Job complete: "Tap to confirm completion and release payment"
- Re-booking nudge: "It's been 6 months since your AC was serviced. Book Ramesh again?"
- Demand window: "Electricians near you are less busy this Tuesday — book at a lower rate"

**For Workers:**
- New job nearby: "New plumbing job in Kondapur — ₹600 est. — 1.2km away"
- Bid accepted: "Your bid was accepted by Priya. Job at 2pm today."
- Payment released: "₹760 credited to your account" (after commission)
- Low profile views alert: "Your profile got fewer views this week. Add a portfolio photo?"
- Pricing intelligence: "3 similar jobs in your area went for ₹950 this week. Your rate is ₹700."

### 14.2 Communication Channels [Phase 2]

| Channel | Use Case | Phase |
|---|---|---|
| Push notification | Real-time job alerts, payment confirmations | MVP |
| In-app chat | Job-specific communication between customer and worker | MVP |
| SMS | Critical alerts for workers/customers who have push disabled | Phase 2 |
| WhatsApp Business API | Job summaries, payment receipts, review prompts (high open rates in India) | Phase 2 |
| Email | Receipts, monthly statements, policy updates | Phase 2 |
| In-app inbox | Platform announcements, tips, loyalty updates | Phase 2 |
| AI chatbot | Support, FAQ, job status | Phase 2 |
| Phone (IVR) | Emergency escalation, complex disputes | Phase 3 |

### 14.3 Notification Preferences [Phase 2]

- Workers and customers control what they receive and via which channel
- "Do Not Disturb" hours (e.g., no notifications 10pm–7am unless it's an emergency)
- Language preference: all communications in Telugu / Hindi / English
- Notification frequency settings: immediate / batched (hourly digest) / daily summary

---

## 15. Payments, Wallet & Financial Services

### 15.1 Core Payment Flow [MVP → Phase 2]

**MVP Flow:**
- Customer pays on job acceptance (held in escrow)
- Escrow released when customer marks job complete
- Platform deducts commission, disburses to worker (T+3 weekly batch)

**Phase 2 Enhancements:**
- Instant payout: worker can request same-day payout for ₹15 fee per transaction
- Milestone payments: for large jobs, split into 3 payments (materials advance + midpoint + completion)
- Cash job tracking: customers can log that they paid in cash — job marked complete, commission invoiced to worker separately (important for India's cash economy)
- Group billing: for apartment complex jobs, bill goes to management company not individual

### 15.2 KaamWala Wallet [Phase 2]

**For Customers:**
- Prepaid wallet topped up via UPI/card
- 2% cashback on wallet payments
- Promotional credits auto-deposited (referral rewards, loyalty milestones)
- Wallet balance shown prominently before each booking

**For Workers:**
- Earnings stored in worker wallet
- Withdraw to bank anytime (instant or batched)
- Wallet can be used to pay for optional platform services (featured listing, tools purchase)
- Interest on idle balance via fintech partner (post-Series A)

### 15.3 Financial Products for Workers [Phase 3]

**Salary Advance:**
- Workers can borrow up to ₹10,000 against their upcoming job earnings
- Automatic repayment from next 3 payouts
- No credit score required — repayment history on KaamWala is the underwriting

**Tool Purchase Financing:**
- Worker wants to buy a ₹8,000 drill — can finance through KaamWala
- Deducted in 8 weekly installments from earnings
- Unlocks higher quality tool availability → higher earning jobs

**Worker Savings Pot:**
- Optional auto-deduction from each payout: "Save ₹200 from every job"
- Earns 6% p.a. interest via NBFC partner
- Can withdraw anytime with 24-hour notice

### 15.4 GST & Invoicing Compliance [Phase 2]

- Platform collects GST on commission (already required as a marketplace)
- GST-compliant invoice generated for every job (for business customers)
- Workers registered as businesses: separate invoicing flow with their GSTIN
- Annual income statements for workers (required for tax filing)
- 26AS reconciliation assistance for workers (Phase 3)

---

## 16. Worker Welfare & Benefits Layer

This is a strategic differentiator — building the most worker-friendly platform in India while staying ahead of regulation.

### 16.1 Welfare Fund [Phase 2]

- 1% of every transaction GMV contributed to KaamWala Worker Welfare Fund
- This is voluntary — ahead of legal requirement, treated as a product differentiator and PR advantage
- Fund governed transparently: annual report published showing collections and disbursements
- **Fund uses:**
  - Group accident insurance (₹5 lakh cover for all active workers)
  - Worker hardship grants (documented process — death, hospitalization, major life event)
  - Skill upgrade subsidies (pay for ITI courses, manufacturer certifications)

### 16.2 Health Benefits [Phase 2]

- All verified KaamWala workers registered on e-Shram portal (as required by Union Budget 2025-26)
- Enrollment assistance for PM Jan Arogya Yojana (Ayushman Bharat) — ₹5 lakh health cover
- Group accident policy: ₹5 lakh cover for death/permanent disability (funded by welfare fund)
- Mental health helpline: partnership with a telemedicine platform — 2 free sessions/month

### 16.3 Skills & Upskilling [Phase 3]

- KaamWala Learning Hub (in-app):
  - Video tutorials: plumbing techniques, electrical safety, customer communication
  - Manufacturer certification programs (e.g., Havells-certified electrician)
  - Business skills: how to price jobs, how to photograph work, how to ask for reviews
- Scholarship fund: top-earning workers who want to upskill — subsidized ITI courses
- Apprenticeship program: experienced workers can take on apprentices (Phase 3 feature)

### 16.4 Grievance Redressal [Phase 2]

As mandated by Karnataka Gig Workers Act 2025 and in the spirit of the Telangana draft bill:

- **Internal Dispute Resolution Committee (IDRC):** Platform maintains one — workers can escalate platform-related grievances (commission disputes, ID blocking decisions, etc.)
- **Human Point of Contact:** Every worker can reach a named ops person by phone between 9am–6pm
- **14-day resolution SLA:** If IDRC doesn't resolve in 14 days, worker can escalate to Welfare Board (as per law)
- **No algorithmic blocking without human review:** Zero automated permanent bans — every suspension requires a human to review and sign off

### 16.5 Regulatory Compliance Tracker [Phase 2]

- State-by-state compliance dashboard (internal ops tool)
- Worker registration status in each state's system (e-Shram, state welfare boards)
- Welfare fund contribution tracking per state (some states require 1–5% of transaction value)
- Compliance calendar: upcoming filing deadlines, new state law effective dates

---

## 17. Regulatory Compliance Framework

This is not just legal — it's a moat. Companies that build for compliance early become the "safe" partner for enterprise clients, housing societies, and government programs.

### Current Regulatory Landscape (as of June 2026)

- **Code on Social Security, 2020** — effective November 2025: mandates PF, ESIC, accident insurance for gig workers. KaamWala must contribute as an aggregator.
- **Karnataka Platform Gig Workers Act, 2025:** welfare fee 1–5% of transaction, IDRC required, human POC required, grievance SLA.
- **Telangana Draft Bill, 2025:** registration of workers with Welfare Board, Welfare Fund contributions. Active draft — will likely pass in 2026.
- **Rajasthan Gig Workers Act, 2023:** first state law, contribution-based welfare fund.
- **Union Budget 2025-26:** e-Shram registration + Ayushman Bharat for gig workers.

### Our Compliance Posture

| Requirement | Our Status |
|---|---|
| Worker e-Shram registration | Built into Phase 2 onboarding — assisted registration |
| Welfare fund contribution (1% of GMV) | Voluntary from Day 1, formalized in Phase 2 |
| IDRC (Internal Dispute Resolution) | Built in Phase 2 ops platform |
| Human Point of Contact | From MVP — ops team is the POC |
| Transparency of algorithmic decisions | Built in — all suspensions require human review |
| GST compliance (marketplace) | Built in from MVP via Razorpay + invoicing |
| Ayushman Bharat enrollment | Phase 2 — enrollment assistance feature |

---

## 18. API & Integration Architecture

### 18.1 Third-Party Integrations [Phase 2]

| Integration | Purpose | Provider |
|---|---|---|
| KYC & Identity | Aadhaar OTP, selfie match | Digio / Signzy / Bureau.id |
| Payments & Escrow | UPI, card, wallet, payouts | Razorpay |
| Maps & Geolocation | Worker routing, locality search, ETA | Google Maps Platform |
| Push Notifications | Android + iOS delivery | Firebase (FCM) |
| SMS | Fallback for push, OTP | MSG91 / Kaleyra |
| WhatsApp Business | Job summaries, receipts, support | WhatsApp Business API (via Gupshup / 360dialog) |
| Email | Transactional + marketing | SendGrid / Postmark |
| Video (optional) | Worker intro videos, job video calls | Agora / Twilio |
| Analytics (product) | User behavior, funnel analysis | Mixpanel / Amplitude |
| Analytics (data) | SQL-queryable data warehouse | BigQuery / AWS Redshift |
| BNPL / Financing | EMI for customers, advance for workers | Simpl / KreditBee |
| Insurance | Worker accident cover | Digit / Acko API |
| Weather | Demand forecasting input | OpenWeatherMap API |
| Search | Full-text search across jobs and profiles | Elasticsearch |
| AI/LLM | Chatbot, NLP, review analysis | Anthropic / OpenAI API |
| e-Shram | Worker registration | NIC (National Informatics Centre) API |

### 18.2 Public API (Phase 3)

For enterprise clients and third-party integrators:
- REST API with OAuth2 authentication
- Endpoints for: job posting, worker search, status webhooks, invoice retrieval
- Webhook system: real-time events pushed to client systems (job started, completed, payment settled)
- Rate limiting and usage dashboards in developer portal
- Sandbox environment for testing

### 18.3 Internal Service Architecture [Phase 2]

Microservices split (post-MVP, as platform scales):

| Service | Responsibility |
|---|---|
| User Service | Authentication, profiles, KYC |
| Job Service | Job lifecycle (post, bid, accept, complete) |
| Matching Service | AI-powered matching logic |
| Payment Service | Escrow, payouts, wallet |
| Notification Service | Push, SMS, WhatsApp, email orchestration |
| Review Service | Review collection, NLP processing |
| Analytics Service | Event ingestion, dashboards |
| Fraud Service | Real-time fraud signal processing |
| Welfare Service | Fund management, insurance integration |
| Admin Service | Ops tooling, dispute management |

---

## 19. Tech Stack — Full Architecture

### 19.1 Client Layer

| Surface | Technology | Rationale |
|---|---|---|
| Customer Mobile (iOS + Android) | React Native | Single codebase, fast iteration, strong India talent pool |
| Worker Mobile (iOS + Android) | React Native | Same codebase + shared component library |
| Business Web App | React (Next.js) | SEO benefits, desktop-first |
| Admin / Ops Web | React + Tanstack Table | Data-heavy UI, admin-specific components |
| Worker Web Portal | React (Next.js) | Desktop-friendly for contractor workflows |

### 19.2 Backend Layer

| Layer | Technology | Rationale |
|---|---|---|
| API Gateway | Kong or AWS API Gateway | Rate limiting, auth, routing |
| Core API (MVP) | Node.js + NestJS (monolith) | Fast MVP, strong typing, structured |
| Core API (Phase 2+) | NestJS microservices | Scale individual services independently |
| Real-time (chat, location) | Socket.IO / WebSockets | Low-latency bidirectional communication |
| Job Queue | Bull + Redis | Background jobs (payouts, notifications, fraud checks) |
| Search | Elasticsearch | Worker and job search at scale |
| Cache | Redis | Session data, frequently accessed profiles, rate limits |
| CDN | CloudFront (AWS) | Portfolio photos, app static assets |

### 19.3 Data Layer

| Type | Technology | Use |
|---|---|---|
| Primary DB | PostgreSQL (RDS) | Transactional data — jobs, users, payments |
| Document DB | MongoDB (Phase 2) | Semi-structured data — job descriptions, portfolio metadata |
| Cache | Redis | Hot data, session tokens |
| Data Warehouse | BigQuery | Analytics, ML training data |
| Object Storage | AWS S3 | Photos, documents, portfolio media |
| Full-text search | Elasticsearch | Job + worker search |
| Event Streaming | Apache Kafka (Phase 3) | Real-time analytics pipeline |

### 19.4 AI/ML Infrastructure

| Component | Technology | Phase |
|---|---|---|
| NLP (review sentiment, job categorization) | Python + spaCy + fine-tuned BERT/LLM API | Phase 2 |
| Matching engine | Python + scikit-learn → PyTorch | Phase 2 |
| Fraud detection | Python + Isolation Forest / XGBoost | Phase 2 |
| Demand forecasting | Python + Prophet / LightGBM | Phase 2 |
| LLM (chatbot, job description) | Anthropic Claude API | Phase 2 |
| ML model serving | FastAPI + AWS SageMaker | Phase 2 |
| Feature store | Feast (Phase 3) | Phase 3 |

### 19.5 Infrastructure

| Component | Choice | Region |
|---|---|---|
| Cloud | AWS (primary) | Mumbai (ap-south-1) |
| Container orchestration | Kubernetes (EKS) | Phase 2 |
| CI/CD | GitHub Actions | All phases |
| Monitoring | Datadog | Phase 2 |
| Error tracking | Sentry | MVP |
| Logging | AWS CloudWatch → Datadog | All phases |
| Secrets management | AWS Secrets Manager | All phases |

---

## 20. Data Model Overview

### Core Entities

```
User (parent)
  ├── Customer (extends User)
  │     └── HomeProfile
  │           └── Appliances[]
  └── Worker (extends User)
        ├── WorkerProfile
        │     ├── Categories[]
        │     ├── ServiceAreas[]
        │     ├── RateCard[]
        │     └── Portfolio[]
        └── TeamMembers[] (Phase 2)

Job
  ├── Customer (FK)
  ├── Category
  ├── Location
  ├── Status: POSTED → BIDDING → MATCHED → IN_PROGRESS → COMPLETED → REVIEWED
  ├── Bids[]
  │     └── Bid (Worker FK, amount, note, status)
  ├── AcceptedWorker (FK)
  ├── JobCard (Phase 2)
  │     ├── Photos[]
  │     ├── Materials[]
  │     └── WorkDone (text)
  ├── Payment (FK)
  └── Reviews[]
        └── Review (author, target, rating, text, photos[], attributes{})

Payment
  ├── Job (FK)
  ├── Customer (FK)
  ├── Amount
  ├── Commission
  ├── WorkerPayout
  ├── EscrowStatus
  ├── GatewayTransactionId
  └── GSTBreakdown

Dispute
  ├── Job (FK)
  ├── RaisedBy (User FK)
  ├── Type (QUALITY / NO_SHOW / PAYMENT / CONDUCT / OTHER)
  ├── Status (OPEN → IN_REVIEW → RESOLVED)
  ├── Evidence[]
  ├── Resolution
  └── AssignedOpsAgent (FK)

WelfareContribution (Phase 2)
  ├── Job (FK)
  ├── Amount (1% of GMV)
  ├── Period
  └── Status (COLLECTED / DISBURSED)
```

---

## 21. Pricing & Monetization — Full Model

### 21.1 Commission Structure (Tiered)

| Tier | Condition | Commission Rate |
|---|---|---|
| Standard | All jobs, MVP | 15% |
| Loyal Worker | 50+ completed jobs on platform | 12% |
| Elite Worker | 200+ jobs + 4.7+ rating | 10% |
| Elite Pro | 500+ jobs + 4.8+ rating + Verified badge | 8% |

**Principle:** The more a worker invests in the platform, the more the platform gives back. This is the loyalty loop that drives supply retention.

### 21.2 Optional Worker Monetization (Phase 2)

| Product | Price | What it buys |
|---|---|---|
| Priority Placement | ₹299/month | Appear in top 3 search results in chosen locality |
| Boost a Bid | ₹29/bid | Highlight one bid to rise to top of customer's bid list |
| Verified Badge Pack | ₹499 one-time | Third-party skill assessment + badge on profile |
| Instant Payout | ₹15/transaction | Same-day payout instead of T+3 |

### 21.3 Customer Monetization (Phase 2)

| Product | Price | What it buys |
|---|---|---|
| KaamWala Pro (customer) | ₹149/month | Priority matching (bids in <15 min), waived cancellation fee, dedicated support |
| Work Guarantee Upgrade | ₹49/job | 30-day redo guarantee on any job (standard is 7 days) |
| Job Insurance | ₹99/job | Cover up to ₹10,000 in case of property damage during job |

### 21.4 Business / Enterprise Monetization (Phase 3)

| Product | Model | Price |
|---|---|---|
| Business Account | Monthly subscription | ₹999/month (up to ₹20,000 GMV/month) |
| Enterprise Contract | Annual contract + SLA | Custom pricing |
| White-label API | Per-call pricing | Custom |
| Procurement Services | 8% markup on materials sourced | Job-based |

### 21.5 Financial Model Summary (3-Year Horizon)

| Metric | Year 1 | Year 2 | Year 3 |
|---|---|---|---|
| Cities | 1 (Hyderabad) | 3 (HYD + BLR + DEL) | 5 (+ MUM + PUN) |
| Workers | 2,000 | 15,000 | 60,000 |
| Monthly Jobs (at end of year) | 5,000 | 50,000 | 250,000 |
| Avg. Job Value | ₹900 | ₹1,100 | ₹1,300 |
| Monthly GMV | ₹45L | ₹5.5Cr | ₹32.5Cr |
| Take Rate | 14% | 13% | 12% |
| Monthly Revenue | ₹6.3L | ₹71.5L | ₹3.9Cr |
| Annual Revenue | ₹75L | ₹8.6Cr | ₹47Cr |

*These are targets, not projections. Validate against actual data after Month 3.*

---

## 22. Growth & Retention Systems

### 22.1 Customer Acquisition [Phase 2]

| Channel | Tactic | KPI |
|---|---|---|
| SEO | "Plumber near me Hyderabad" content cluster | Organic search leads |
| Google Search Ads | Category + city targeting | CAC per channel |
| Hyperlocal | Apartment complex partnerships | Jobs/complex |
| Referral | ₹100 credit per referred first-time job | K-factor |
| WhatsApp | Hyperlocal group seeding (non-spam) | Conversions |
| Social (Instagram/Facebook) | Problem-solution content in Telugu | Brand reach |

### 22.2 Worker Acquisition [Phase 2]

| Channel | Tactic | KPI |
|---|---|---|
| ITI Institutions | Campus presence, demo sessions | Signups per institution |
| Hardware shops | Flyer + QR code campaigns | Activations per area |
| WhatsApp groups | Worker community outreach | Active workers added |
| UC worker outreach | Targeted workers unhappy with UC | # converted from UC |
| Referral | ₹500 to worker per referred active worker | K-factor |

### 22.3 Retention Loops [Phase 2]

**Customer Retention:**
- Re-booking friction elimination: "Book Ramesh again" one-tap on home screen
- Seasonal reminders: proactive, personalized, based on home profile
- Loyalty credits: earn ₹50 credit for every 5 completed jobs (not discounts — earnings from loyalty)
- Home Maintenance Score gamification: customers who maintain score get priority matching

**Worker Retention:**
- Commission reduction as workers grow (tangible reward for loyalty)
- Earnings visibility: daily/weekly earnings dashboards create engagement
- Reputation building: workers invest in their profile — harder to leave
- Community: peer network makes platform sticky beyond just transactions
- Welfare benefits: health insurance and welfare fund create real switching cost

### 22.4 Virality Mechanisms [Phase 2]

- **Worker referral:** Worker shares their KaamWala profile link → customer uses it → worker earns ₹100 bonus
- **Customer referral:** "Refer a friend, both get ₹100 credit"
- **Apartment complex multiplier:** One satisfied customer in a complex typically converts 3–5 neighbors
- **WhatsApp receipt:** Post-job receipt automatically shareable to WhatsApp for customers to show friends

---

## 23. Internationalization & Localization

### Languages (Phase 2)

| Language | Worker App | Customer App | Admin |
|---|---|---|---|
| English | ✅ | ✅ | ✅ |
| Telugu | ✅ (Hyderabad launch priority) | ✅ | — |
| Hindi | ✅ | ✅ | — |
| Kannada | ✅ (Bangalore Phase 2) | ✅ | — |
| Marathi | ✅ (Mumbai Phase 3) | ✅ | — |

### Localization Beyond Translation

- Date/time formats: IST throughout
- Currency: INR with Indian number formatting (lakhs, crores)
- Address formats: Indian address schema (flat, society, landmark, pincode)
- Phone format: +91 prefix handled automatically
- Festivals calendar: integrated into demand forecasting and customer notifications
- Content tone: Telugu and Hindi UI strings reviewed by native speakers — not machine-translated

---

## 24. Security Architecture

### 24.1 Application Security

- **Authentication:** JWT (short-lived access tokens + refresh tokens), stored securely
- **Authorization:** Role-based access control (Customer / Worker / Ops / Admin / Super Admin)
- **API Security:** Rate limiting, input validation, SQL injection protection (ORM parameterized queries)
- **Data in transit:** TLS 1.3 enforced on all connections
- **Data at rest:** AES-256 encryption for PII (Aadhaar numbers, phone numbers, payment data)
- **OWASP Top 10:** Security audit against OWASP checklist before each major release

### 24.2 PII & Privacy

- Aadhaar data: never stored on KaamWala servers — only the verification result (pass/fail + masked last 4 digits)
- Phone numbers: encrypted at rest, masked in logs
- Location data: not retained after job completion (only job-level locality stored for analytics)
- Payment data: never stored — tokenized by Razorpay
- Right to deletion: customer/worker can request account deletion — all PII purged within 30 days

### 24.3 Infrastructure Security

- VPC with private subnets for all database and internal services
- AWS WAF on all public endpoints
- Regular penetration testing (quarterly from Phase 2)
- Bug bounty program (Phase 3)
- SOC 2 Type II compliance (Phase 3 — required for enterprise clients)

---

## 25. Full Feature Roadmap (36 Months)

### Phase 1: MVP (Months 1–6)

**Goal:** Validate core loop in 5 Hyderabad localities. 500 workers. 2,000 jobs.

| Feature | App | Month |
|---|---|---|
| Worker onboarding + KYC | Worker | 1–2 |
| Customer onboarding | Customer | 1–2 |
| Job posting + bidding | Both | 1–2 |
| In-app chat | Both | 2 |
| Escrow payments (Razorpay) | Both | 2 |
| Photo-required reviews, blind review | Both | 2–3 |
| Basic admin panel (KYC, disputes) | Admin | 2–3 |
| Soft launch Hyderabad (5 localities) | — | Month 3 |
| Iterate on top 3 feedback issues | — | Month 4–5 |
| Expand to 15 Hyderabad localities | — | Month 5–6 |

### Phase 2: Scale (Months 7–18)

**Goal:** 3 cities, 15 categories, 15,000 workers, 50,000 monthly jobs. Seed funding round.

| Feature Cluster | Month |
|---|---|
| AI matching engine v1 | 7–8 |
| AI pricing intelligence (worker nudges) | 7–8 |
| Natural language / photo job posting | 8–9 |
| Worker analytics dashboard | 8–9 |
| Smart notifications (WhatsApp, SMS) | 9 |
| Instant book mode | 9–10 |
| Worker Web Portal v1 | 10 |
| KaamWala Wallet (customer) | 10–11 |
| Live location tracking | 10–11 |
| Business account v1 | 11–12 |
| Welfare fund setup + worker insurance | 11–12 |
| Demand forecasting engine | 12 |
| Bangalore city launch | 12 |
| Worker safety features (check-in, panic) | 12–13 |
| AI chatbot (support) | 13–14 |
| Fraud detection engine | 13–14 |
| Review NLP + attribute scoring | 14–15 |
| Customer analytics (home intelligence) | 14–15 |
| Delhi city launch | 15–16 |
| Instant payout for workers | 16 |
| Recurring bookings | 17 |
| Video reviews + intro videos | 17–18 |

### Phase 3: Product Depth (Months 19–36)

**Goal:** 5 cities, 60,000 workers, 250,000 monthly jobs. Series A.

| Feature Cluster | Month |
|---|---|
| Predictive home maintenance (AI) | 19–20 |
| Worker working capital advance | 20–21 |
| Project-based job posting (renovation) | 20–22 |
| Enterprise/apartment complex product | 22–24 |
| Team account (contractor teams) | 22–24 |
| Home profile + appliance tracker | 23–24 |
| AI scheduling assistant | 24–26 |
| Portable reputation (worker URL) | 25–26 |
| Mumbai city launch | 24 |
| Women-safe mode | 26–27 |
| Public API + developer portal | 28–30 |
| Worker savings product (fintech) | 28–30 |
| KaamWala Expert badge program | 30–32 |
| Home Maintenance Score gamification | 32–34 |
| White-label for enterprises | 34–36 |
| International expansion scoping | 36 |

---

## 26. KPIs — Complete Metrics Framework

### 26.1 North Star

**Completed Jobs Per Month** — the single number that summarizes platform health

### 26.2 Supply Health

| Metric | Target (Month 6) | Target (Month 18) |
|---|---|---|
| Verified workers (Hyderabad) | 500 | 8,000 (3 cities) |
| Worker activation rate (≥1 job/month) | >60% | >65% |
| Worker 30-day retention | >70% | >75% |
| Worker NPS | >40 | >50 |
| Avg. worker earnings/month | ₹18,000 | ₹26,000 |
| Time to first job after verification | <7 days | <5 days |

### 26.3 Demand Health

| Metric | Target (Month 6) | Target (Month 18) |
|---|---|---|
| Monthly jobs completed | 2,000 | 50,000 |
| Customer 30-day retention | >35% | >45% |
| Repeat booking rate | >40% | >55% |
| Customer NPS | >50 | >60 |
| Average job value | ₹900 | ₹1,100 |

### 26.4 Match Quality

| Metric | Target |
|---|---|
| Jobs receiving ≥1 bid | >85% |
| Jobs completed (of matched) | >75% |
| Time to first bid (median) | <30 min |
| Avg. bids per job | 3–5 |

### 26.5 Trust & Safety

| Metric | Target |
|---|---|
| Dispute rate (of completed jobs) | <5% |
| Dispute resolution time (median) | <24 hrs |
| Reviews with photos | >65% |
| Worker suspension rate | <2%/month |
| Emergency button activations | Track, minimize |

### 26.6 Financial

| Metric | Target (Month 12) | Target (Month 24) |
|---|---|---|
| Monthly GMV | ₹90L | ₹16Cr |
| Monthly Revenue (net take) | ₹12.6L | ₹2Cr |
| CAC (customer) | <₹300 | <₹200 |
| CAC (worker) | <₹500 | <₹300 |
| LTV/CAC (customer, 12-month) | >3x | >5x |
| Gross margin | >60% | >65% |

---

## 27. Risk Register — Full Scope

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Supply-demand imbalance in a locality | High (early stage) | High | Launch only 5 localities; ops manually matches for first 500 jobs |
| Trust/safety incident (assault, theft) | Low | Critical | KYC, emergency button, live tracking, incident response plan |
| Off-platform transactions | High | Medium | Delay number exchange; build platform stickiness (reviews, wallet) |
| Urban Company competitive response | Medium | High | Our moat is structural (open pricing) — not just price |
| Gig worker regulation surprises | Medium | Medium | Proactive compliance; built-in welfare fund; regulatory counsel |
| Worker quality inconsistency | High (early) | High | Portfolio + manual ops review for first 500 workers; 3-strike policy |
| Payment fraud (fake job scams) | Medium | Medium | Escrow model; device fingerprinting; ops review for large jobs |
| App store rejection (India policy) | Low | Medium | App Store compliance review before launch; PWA fallback |
| Funding runway shortfall | Medium | High | Hyper-lean MVP (2 engineers); revenue from Month 4; seed deck ready Month 6 |
| Key engineer departure (pre-seed) | Medium | High | Equity vesting, documentation culture, avoid single points of failure |
| Copycat launch by well-funded player | Low-Medium | Medium | Speed + community trust + worker loyalty = defensible early moat |
| Regulatory welfare cess increasing costs | Medium | Medium | Model already accounts for 1% welfare contribution; pricing adjustable |

---

## 28. Glossary

| Term | Definition |
|---|---|
| **GMV** | Gross Merchandise Value — total job value transacted through the platform (before commission) |
| **Take rate** | Platform commission as % of GMV |
| **Escrow** | Payment held by platform between customer payment and worker payout — released on job completion |
| **Blind review** | Neither party sees the other's review until both have submitted — prevents gaming |
| **Match** | A job that has received at least one bid and the customer has accepted one |
| **Activation** | A worker who completes at least one job in a given month |
| **CAC** | Customer Acquisition Cost — total marketing spend divided by new customers acquired |
| **LTV** | Lifetime Value — total revenue expected from a single customer over their relationship with the platform |
| **KYC** | Know Your Customer — identity verification process |
| **IDRC** | Internal Dispute Resolution Committee — as mandated by Karnataka Gig Workers Act 2025 |
| **Welfare Fund** | Platform-maintained fund (1% of GMV) for worker benefits, insurance, hardship grants |
| **Instant Book** | Booking mode where customer pays at listed rate immediately without bidding |
| **Job Card** | Structured digital record of what was done during a job — materials, photos, work description |
| **Portable Reputation** | Worker's review and rating history that can be accessed via a public URL |
| **K-factor** | Viral coefficient — how many new users each existing user brings in (K>1 = viral growth) |
| **NPS** | Net Promoter Score — "How likely are you to recommend KaamWala?" (0–10 scale) |
| **p90** | 90th percentile — e.g., p90 resolution time of 24 hrs means 90% of disputes resolved within 24 hrs |

---

*This document is the complete product vision for KaamWala across a 36-month horizon. It is a living document and should be updated quarterly as market feedback, regulatory changes, and competitive dynamics evolve.*

*All financial projections are illustrative targets pending validation from real market data.*

*Version 2.0 — Prepared June 2026 — Confidential*