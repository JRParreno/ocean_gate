# 🌊 Ocean Gate

A comprehensive seafarer management and visa processing platform connecting seafarers with manning agencies.

## 🚀 Tech Stack

### Backend
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **PostgreSQL** - Database
- **Prisma** - ORM
- **JWT** - Authentication
- **Multer** - File uploads
- **Nodemailer** - Email service

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Routing
- **Axios** - HTTP client
- **React Hook Form** - Form handling

## 📁 Project Structure

```
ocean_gate/
├── backend/
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Auth, upload, etc.
│   │   ├── utils/         # Helpers, email, logger
│   │   ├── config/        # Database config
│   │   └── server.ts      # Entry point
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   └── uploads/           # File uploads directory
├── frontend/
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── services/     # API services
│   │   ├── hooks/         # Custom hooks
│   │   └── App.tsx        # Main app component
│   └── public/
└── README.md
```

## 🛠️ Setup Instructions

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

### Quick Start (Recommended)

1. **Install all dependencies:**
```bash
npm run install:all
```

2. **Set up backend environment variables:**
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and configure:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASS` - Email service credentials
- `FRONTEND_URL` - Frontend URL (default: http://localhost:5173)

3. **Generate Prisma client and run migrations:**
```bash
npm run prisma:generate
npm run prisma:migrate
```

4. **Run both backend and frontend together:**
```bash
npm run dev
```

This will start:
- Backend on `http://localhost:5000`
- Frontend on `http://localhost:5173`

### Individual Setup

#### Backend Only

```bash
cd backend
npm install
npm run dev
```

#### Frontend Only

```bash
cd frontend
npm install
npm run dev
```

## 🎨 Color Scheme

The application uses a seafarer-themed color palette:
- **Blue** (`#1e40af`) - Primary color, represents the ocean
- **Yellow** (`#f59e0b`) - Secondary color, represents navigation/guidance
- **Red** (`#dc2626`) - Accent color, represents alerts/important actions

## 📋 Features

### Step 1: Registration
- **Seafarer Registration**
  - Email verification required
  - Upload Passport and Seafarer's Record Book documents
  - Unique ID generation

- **Manning Agency Registration**
  - Email verification required
  - Upload DMW and SEC certificates

### Step 2: Validation
- Seafarer must create account to get unique ID
- Upload required documents (Passport, Seafarer's Record Book)
- Manning agency can confirm employment
- Employment status tracking

### Admin Features
- Dashboard with statistics
- User and agency management
- Document monitoring
- Audit logs
- Report generation

## 🔐 Authentication

The system uses JWT tokens for authentication. After registration, users must verify their email before logging in.

## 📝 API Endpoints

### Auth
- `POST /api/auth/register/seafarer` - Register seafarer
- `POST /api/auth/register/agency` - Register manning agency
- `POST /api/auth/login` - Login
- `GET /api/auth/verify-email?token=...` - Verify email

### Documents
- `POST /api/documents/upload` - Upload documents (authenticated)
- `GET /api/documents/my-documents` - Get user documents (authenticated)

### Employment
- `POST /api/employment/confirm` - Confirm employment (agency only)
- `GET /api/employment/seafarer/:uniqueId` - Get seafarer by unique ID (agency only)

### Admin

#### Dashboard
- `GET /api/admin/dashboard/stats` - Get dashboard statistics

#### User Management
- `GET /api/admin/users` - Get all users (with pagination and search)
- `GET /api/admin/users/:id` - Get user by ID with full details
- `PUT /api/admin/users/:id` - Update user (name, email, employment status, etc.)
- `DELETE /api/admin/users/:id` - Delete user
- `POST /api/admin/users/:id/verify-email` - Manually verify user email

#### Agency Management
- `GET /api/admin/agencies` - Get all agencies (with pagination and search)
- `GET /api/admin/agencies/:id` - Get agency by ID with full details
- `PUT /api/admin/agencies/:id` - Update agency (email, company name, agency code, etc.)
- `DELETE /api/admin/agencies/:id` - Delete agency
- `POST /api/admin/agencies/:id/verify-email` - Manually verify agency email

#### Document Management
- `GET /api/admin/documents` - Get all documents (with filters: type, status, userId, agencyId)
- `GET /api/admin/documents/:id` - Get document by ID
- `PUT /api/admin/documents/:id/verify` - Verify or reject document
- `DELETE /api/admin/documents/:id` - Delete document

#### Admin Management
- `GET /api/admin/admins` - Get all admins (with pagination and search)
- `GET /api/admin/admins/:id` - Get admin by ID
- `POST /api/admin/admins` - Create new admin account
- `PUT /api/admin/admins/:id` - Update admin (super admin only)
- `DELETE /api/admin/admins/:id` - Delete admin (super admin only, cannot delete self)

#### Employment Management
- `GET /api/admin/employment` - Get all employment confirmations (with filters)
- `PUT /api/admin/employment/:id/status` - Update employment status

#### Reports
- `POST /api/admin/reports/generate` - Generate report (USERS_SUMMARY, AGENCIES_SUMMARY, DOCUMENTS_SUMMARY, EMPLOYMENT_SUMMARY)
- `GET /api/admin/reports` - Get all generated reports
- `GET /api/admin/reports/:id` - Get report by ID

#### Audit Logs
- `GET /api/admin/audit-logs` - Get audit logs (with pagination and filters)

## 🗄️ Database Schema

Key models:
- **User** - Seafarers
- **ManningAgency** - Manning agencies
- **Admin** - Administrators
- **Document** - Uploaded documents
- **EmploymentConfirmation** - Employment confirmations
- **AuditLog** - System audit logs
- **Report** - Generated reports

## 🚧 Development Status

- ✅ Backend structure and API
- ✅ Database schema
- ✅ Landing page
- ✅ Root scripts for running both servers
- ⏳ Registration pages
- ⏳ Login page
- ⏳ Admin dashboard
- ⏳ Document upload UI

## 📜 Available Scripts

From the root directory:

- `npm run dev` - Run both backend and frontend concurrently
- `npm run dev:backend` - Run only backend
- `npm run dev:frontend` - Run only frontend
- `npm run install:all` - Install dependencies for root, backend, and frontend
- `npm run build` - Build both backend and frontend for production
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio (database GUI)

## 📄 License

ISC

