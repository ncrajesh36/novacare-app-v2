# Features

## Shared chrome

- Phone-framed UI on desktop; full-screen shell on mobile / installed PWA
- Top toggle: **Patient** | **Sponsor** (ecosystem binomial)
- Bottom tab navigation (role-specific)
- Install banner (Android install prompt / iOS Add to Home Screen tip)
- Sample-data notice when using fallback store

## Patient tabs

| Tab | What users do |
| --- | --- |
| Home | NCD adherence reminders + join sponsor invite code |
| Capture | Photo OCR (BP, glucose, Rx) + voice NLP demos |
| Doctors | Search specialty/country; book when doctors exist |
| Reminders | Full reminder list |
| Talk | Symptom chat → specialty → country/doctor → request |
| Data | Browse stored state, chat, captures, appointments, meds |

## Sponsor tabs

| Tab | What users do |
| --- | --- |
| Home | Create invite, linked adherence %, escalation feed, live alerts |
| Alerts | Full family alert list |
| Tokens | USD funding → HealthTokens |
| Pharmacy | Allied pharmacy fulfillment stubs |
| Plans | Essential / Core / Total Core / Family Core |
| Data | Same stored-data browser |

## Find a Doctor (current behavior)

- Specialty and **country** filters (Central & South America)
- Doctor name catalog intentionally **empty** until backend directory is connected
- Empty state: “Doctor directory coming soon”
- Booking API still ready for when `DOCTORS` is populated

## Talk / appointment request

- Does **not** instantly confirm a clinic slot
- Asks user to pick a specialty from symptom-based options
- Then country (while names are empty) or a named doctor (when catalog loads)
- Saves appointment as **requested**
