# SERVANT OS

منصة إدارة خدمة الشباب – إصدار 1.

## Stack
- Frontend: HTML5 + CSS3 + Vanilla JS + Vite
- Backend: Node.js + Express-style Vercel Serverless (function واحدة)
- DB/Auth/Storage: Supabase
- PWA: Manifest + Service Worker

## Setup
1. `npm install`
2. انسخ `.env.example` إلى `.env` واملأ القيم.
3. شغّل migrations في Supabase SQL editor بالترتيب:
   - `0001_init_schema.sql`
   - `0002_rls_policies.sql`
   - `0003_seed_roles.sql`
4. `npm run dev` → http://localhost:5173
5. لاختبار API محلياً: `vercel dev`

## Deploy
- اربط الريبو بـ Vercel.
- أضف متغيرات البيئة في Vercel Dashboard.
- Deploy.

## Functions
- `api/index.js` — البوابة الوحيدة (كل الموارد).