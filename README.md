# Suitlease

A modern property rental and apartment management platform built with React, TypeScript, and Firebase.

##  Features

-  Firebase Authentication (Email + Google)
-  Browse and filter apartment listings
-  Apply for rental agreements
-  Stripe payment integration
-  Interactive maps with Leaflet
-  Admin dashboard (manage members, agreements, coupons)
-  Announcement system
-  Coupon/discount system

## Tech Stack

### Frontend
- React 19 + TypeScript
- Vite 7
- Tailwind CSS v4 + DaisyUI v5
- Firebase Auth
- Stripe
- Leaflet Maps
- Framer Motion
- React Router v7
- Axios

### Backend
- Node.js + Express
- MongoDB (Atlas)
- Firebase Admin SDK
- Stripe
- Deployed on Vercel

## Getting Started

### Prerequisites
- Node.js 24
- npm

### Installation

1. Install dependencies from the client directory.
```bash
npm ci
```

2. Create a `.env.local` file with your credentials:
```bash
VITE_API_URL=http://localhost:5000
VITE_SUPPORT_EMAIL=
VITE_apiKey=
VITE_authDomain=
VITE_projectId=
VITE_storageBucket=
VITE_messagingSenderId=
VITE_appId=
VITE_STRIPE_PUBLISHABLE_KEY=
```

Use the URL of your trusted Suitlease backend. Run both projects with `npm run dev` to sign in without email verification. Production still requires verification. The server determines roles and charges the approved rent in USD for the current UTC month. Coupon listings do not reduce rent. Payment history updates after the server receives the signed Stripe webhook. Keep all secret keys on the server.

3. Start the development server:
```bash
npm run dev
```

## 🧪 Running Tests

```bash
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

## Deployment

Set `VITE_API_URL` to the deployed API origin before building. Set `VITE_SUPPORT_EMAIL` to a monitored inbox to display the support link. Leave it empty to hide the link.

For Firebase Hosting, select your project explicitly with `firebase deploy --only hosting --project <project-id>`. Use the same project as `VITE_projectId`.

## Project Structure


src/
├── assets/            # Images and animations
├── Components/        # Shared components
│   ├── Navbar.tsx
│   └── Footer.tsx
├── context/           # React context providers
│   ├── AuthContext.tsx
│   ├── AuthProvider.tsx
│   └── StripeProvider.tsx
├── Firebase/          # Firebase configuration
│   └── firebase.config.ts
├── hooks/             # Custom React hooks
│   ├── useAuth.tsx
│   └── useUserInfo.tsx
├── pages/             # All page components
│   ├── Apartments/    # Apartment listing
│   ├── Authentication/# Login and Register
│   ├── DashBoard/     # Admin and member dashboards
│   ├── Home/          # Homepage sections
│   └── Layout/        # Layout components
├── routes/            # React Router configuration
│   ├── Privateroute.tsx
│   ├── RoleRoute.tsx
│   └── router.tsx
├── test/              # Test files
├── types/             # TypeScript interfaces
│   └── index.ts
├── utils/             # Utility functions
│   └── formatPrice.ts
└── main.tsx           # App entry point

## User Roles

| Role | Access |
|---|---|
| **User** | Browse apartments, view announcements |
| **Member** | Make payments, view payment history |
| **Admin** | Manage members, agreements, coupons, announcements |

## Security

- Firebase Auth token verification on all protected routes
- Environment variables for all secrets
- Firebase Security Rules configured
- CORS restricted to production domains

