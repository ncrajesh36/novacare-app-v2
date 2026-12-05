# Features

## Shared chrome

- Phone-framed UI on desktop; full-screen shell on mobile / installed PWA
- Top toggle: **Patient** | **Caregiver**
- Bottom tab navigation (role-specific)
- Install banner (Android install prompt / iOS Add to Home Screen tip)
- Sample-data notice when using fallback store

## Patient tabs

| Tab | What users do |
| --- | --- |
| Home | See and toggle today’s reminders |
| Doctors | Search specialty/country; book when doctors exist |
| Capture | Log systolic/diastolic reading (demo source) |
| Reminders | Full reminder list |
| Talk | Symptom chat → specialty → country/doctor → request |
| Data | Browse stored state, chat, captures, appointments, meds |

## Caregiver tabs

| Tab | What users do |
| --- | --- |
| Dashboard | Recent patient alerts |
| Doctors | Same find-a-doctor experience |
| Alerts | Full alert list |
| Wallet | View balance and top up |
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
