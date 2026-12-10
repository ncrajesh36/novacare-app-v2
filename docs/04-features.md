# Features

## Shared chrome

- Phone-framed UI on desktop; full-screen shell on mobile / installed PWA
- **Role gate** on first open: choose **Patient** or **Sponsor / caretaker** (persisted; `?role=` / `?invite=` deep links)
- Separate shells per role (no always-on toggle); quiet “Switch role (demo)” footer for reviewers
- Bottom tab navigation (role-specific)
- Install banner (Android install prompt / iOS Add to Home Screen tip)
- Sample-data notice when using fallback store

## Patient tabs

| Tab | What users do |
| --- | --- |
| Home | NCD adherence reminders + join sponsor invite code |
| Capture | Photo OCR (BP, glucose, Rx) + voice NLP demos |
| Doctors | GT/SV pilot directory; book requested appointments |
| Care | Telehealth, psychology check-ins, lab order stubs |
| Reminders | Full reminder list |
| Talk | Symptom chat → specialty → country/doctor → request |

## Sponsor tabs

| Tab | What users do |
| --- | --- |
| Home | Create invite, multi-beneficiary adherence, escalations |
| Alerts | Full family alert list |
| Tokens | Remittance rails: USD corridor → compliance → queued for payment provider (tokens only after settlement) |
| Pharmacy | Token orders + advance fulfillment → adherence |
| Plans | Membership tiers, Compliance (KYC/AML), Care Concierge |

## Plans sub-sections

- **Plans** — Essential self-serve; Core / Total / Family record upgrade intent until billing settles
- **Compliance** — KYC submit / demo-verify, HIPAA & encryption ack, audit log
- **Care** — telehealth, psychology, labs, Care Concierge (tier-gated)

## Find a Doctor (current behavior)

- Specialty and **country** filters (Central & South America)
- Dummy pilot names seeded for **every specialty** in **Guatemala** and **El Salvador**
- Search also matches symptom/focus tags (fever, headache, rash, …)
- Booking saves appointments as **requested**

## Talk / appointment request

- Does **not** instantly confirm a clinic slot
- Asks user to pick a specialty from symptom-based options
- Then a **named doctor** from the catalog (country fallback only if catalog empty)
- Saves appointment as **requested**
