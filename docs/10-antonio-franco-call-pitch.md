# Call pitch — Antonio & Franco (NovaCare)

**Audience:** Antonio and Franco (Central America / Nostalgia Corridor sponsors of the build)  
**Goal:** Explain what we built, how it helps families in CA, what’s real today vs next, and align on next steps.  
**Live demo:** https://novacare.apps.grok.bot (Private — Cursor sign-in)  
**Slides:** `docs/presentations/NovaCare-Product-Overview.pdf`

---

## 60-second opener (say this)

> Antonio, Franco — thank you for trusting us with NovaCare.  
> You asked for a product that serves chronic-care patients in Central America while their families abroad can stay involved.  
> We built a **Patient–Sponsor** care companion for that corridor — starting with **Guatemala and El Salvador**.  
> Patients get adherence, capture, and doctor booking on their phone. Sponsors overseas see whether care is happening, get escalations when doses are missed, and can fund pharmacy through HealthTokens.  
> The app is live as a private demo. Today I’ll show you what works, how it helps families, and what we still need partners for.

---

## Talking track (8–12 minutes)

### 1. The problem you hired us to solve (~1 min)

- Families are split: elders with hypertension and diabetes stay in GT/SV; relatives work in the US/Canada.
- Money already flows as remittances — but it’s often **blind**: cash without knowing if pills were taken or follow-ups happened.
- Patients need something **simple and Spanish-friendly**, not a heavy clinic portal.
- **NovaCare’s job:** make remittances and adherence travel together across the border.

### 2. Who the product is for (~1 min)

| Role | Who | What they do in NovaCare |
| --- | --- | --- |
| **Patient** | NCD patient in GT/SV | Reminders, OCR/voice capture, find a doctor, Talk → book |
| **Sponsor / caretaker** | Family abroad | Invite link, adherence view, alerts, Tokens, Pharmacy, Plans |

- First screen asks **who is using the app** — Patient or Sponsor — then each person gets their own interface.
- They stay connected by an **invite code / shareable link** (the Patient–Sponsor binomial).

### 3. How we built it (keep light for business owners) (~2 min)

Say:

> We didn’t build two separate products. We built **one app, two experiences**, sharing the same care data.

Technical points you can mention if they ask:

- **Mobile-first PWA** — installs on Android and iPhone home screens.
- **Live app** with secure sign-in and a real database behind it.
- **Spanish / bilingual** pilot copy for GT/SV.
- Careful about money and trust: remittance doesn’t fake-mint tokens; pharmacy prices come from the server; paid plans need real billing later.

### 4. Walk the product (demo) (~4 min)

1. Open the app → **RoleGate** (“Who is using NovaCare?”).
2. **Patient:** Home adherence → join invite → Capture → Doctors → Talk (symptom → specialty → doctor → request).
3. **Switch role (demo)** → **Sponsor:** Create invite → Alerts → Tokens remittance corridor → Pharmacy → Plans/Compliance.
4. Point out: missed doses can escalate to the sponsor — that’s the family safety net.

### 5. How this helps the public in Central America (~2 min)

- **Continuity of care** when children migrate — elders aren’t managing NCDs alone.
- **Remittances with purpose** — funding medicine and follow-through, not only cash.
- **Lower friction** — phone UI, voice/OCR, local doctor directory by symptom.
- **Early warning** — families see missed doses before complications.
- **Corridor model** — GT/SV first; same pattern can expand across Central & South America as clinics join.

### 6. Honest “built now vs next” (~1 min)

**Working in the demo today**

- Patient / Sponsor shells, invites, escalations  
- Dummy GT/SV doctor directory for booking demos  
- HealthTokens, pharmacy UI, membership / compliance scaffolding  
- Remittance tracking (stops before licensed payment settle)

**Needs partners / licenses next**

- Licensed payment rails to settle remittances and mint tokens for real  
- Formal KYC / compliance certification  
- Live pharmacy & clinic partners in GT/SV  
- Staffed Care Concierge and deeper clinical AI  

Frame it as: *we built the product spine; now we need your network to make the corridor real.*

### 7. Ask / close (~1 min)

Suggested asks (pick what fits the call):

1. Confirm **pilot countries and first clinic / pharmacy partners** for GT/SV.  
2. Agree **who the first 10–20 Patient–Sponsor pairs** should be.  
3. Decide **visibility** of the demo (keep private vs share with partners).  
4. Align **next 2–4 week priorities** (e.g. partner APIs, payment provider, Spanish UX polish).

Close line:

> We built NovaCare so distance doesn’t break care. With your partners on the ground, we can turn this demo into a real corridor for Central American families.

---

## One-pager they can remember

**NovaCare** = Patient in Central America + Sponsor abroad, linked by invite.  
**Helps by** making adherence visible and remittances care-aware.  
**Live now** as a private product demo.  
**Next** = clinics, pharmacies, and licensed money movement with your introductions.

---

## If they ask tough questions

| Question | Short answer |
| --- | --- |
| Is this HIPAA certified? | Not yet — we have acknowledgements and audit scaffolding; certification needs a formal program. |
| Can we send real money today? | Remittance **flow is scaffolded**; live licensed settlement still needs a payment partner. |
| Are the doctors real clinics? | Directory is a **pilot/dummy catalog** for booking demos until clinic contracts land. |
| Android and iPhone? | Yes — Progressive Web App, Add to Home Screen. |
| Spanish? | Bilingual GT/SV pilot copy; voice capture supports Spanish. |
