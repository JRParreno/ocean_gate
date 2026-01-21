# Database Setup Guide

## Option 1: Local PostgreSQL (Recommended for Development)

### Install PostgreSQL

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download and install from [PostgreSQL Official Website](https://www.postgresql.org/download/windows/)

### Create Database

1. Connect to PostgreSQL:
```bash
psql postgres
```

2. Create database and user:
```sql
CREATE DATABASE ocean_gate;
CREATE USER ocean_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ocean_gate TO ocean_user;
\q
```

3. Update `.env` file in `backend/`:
```env
DATABASE_URL="postgresql://ocean_user:your_password@localhost:5432/ocean_gate?schema=public"
```

### Run Migrations

```bash
npm run prisma:migrate
```

---

## Option 2: Docker PostgreSQL (Quick Setup)

### Using Docker Compose

Create `docker-compose.yml` in the root directory:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:14
    container_name: ocean_gate_db
    environment:
      POSTGRES_USER: ocean_user
      POSTGRES_PASSWORD: ocean_password
      POSTGRES_DB: ocean_gate
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

Start the database:
```bash
docker-compose up -d
```

Update `.env`:
```env
DATABASE_URL="postgresql://ocean_user:ocean_password@localhost:5432/ocean_gate?schema=public"
```

Run migrations:
```bash
npm run prisma:migrate
```

---

## Option 3: Cloud Database (Production)

### Using Supabase (Free Tier Available)

1. Go to [Supabase](https://supabase.com)
2. Create a new project
3. Get your connection string from Settings > Database
4. Update `.env`:
```env
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres"
```

### Using Railway, Render, or Neon

Similar process - get the connection string from your provider and update `.env`.

---

## Troubleshooting

### Error: Can't reach database server

1. **Check if PostgreSQL is running:**
   ```bash
   # macOS/Linux
   brew services list | grep postgresql
   # or
   pg_isready
   
   # Check if port 5432 is in use
   lsof -i :5432
   ```

2. **Verify connection string format:**
   ```
   postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE_NAME?schema=public
   ```

3. **Test connection:**
   ```bash
   psql "postgresql://user:password@localhost:5432/ocean_gate"
   ```

4. **Check firewall settings** if using remote database

### Reset Database

If you need to start fresh:
```bash
cd backend
npx prisma migrate reset
```

This will drop the database, recreate it, and run all migrations.

