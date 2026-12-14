<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=rect&color=FFF0DC&height=200&section=header&text=Santa%27s%20Workshop&fontSize=56&fontColor=790B13&fontAlignY=48&desc=AI%20Gift%20Finder&descAlignY=70&descSize=20&descColor=790B13&stroke=790B13&strokeWidth=2" alt="Santa's Workshop" />
</p>

<p align="center">
  <a href="https://santa-gift-finder-six.vercel.app/"><img src="https://img.shields.io/badge/Live%20App-790B13?style=flat-square&logo=vercel&logoColor=FFF0DC" alt="Live app" /></a>
  <a href="https://youtu.be/P0PQYYMjBFQ"><img src="https://img.shields.io/badge/Demo%20Video-790B13?style=flat-square&logo=youtube&logoColor=FFF0DC" alt="Demo video" /></a>
</p>

<p align="center">
  Find a thoughtful gift in minutes. Three AI elves suggest ideas, and Santa makes the final call.
</p>

---

## Overview

Santa's Workshop is an AI gift finder. Describe the person you are shopping for, set a budget, and three AI elves suggest gifts from a curated catalogue of 20 products. Santa reviews their choices and makes the final decision.

## Features

- **Recipient form** with validation for name, age, relationship, interests, and budget
- **Budget filtering**, so only gifts within the budget are considered
- **Three elves and Santa**, each with a distinct personality
- **Fixed catalogue**: the AI cannot invent products or prices
- **Clear error states** for quota, network, App Check, and invalid responses
- **Responsive layout** in a burgundy and ivory palette

## How It Works

```mermaid
flowchart TD
    A(["Enter<br/>recipient"]) --> B["Check<br/>budget"]
    B --> C["Ask Gemini<br/>once"]
    C --> D["Validate<br/>answer"]
    D --> E["Generate<br/>three elves"]

    E --> F["Practical<br/>elf"]
    E --> G["Sentimental<br/>elf"]
    E --> H["Choosy<br/>elf"]

    F --> I["Santa<br/>reviews all"]
    G --> I
    H --> I

    I --> J["Santa<br/>selects best"]
    J --> K(["Final gift<br/>shown"])

    classDef step fill:#FFF8E7,stroke:#790B13,stroke-width:2px,color:#790B13;
    classDef finish fill:#790B13,stroke:#790B13,stroke-width:2px,color:#FFF8E7;

    class A,B,C,D,E,F,G,H,I,J step;
    class K finish;

    linkStyle default stroke:#790B13,stroke-width:2px;
```

## Getting Started

**Prerequisites:** Node.js 20 or newer, and a Firebase project with AI Logic and App Check enabled.

```bash
npm install
cp .env.example .env.local   # then fill in your Firebase values
npm run dev
```

Set these variables in `.env.local`:

| Variable | Purpose |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Analytics measurement ID |
| `VITE_FIREBASE_APPCHECK_SITE_KEY` | reCAPTCHA Enterprise **site** key |

Optional, for local development only: `VITE_APPCHECK_DEBUG_TOKEN`.

> Never commit `.env.local`. Only the reCAPTCHA **site** key belongs in the project.

## Security

- The Gemini API key is never shipped in frontend code. Requests go through Firebase AI Logic.
- Firebase App Check verifies that requests come from the registered site.
- AI output is treated as untrusted: product IDs are checked against the eligible list, and text is rendered as plain text only.

## Deployment

Deploy the `dist/` output to Vercel. Add each `VITE_FIREBASE_*` variable under **Settings → Environment Variables**, then redeploy.

Allow the deployed domain in:

- Firebase Console → Authentication → Settings → Authorized domains
- Google Cloud → reCAPTCHA Enterprise key domains
- Google Cloud → Browser API key website restrictions (if used)