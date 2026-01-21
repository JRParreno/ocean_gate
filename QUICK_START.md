# 🚀 Quick Start Guide

## Step 1: Install Dependencies

```bash
npm run install:all
```

## Step 2: Set Up Database

### Option A: Using Docker (Easiest - Recommended)

1. **Start PostgreSQL with Docker:**
   ```bash
   npm run db:start
   ```

2. **Update `backend/.env` file:**
   ```env
   DATABASE_URL="postgresql://ocean_user:ocean_password@localhost:5432/ocean_gate?schema=public"
   ```

3. **Run migrations:**
   ```bash
   npm run prisma:migrate
   ```

### Option B: Install PostgreSQL Locally

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Then create database:**
```bash
psql postgres
CREATE DATABASE ocean_gate;
CREATE USER ocean_user WITH PASSWORD 'ocean_password';
GRANT ALL PRIVILEGES ON DATABASE ocean_gate TO ocean_user;
\q
```

**Update `backend/.env`:**
```env
DATABASE_URL="postgresql://ocean_user:ocean_password@localhost:5432/ocean_gate?schema=public"
```

## Step 3: Configure Backend Environment

Edit `backend/.env` and set:
- `JWT_SECRET` - Any random string (for production, use a strong secret)
- `EMAIL_*` - Your email service credentials (optional for development)

## Step 4: Generate Prisma Client

```bash
npm run prisma:generate
```

## Step 5: Run Migrations

```bash
npm run prisma:migrate
```

## Step 6: Start Development Servers

```bash
npm run dev
```

This will start:
- **Backend API** → http://localhost:5000
- **Frontend** → http://localhost:5173

## 🛑 Stop Database (Docker)

```bash
npm run db:stop
```

## 🔄 Reset Database (Docker)

```bash
npm run db:reset
```

---

## Troubleshooting

### Database Connection Error

1. **Check if Docker container is running:**
   ```bash
   docker ps | grep ocean_gate_db
   ```

2. **Check database logs:**
   ```bash
   docker logs ocean_gate_db
   ```

3. **Verify connection string in `backend/.env`**

### Port Already in Use

If port 5432 is already in use, change it in `docker-compose.yml`:
```yaml
ports:
  - "5433:5432"  # Use 5433 instead
```

Then update `DATABASE_URL` to use port 5433.

