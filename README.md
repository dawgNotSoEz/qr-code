QR Code Registration React App

Project scaffold for event registration using Firebase (Firestore + Hosting) and SendGrid for emails.

Environment

Copy `.env.local.example` to `.env.local` and fill with credentials.

Files created by scaffolding:
- `public/index.html`
- `src/index.js`, `src/App.js`, `src/App.css`
- `src/config/firebase.js`
- `src/services/*`, `src/components/*`, `src/pages/*`
- `functions/*` (cloud functions stubs)

Env variables

See `.env.local.example` for required variables and usage.

Run locally (quickstart)

1. Install dependencies (root and functions):

```powershell
npm install
cd functions
npm install
cd ..
```

2. Copy env template and fill required values (do NOT commit `.env.local`):

```powershell
cp .env.local.example .env.local
# Edit .env.local and fill your Firebase keys and RECAPTCHA site key
```

3. Start the React dev server:

```powershell
npm start
```

4. (Optional) For end-to-end local testing, start Firebase emulators (requires firebase-tools):

```powershell
npm i -g firebase-tools
npx firebase emulators:start --only firestore,functions,auth,hosting
```

Notes:
- If you see noisy source-map warnings from `@zxing`, the project includes `GENERATE_SOURCEMAP=false` in `.env.local` to suppress those during development.
- Node v20+ is recommended to avoid some engine warnings with newer firebase packages.