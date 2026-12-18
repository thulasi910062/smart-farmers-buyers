# SMART FARMER

**Farm Smart. Trade Direct. Build Trust.**

A responsive, bilingual (English & Telugu) agricultural platform built with React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, Firebase (Authentication, Cloud Firestore, Storage), and server-side Gemini AI (`@google/genai`).

---

## Included Pages (All 34 Implemented)

- **Public & Auth:** Home, About Us, Login (Google, Phone OTP, Email), Farmer Registration, Buyer Registration, Contact Us
- **Dashboards & Profiles:** Farmer Dashboard, Buyer Dashboard, Admin Dashboard, Farmer Profile, Buyer Profile
- **Farm Operations:** Land Management, Crop Management, Farm Expense Tracking, Crop Calendar, Harvest Planning
- **AI Farming Suite & Voice:** 18-Stage AI Farming Guide, Soil Analysis, Crop Recommendation, Seed Recommendation, Crop Disease Detection (Leaf Image Upload), Weather Advisory, Bilingual Voice Assistant (Speech-to-Text + Gemini AI + Text-to-Speech + Voice Navigation)
- **Marketplace & Direct Trade:** Marketplace, Crop Details, Find Farmers, Find Buyers, Buyer Requirements, Price Comparison & Net Earnings Calculator, Video Calling (Scheduling), Digital Agreements, Advance Payments (Intent Tracking), Orders & Delivery Tracking, Notifications

---

## Beginner Setup Guide (Windows Laptop)

### 1. Where Configuration Values Go
1. **Gemini AI Key (Server-side only):**
   - In AI Studio: open **Settings → Secrets** and set `GEMINI_API_KEY`.
   - Locally: copy `.env.example` to `.env` and fill `GEMINI_API_KEY=...`.
   - Never commit `.env` or paste secret keys into GitHub!
2. **Firebase:**
   - Provisioned config is in `firebase-applet-config.json`.
   - For Phone OTP or Email/Password login, go to **Firebase Console → Authentication → Sign-in method** and enable **Phone** and/or **Email/Password**.
   - Add your Vercel/local domain under **Firebase Console → Authentication → Settings → Authorized domains**.
   - Security rules live in `firestore.rules` and `storage.rules`.
   - Cloud Functions template for future webhook/video token verification lives in `functions/src/index.ts`.

### 2. Running Locally on Windows
1. Install Node.js LTS from [nodejs.org](https://nodejs.org/).
2. Open Command Prompt / PowerShell inside the project folder.
3. Run:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000` in Chrome or Edge (recommended for Telugu & English Voice Assistant).

### 3. Managing Code on GitHub (No VS Code Required)
1. Click the **GitHub** button in AI Studio to push the repository as `smart-farmer`.
2. You can edit any file directly in the browser on GitHub:
   - Open a file → click the **Pencil (Edit)** icon → make your change → click **Commit changes...** → **Commit changes** to save to `main`.
3. Every commit on `main` can automatically trigger a new deployment on Vercel.

### 4. Deploying Live on Vercel
1. Visit [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New → Project** and import your `smart-farmer` repository.
3. Keep Framework Preset as **Vite**, Build Command `npm run build`, Output Directory `dist`.
4. Add your environment variable `GEMINI_API_KEY` (and optional `VITE_FIREBASE_*` overrides if deploying outside AI Studio).
5. Click **Deploy**. `vercel.json` is already included to handle all page routes smoothly.

---

## Feature Transparency Notes
- **AI Features:** Powered by real server-side Gemini API calls (`/api/gemini/*`). If `GEMINI_API_KEY` is missing, pages clearly show a setup error instead of faking responses.
- **Video Calls:** Scheduling and room codes are real Firestore records. Live WebRTC streaming requires attaching a signaling provider (LiveKit/Agora/Daily).
- **Advance Payments:** Tracks payment intents as `awaiting_gateway` or `pending_verification`. No fake payment success is simulated; attach Razorpay/UPI webhooks in `functions/src/index.ts` for production settlements.
- **Price Comparison:** Uses clearly labeled illustrative reference benchmark prices for freight/net-earnings planning.
