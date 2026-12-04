# Firebase Backend & Vercel Deployment Guide

This project preserves the original Cloudflare + Supabase codebase while adding a complete, standalone **Firebase (Auth + Firestore + Storage)** backend and **Vercel-ready** build configuration.

## 1. New Routes Added (Original UI/UX & Supabase Routes Untouched)

- **Portal Hub:** `/staff-portal`
- **Headmaster Login (Google Auth Only):** `/staff-portal/headmaster`
- **Admin Login (Firebase Email/Password or Authorized Google):** `/staff-portal/admin`
- **HM & Admin Upload Studio:** `/staff-portal/dashboard`
- **Public 11-Section Notice Directory:** `/staff-portal/notices`

Available upload sections:
- `class-5` through `class-12` (Class 5 to Class 12)
- `general-notice` (General Notice)
- `public-notice` (Public Notice)
- `tender-notice` (Tender Notice — also feeds `/tenders`)

Notices published from `/staff-portal/dashboard` also automatically appear on `/notices`, `/tenders`, `/portal`, and `/` when Firebase is configured.

---

## 2. Firebase Console Setup

1. Create or open your project in [Firebase Console](https://console.firebase.google.com/).
2. **Authentication -> Sign-in method**:
   - Enable **Google** (required for Headmaster Login).
   - Enable **Email/Password** (for Admin Login).
   - Under **Authentication -> Settings -> Authorized domains**, add your Vercel domain (e.g., `your-app.vercel.app`) and custom domain (e.g., `jadavpurvidyapith.ac.in`).
3. **Authentication -> Users**:
   - Add your Admin user(s) with Email & Password.
   - The Headmaster signs in directly using their authorized Google account (no password user needs to be pre-created).
4. **Firestore Database**:
   - Create a Firestore database in Production mode.
   - Paste the rules from `firebase/firestore.rules` into **Firestore -> Rules** and publish.
   - *(Optional)* You can also manage allowed emails dynamically in Firestore by creating document `staff_access/config` with array fields `headmasterEmails` and `adminEmails`.
5. **PDF Uploads (100% Free Spark Plan — No Blaze Upgrade Required)**:
   - You do **NOT** need to enable Firebase Storage or upgrade to the Blaze plan.
   - Uploaded PDFs (up to 10 MB) are automatically chunked and stored in **Cloud Firestore** (`firebase_pdf_files`) and served via `/api/firebase/pdf/[fileId]` with Edge CDN caching.
   - *(Optional)* You can also paste external PDF links (e.g., Google Drive links) in the dashboard form.
   - *(Optional)* If you ever upgrade to Blaze in the future and enable Storage, paste `firebase/storage.rules` into **Storage -> Rules**.
6. **Service Account (for Server / Vercel)**:
   - Go to **Project Settings -> Service Accounts -> Generate New Private Key**.

---

## 3. Vercel Environment Variables

Add these variables in **Vercel Project Settings -> Environment Variables** (and `.env.local` for local dev):

```env
# Public Firebase Web Config
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...

# Server-Only Firebase Admin Credentials
FIREBASE_PROJECT_ID=your-project
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Role Email Allowlists (Comma-separated)
HEADMASTER_ALLOWED_EMAILS=headmaster.email@gmail.com
NEXT_PUBLIC_HEADMASTER_ALLOWED_EMAIL=headmaster.email@gmail.com
ADMIN_ALLOWED_EMAILS=admin@jadavpurvidyapith.ac.in
```

Deploy directly to Vercel using `npm run build` (default Next.js preset in Vercel — no `vercel.json` needed).
