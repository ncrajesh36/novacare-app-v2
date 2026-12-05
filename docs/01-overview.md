# Overview

## What NovaCare is

NovaCare is a care companion web app for **patients** and **caregivers**. It is shaped like a mobile phone UI, works as a **Progressive Web App (PWA)** on Android and iOS, and is published as a Cursor Live App.

**Live URL:** https://novacare.apps.grok.bot

## Who it is for

- **Patient** — daily reminders, blood-pressure capture, symptom chat, find-a-doctor flow, stored data
- **Caregiver** — alerts overview, doctor search, wallet top-ups, stored data

## Region focus

The product is aimed at **Central and South America** (for example Guatemala and nearby countries). Doctor location filters use country names in that region. Named doctor records are empty until a real backend directory is connected.

## Tech at a glance

- **Frontend:** React 19 + Vite + Tailwind + Lucide, PWA via `vite-plugin-pwa`
- **Backend (primary):** Node `/api/*` handlers with Cursor identity scoping
- **Backend (optional local):** Python FastAPI under `backend/python/`
- **Database:** Postgres via Cursor Live Apps (`DATABASE_URL`), with SQL migrations and an in-memory fallback for local/sample use
