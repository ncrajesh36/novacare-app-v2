# Overview

## What NovaCare is

NovaCare is a care companion web app for **patients** and **caregivers**. It is shaped like a mobile phone UI, works as a **Progressive Web App (PWA)** on Android and iOS, and is published as a Cursor Live App.

**Live URL:** https://novacare.apps.grok.bot

## Who it is for

- **Patient** — NCD adherence (hypertension/diabetes), frictionless OCR/voice capture, talk, find-a-doctor
- **Sponsor** — overseas family member funding care via HealthTokens, seeing linked adherence and pharmacy fulfillment

## Region focus

Pilots emphasize **Guatemala** and **El Salvador**, with wider Central/South America country filters. Named doctor records stay empty until the backend directory connects. See [07-ecosystem.md](./07-ecosystem.md).

## Tech at a glance

- **Frontend:** React 19 + Vite + Tailwind + Lucide, PWA via `vite-plugin-pwa`
- **Backend (primary):** Node `/api/*` handlers with Cursor identity scoping
- **Backend (optional local):** Python FastAPI under `backend/python/`
- **Database:** Postgres via Cursor Live Apps (`DATABASE_URL`), with SQL migrations and an in-memory fallback for local/sample use
