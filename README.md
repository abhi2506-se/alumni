# 🎓 Alumni Portal — Full-Stack Production System

A complete, production-ready Alumni Portal that connects **Students**, **Alumni**, and **Admin (College)** in a secure, interactive, and AI-powered platform.

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Backend | Next.js API Routes (Node.js) |
| Database | PostgreSQL (Neon/Supabase) |
| ORM | Prisma |
| Auth | NextAuth v5 (Credentials + OTP) |
| Realtime | Pusher |
| File Storage | Cloudinary |
| AI | OpenAI GPT-4o-mini |
| Email | Nodemailer (Gmail/SMTP) |
| Deployment | Vercel + Neon DB |

---

## 📁 Project Structure

```
alumni-portal/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx          # 2-step login: credentials + OTP
│   │   └── register/page.tsx       # Role-based registration
│   ├── (admin)/
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx      # Admin analytics dashboard
│   │   ├── users/page.tsx          # Approve/reject/manage users
│   │   ├── complaints/page.tsx     # AI-prioritized complaints
│   │   ├── events/page.tsx         # Event management
│   │   ├── jobs/page.tsx           # Job management
│   │   ├── gallery/page.tsx        # Media gallery
│   │   ├── courses/page.tsx        # Course management
│   │   └── announcements/page.tsx  # Broadcast announcements
│   ├── (student)/
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx      # Student overview
│   │   ├── connections/page.tsx    # Find & connect with alumni
│   │   ├── chat/[roomId]/page.tsx  # 1-on-1 realtime chat
│   │   ├── jobs/page.tsx           # Browse & apply to jobs
│   │   ├── events/page.tsx         # Upcoming events
│   │   ├── complaints/new/page.tsx # AI-assisted complaint form
│   │   ├── assistant/page.tsx      # AI career chatbot
│   │   └── profile/page.tsx        # Student profile
│   ├── (alumni)/
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx      # Alumni overview
│   │   ├── connections/page.tsx    # Manage connection requests
│   │   ├── chat/[roomId]/page.tsx  # Student mentorship chat
│   │   ├── jobs/page.tsx           # Post & manage job listings
│   │   ├── posts/page.tsx          # Share career updates
│   │   └── profile/page.tsx        # Alumni profile
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts
│   │   │   ├── register/route.ts   # New user registration
│   │   │   └── send-otp/route.ts   # OTP generation & email
│   │   ├── connections/route.ts    # Connection CRUD + Pusher
│   │   ├── messages/route.ts       # Chat messages + Pusher
│   │   ├── jobs/route.ts           # Job board CRUD
│   │   ├── events/route.ts         # Events CRUD
│   │   ├── complaints/route.ts     # Complaints + AI classification
│   │   ├── notifications/route.ts  # Notification system
│   │   ├── admin/users/route.ts    # Admin user management
│   │   └── ai/
│   │       ├── chatbot/route.ts    # OpenAI career chatbot
│   │       └── classify-complaint/ # AI complaint classification
│   ├── layout.tsx                  # Root layout + providers
│   ├── page.tsx                    # Public landing page
│   └── pending-approval/page.tsx   # Awaiting admin approval
├── components/
│   ├── shared/
│   │   ├── Sidebar.tsx             # Role-aware navigation
│   │   └── TopBar.tsx              # Notifications + search + theme
│   └── chat/
│       ├── ChatRoom.tsx            # Realtime chat component
│       └── AiChatbot.tsx           # AI assistant UI
├── lib/
│   ├── auth.ts                     # NextAuth v5 config + OTP flow
│   ├── prisma.ts                   # Singleton Prisma client
│   ├── email.ts                    # Nodemailer + OTP emails
│   ├── pusher.ts                   # Pusher server + client
│   ├── ai.ts                       # OpenAI chatbot + classification
│   └── utils.ts                    # Helper utilities
├── prisma/
│   ├── schema.prisma               # Full database schema
│   └── seed.ts                     # Initial admin seeding
├── middleware.ts                   # RBAC route protection
├── .env.example                    # Environment variables template
└── package.json
```

---

## 🗄️ Database Schema

Full Prisma schema covers:
- **Users** — Role-based (Admin/Student/Alumni) with approval workflow
- **Profiles** — Base, StudentProfile, AlumniProfile (role-specific)
- **Connections** — Student ↔ Alumni with PENDING/ACCEPTED/REJECTED flow
- **ChatRooms** — Created automatically on connection acceptance
- **Messages** — Persistent 1-on-1 chat with read receipts
- **Jobs** — Posted by alumni, applied by students
- **Events** — CRUD with registration/attendance
- **Complaints** — AI-classified with priority tagging
- **Notifications** — Realtime + persistent
- **Gallery**, **Courses**, **Announcements**, **Posts**

---

## 🔐 Authentication Flow

```
User → Enter Email+Password → Server validates →
  → If valid: Generate 6-digit OTP → Send to email →
  → User enters OTP → Verify → Create JWT session →
  → Redirect to role-specific dashboard
```

All account changes trigger an **automatic email notification**.

---

## 💬 Connection & Chat Flow

```
Student finds Alumni → Sends connection request →
Alumni accepts → ChatRoom created automatically →
Both can now message in realtime via Pusher →
Persistent history stored in PostgreSQL
```

---

## 🤖 AI Features

### 1. Career Chatbot
- GPT-4o-mini powered assistant
- Helps with career guidance, resume tips, interview prep
- Maintains conversation history per session

### 2. Smart Complaint Classification
- Auto-detects: `TECHNICAL | ACADEMIC | HARASSMENT | ADMINISTRATIVE | OTHER`
- Auto-assigns priority: `LOW | MEDIUM | HIGH | URGENT`
- Generates AI summary + suggested admin action
- Sensitivity warnings for harassment cases

---

## ⚡ Quick Start

### 1. Clone & Install
```bash
git clone <repo>
cd alumni-portal
npm install
```

### 2. Set up Environment
```bash
cp .env.example .env
# Fill in all values in .env
```

### 3. Set up Database
```bash
# Push schema to your PostgreSQL (Neon/Supabase)
npm run db:push

# Seed initial admin user
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
```

Visit `http://localhost:3000` and log in with your admin credentials.

---

## 🌐 Deployment (Vercel + Neon)

### Database (Neon)
1. Create account at [neon.tech](https://neon.tech)
2. Create new project → copy connection string
3. Paste into `DATABASE_URL` in `.env`

### Pusher
1. Create account at [pusher.com](https://pusher.com)
2. Create new Channels app
3. Copy keys to `.env`

### Cloudinary
1. Create account at [cloudinary.com](https://cloudinary.com)
2. Copy cloud name, API key, API secret

### Vercel Deployment
```bash
npm install -g vercel
vercel --prod
```
Add all environment variables in Vercel Dashboard → Settings → Environment Variables.

---

## 👥 Default Admin Login

After running `npm run db:seed`:
- **Email:** `admin@college.edu`
- **Password:** `Admin@123456`
- **OTP:** Check your configured email inbox

---

## 🔧 Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/send-otp` | Validate credentials & send OTP |
| GET | `/api/connections` | List connections |
| POST | `/api/connections` | Send connection request |
| PATCH | `/api/connections` | Accept/reject connection |
| GET | `/api/messages?roomId=` | Load chat messages |
| POST | `/api/messages` | Send message (triggers Pusher) |
| GET | `/api/jobs` | List jobs with filters |
| POST | `/api/jobs` | Create job posting |
| GET | `/api/events` | List events |
| POST | `/api/events` | Create event (admin) |
| POST | `/api/complaints` | Submit complaint (AI-classified) |
| PATCH | `/api/complaints` | Update complaint status (admin) |
| POST | `/api/ai/chatbot` | AI career chatbot |
| POST | `/api/ai/classify-complaint` | AI complaint classification |
| GET | `/api/notifications` | Get notifications |
| PATCH | `/api/admin/users` | Approve/reject/verify users |

---

## 🎯 Additional Features to Add

- **Video Calls** — Integrate Agora/Daily.co for video mentorship
- **Resume Builder** — AI-powered resume generator
- **Job Recommendations** — AI-matched job suggestions based on profile
- **Analytics Dashboard** — Detailed charts (Recharts/Chart.js)
- **Mobile App** — React Native with same API
- **Bulk Announcements** — Email all students/alumni at once
- **Alumni Verification** — LinkedIn OAuth verification
- **Mentorship Programs** — Structured mentorship with goals/milestones

---

## 📄 License

MIT — Built for educational and production use.
