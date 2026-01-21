# 🗄️ Local PostgreSQL Setup (No Docker)

## Step 1: Install PostgreSQL

### macOS (using Homebrew)

```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install PostgreSQL
brew install postgresql@14

# Start PostgreSQL service
brew services start postgresql@14
```

### macOS (using Postgres.app - GUI)

1. Download from: https://postgresapp.com/
2. Install and open the app
3. Click "Initialize" to create a new server
4. Default connection: `postgresql://localhost`

### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### Windows

1. Download from: https://www.postgresql.org/download/windows/
2. Run the installer
3. Remember the password you set for the `postgres` user
4. PostgreSQL will run as a Windows service

---

## Step 2: Create Database and User

### Connect to PostgreSQL

**macOS/Linux:**
```bash
psql postgres
```

**Windows:**
- Open "SQL Shell (psql)" from Start Menu
- Press Enter for all defaults (host, port, database, username)
- Enter the password you set during installation

### Create Database and User

Once connected, run these SQL commands:

```sql
-- Create database
CREATE DATABASE ocean_gate;

-- Create user (optional - you can use 'postgres' user for development)
CREATE USER ocean_user WITH PASSWORD 'ocean_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE ocean_gate TO ocean_user;

-- Connect to the new database
\c ocean_gate

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO ocean_user;

-- Exit
\q
```

**Note:** For development, you can skip creating a new user and just use the default `postgres` user.

---

## Step 3: Update .env File

Edit `backend/.env` and set your `DATABASE_URL`:

### Option A: Using default postgres user
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ocean_gate?schema=public"
```

### Option B: Using custom user
```env
DATABASE_URL="postgresql://ocean_user:ocean_password@localhost:5432/ocean_gate?schema=public"
```

**Replace:**
- `YOUR_PASSWORD` with your actual PostgreSQL password
- `ocean_password` if you used a different password

---

## Step 4: Test Connection

```bash
# Test if PostgreSQL is running
pg_isready

# Or test connection with psql
psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/ocean_gate"
```

---

## Step 5: Run Migrations

```bash
npm run prisma:migrate
```

---

## Troubleshooting

### PostgreSQL not starting

**macOS:**
```bash
# Check status
brew services list

# Start manually
brew services start postgresql@14

# Or start without service
pg_ctl -D /usr/local/var/postgresql@14 start
```

**Linux:**
```bash
# Check status
sudo systemctl status postgresql

# Start service
sudo systemctl start postgresql
```

### Can't connect - Authentication failed

1. Check your password in `.env`
2. Try using the `postgres` user instead
3. Check PostgreSQL logs for errors

### Port 5432 already in use

If another PostgreSQL instance is running:
```bash
# Find what's using the port
lsof -i :5432

# Stop other instance or use different port
```

### Reset Database (if needed)

```bash
# Connect to postgres database
psql postgres

# Drop and recreate
DROP DATABASE ocean_gate;
CREATE DATABASE ocean_gate;
\q

# Run migrations again
npm run prisma:migrate
```

---

## Quick Commands Reference

```bash
# Start PostgreSQL (macOS)
brew services start postgresql@14

# Stop PostgreSQL (macOS)
brew services stop postgresql@14

# Check if running
pg_isready

# Connect to database
psql postgres
psql ocean_gate

# List databases
psql postgres -c "\l"

# List tables (after connecting)
\dt
```

