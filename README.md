# AURA APPAREL — Luxury Retail & B2B Wholesale Full-Stack E-Commerce Platform

A production-ready full-stack clothing platform built with **Next.js 14+ (App Router)**, **TypeScript**, **Tailwind CSS**, and **MongoDB (Mongoose)**, providing a dual commerce engine for consumer fashion (Men, Women, Kids) alongside an industrial-grade B2B bulk & wholesale purchasing suite.

---

## 🌟 Key Architecture & Capabilities

### 1. Consumer Retail Mode
- **Category Portals**: Tailored collections for **Men**, **Women**, and **Kids** with nested sub-category mega menus.
- **Faceted Search & Filters**: Sub-category, size, color swatch, price slider, and instant debounce search.
- **Interactive Details**: Multi-angle image gallery with zoom, live stock availability indicator, size guide modal, and verified customer reviews.
- **Cart & Slide-Over Drawer**: Persistent cart synchronized across sessions with Zustand.
- **Multi-Payment Checkout**: Stripe online credit/debit card processing, Cash on Delivery (COD), Direct Bank Wire Transfer, and mobile wallet options.

### 2. High-Volume B2B Bulk & Wholesale Engine
- **Volume Tier Pricing Engine (`lib/pricing.ts`)**: Server-side recalculated unit price reductions (e.g. 20-49 pcs, 50-99 pcs, 100+ pcs) protecting margins from client-side tampering.
- **Bulk Matrix Sheet (`/bulk-order`)**: Spreadsheet-style multi-product, multi-size/color quantity matrix grid with dynamic totals.
- **Spreadsheet Batch Import**: Instant drag-and-drop CSV or Excel (`.xlsx`) order upload with real-time stock and MOQ verification.
- **Commercial Advance Deposit Terms**: 40% advance deposit option at checkout with balance due before factory dispatch.
- **Wholesale Registration Flow (`/wholesale/register`)**: B2B partner application requiring legal Tax ID / BIN / TIN with admin approval and custom negotiated customer discounts.
- **Multi-Stage Quotation Workbench (RFQ)**: Create, negotiate, accept, decline, or convert formal quotes into production orders with downloadable official PDF quotations and invoices.

### 3. Administrator Operations Center (`/admin`)
- **Executive Analytics**: Recharts visualizations comparing monthly retail margins vs B2B volume velocity, low stock alerts, and KPI cards.
- **Product Inventory**: Variant stock control, bulk tier configuration, MOQ thresholds, and pack options.
- **Order Management**: Status lifecycle tracking (`pending`, `processing`, `shipped`, `delivered`, `cancelled`) with automated transactional customer email notifications.
- **RFQ Quotation Workbench**: Set custom unit prices, validity periods, and manufacturer notes.
- **Wholesale Account Verification**: Review corporate tax credentials and assign personalized margin discounts (0-80%).

---

## 🚀 Tech Stack

| Domain | Technology |
|---|---|
| **Framework** | Next.js 14.2+ (App Router, Server Components + Client Islands) |
| **Language & Typing** | TypeScript 5 (Strict Mode) |
| **Styling** | Tailwind CSS 3.4, PostCSS, Cormorant Garamond & Inter Typography |
| **Database & ODM** | MongoDB with Mongoose 8 (Cached Connection Singleton) |
| **Authentication** | NextAuth.js v4 (JWT session, Credentials, Google Provider) + bcryptjs |
| **Form Validation** | Zod + React Hook Form |
| **State Management** | Zustand (with persistent LocalStorage middleware) |
| **Spreadsheet Engine** | PapaParse (CSV) + SheetJS XLSX (Excel) |
| **Payments** | Stripe API (with sandbox test simulation) + Bank Wire |
| **Notifications** | Nodemailer (SMTP with graceful mock logger fallback) |
| **Documents** | Clean printable / PDF Invoice and Commercial Quotation templates |

---

## 📁 Folder Structure

```
ecommerce/
├── app/
│   ├── (auth)/login, register, forgot-password
│   ├── (shop)/men, women, kids, shop, products/[slug], cart, checkout, order-confirmation/[id]
│   ├── bulk-order/page.tsx (Matrix sheet & CSV upload)
│   ├── wholesale/ (Overview & registration)
│   ├── account/ (Profile, orders, quotes, wishlist)
│   ├── admin/ (Dashboard, products, orders, quotes, wholesale, coupons, reports)
│   ├── api/
│   │   ├── auth/, products/, orders/, bulk/, wholesale/, reviews/, wishlist/, coupons/, payments/, pdf/, seed/
│   ├── layout.tsx, globals.css, loading.tsx, error.tsx, not-found.tsx
├── components/
│   ├── layout/ (Navbar, MegaMenu, CartDrawer, Footer, ThemeToggle)
│   ├── products/ (ProductCard, ProductCatalogView, ProductFilters, BulkTierTable, SizeGuideModal)
│   ├── bulk/ (BulkMatrixTable, BulkCsvUploader, QuoteStatusBadge, BulkOrderPageClient, MyQuotesClient)
│   ├── admin/ (AdminSidebar, AdminNavbar, MetricCard, SalesChart, AdminOrdersClient, AdminQuotesClient, AdminWholesaleClient)
│   └── providers/ (AuthProvider, ToastProvider)
├── lib/
│   ├── db.ts (Cached MongoDB connection)
│   ├── auth.ts (NextAuth config)
│   ├── pricing.ts (Server-side volume tier and wholesale discount logic)
│   ├── email.ts (Transactional email notifications)
│   ├── cloudinary.ts (Image upload utility)
│   ├── constants.ts (Brand configs, categories, standard sizes, colors)
│   └── utils.ts (Currency formatting, dates, slugify, order IDs)
├── models/ (User, Product, Order, BulkQuote, Review, Coupon, Banner)
├── store/ (useCartStore with Zustand)
├── types/ (Complete TypeScript definitions)
├── scripts/ (seed.ts full catalog seeder)
├── .env.example
└── README.md
```

---

## ⚡ Quickstart & Installation

### 1. Clone & Install Dependencies
```bash
git clone <repository-url>
cd ecommerce
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your MongoDB connection string:
```env
MONGODB_URI=mongodb://localhost:27017/aura_apparel
NEXTAUTH_SECRET=your-random-32-character-secret-key
NEXTAUTH_URL=http://localhost:3000
```

### 3. Seed the Database
Populate sample luxury products across Men, Women, and Kids with bulk tiers, demo administrator, and verified wholesale partner accounts:
```bash
npm run seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🔑 Pre-Seeded Test Credentials

| Role | Email | Password | Privileges |
|---|---|---|---|
| **Administrator** | `admin@auraapparel.com` | `admin123456` | Full `/admin` panel access, price quotations, order fulfillment |
| **Wholesale Partner** | `wholesale@acmebrand.com` | `wholesale123456` | Approved B2B status, 20% baseline discount, advance terms |
| **Retail Buyer** | `buyer@example.com` | `buyer123456` | Standard retail customer with sample order history |

---

## ☁️ Deployment Guide

### Deploying to MongoDB Atlas
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a Database User and add Network Access (allow IP `0.0.0.0/0` for Vercel).
3. Copy your connection string:
   ```
   mongodb+srv://<username>:<password>@cluster0.mongodb.net/aura_apparel?retryWrites=true&w=majority
   ```

### Deploying to Vercel
1. Push your repository to GitHub or GitLab.
2. Import the project into [Vercel](https://vercel.com).
3. Set the Environment Variables in the Vercel Project Settings:
   - `MONGODB_URI`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (set to your Vercel deployment URL, e.g. `https://your-brand.vercel.app`)
   - `STRIPE_SECRET_KEY` & `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (optional)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (optional)
4. Deploy! After deployment, run the seed endpoint once by visiting `https://your-brand.vercel.app/api/seed` or via terminal `npm run seed`.

---

## 📄 License
MIT License. Crafted with precision for high-volume modern apparel brands.

