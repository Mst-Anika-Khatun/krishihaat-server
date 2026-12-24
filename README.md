# KrishiHaat — Backend Server (Express + MongoDB + BetterAuth + SSLCommerz + Gemini AI)

**KrishiHaat** is a full-stack, role-based Farm-to-Home Harvest Pre-Order Platform for Bangladesh. This repository contains the modular Express.js + TypeScript backend API.

## Live API URL
- Production Server: https://krishihaat-server-plum.vercel.app
- Live Client URL: https://client-mu-ten-97.vercel.app

## Admin & Test Credentials (after running `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@krishihaat.com` | `Admin123` |
| **Verified Operator** | `operator1@krishihaat.com` | `Operator123` |
| **Verified Operator** | `operator2@krishihaat.com` | `Operator123` |
| **Pending Operator** | `pending.operator@krishihaat.com` | `Operator123` |
| **Buyer (User)** | `buyer@krishihaat.com` | `Buyer123` |

## Key Features
- **Modular Architecture**: Feature-based modules (`modules/user`, `modules/crop`, `modules/batch`, `modules/order`, `modules/payment`, `modules/analytics`, `modules/ai`), each with dedicated route, controller, service, and Mongoose model.
- **5 Core MongoDB Collections**: `user` (shared with BetterAuth), `crops`, `batches`, `orders`, `payments`.
- **BetterAuth + JWT Role-Based Access Control**: `verifyToken`, `verifyUser`, `verifyOperator`, `verifyVerifiedOperator`, and `verifyAdmin` middlewares with strict `req.user.email` filtering.
- **Server-Side Search, Filter, Sort & Pagination**: MongoDB-powered search, category/district filters, sorting, and 9-per-page pagination on `/api/batches`.
- **SSLCommerz Sandbox Integration + Atomic Anti-Overselling**: Server-side price calculation, SSLCommerz validation API verification, and atomic `Batch.findOneAndUpdate` (`availableKg >= quantityKg`) so `availableKg` never drops below `0`.
- **MongoDB Aggregation Analytics**: Operator and Admin dashboard KPIs and category revenue charts built with `$match`, `$group`, `$sum`, and `$lookup`.
- **Google Gemini AI Integration (Server-Only)**:
  - `POST /api/ai/assistant` — KrishiHaat Harvest Assistant chatbot grounded in live open batches from MongoDB.
  - `POST /api/ai/crop-tips` — Storage & Bangladeshi recipe tips for any crop.
  - `POST /api/ai/batch-description` — AI Harvest Batch description writer for verified operators.

## NPM Packages Used
- `express`, `cors`, `cookie-parser`, `dotenv`
- `mongoose`, `mongodb`
- `better-auth`, `jsonwebtoken`
- `@google/generative-ai`
- `typescript`, `tsx`

## Setup & Commands
```bash
cp .env.example .env
# Fill in MongoDB URI, BetterAuth secret, JWT secret, SSLCommerz sandbox, and Gemini API key
npm install
npm run seed
npm run dev
```
