#!/bin/bash

# Ocean Gate - Start Development Servers
# This script sets up database, installs dependencies, and starts both servers

echo "🌊 Starting Ocean Gate Development Servers..."
echo ""

# Function to check if PostgreSQL is installed
check_postgres_installed() {
  if command -v psql &> /dev/null; then
    return 0
  else
    return 1
  fi
}

# Function to check if PostgreSQL is running
check_postgres_running() {
  if pg_isready &> /dev/null; then
    return 0
  else
    return 1
  fi
}

# Function to start PostgreSQL
start_postgres() {
  echo "🗄️  Starting PostgreSQL..."
  if command -v brew &> /dev/null; then
    # Try PostgreSQL 14 first, then latest
    if brew services list | grep -q "postgresql@14"; then
      brew services start postgresql@14 2>/dev/null || true
    elif brew services list | grep -q "postgresql"; then
      brew services start postgresql 2>/dev/null || true
    else
      echo "⚠️  PostgreSQL service not found. Please install PostgreSQL first:"
      echo "   brew install postgresql@14"
      echo "   brew services start postgresql@14"
      exit 1
    fi
    # Wait for PostgreSQL to be ready
    echo "⏳ Waiting for PostgreSQL to start..."
    for i in {1..10}; do
      if pg_isready &> /dev/null; then
        echo "✅ PostgreSQL is running"
        return 0
      fi
      sleep 1
    done
    echo "⚠️  PostgreSQL might not be ready yet. Continuing anyway..."
  else
    echo "⚠️  Homebrew not found. Please start PostgreSQL manually."
    exit 1
  fi
}

# Function to setup database
setup_database() {
  echo "🗄️  Setting up database..."
  
  # Get username from DATABASE_URL or use current user
  DB_USER=$(whoami)
  if [ -f "backend/.env" ]; then
    DB_URL=$(grep "^DATABASE_URL=" backend/.env | cut -d '=' -f2 | tr -d '"')
    if [[ $DB_URL == *"@"* ]]; then
      DB_USER=$(echo $DB_URL | sed -n 's|.*://\([^:]*\).*|\1|p')
    fi
  fi
  
  # Check if database exists
  if psql -U "$DB_USER" -lqt | cut -d \| -f 1 | grep -qw ocean_gate; then
    echo "✅ Database 'ocean_gate' already exists"
  else
    echo "📦 Creating database 'ocean_gate'..."
    psql -U "$DB_USER" -d postgres -c "CREATE DATABASE ocean_gate;" 2>/dev/null || {
      echo "⚠️  Could not create database. It might already exist or you need to create it manually."
    }
  fi
  
  # Push schema to database
  echo "📋 Pushing database schema..."
  cd backend
  npx prisma db push --accept-data-loss &> /dev/null || {
    echo "⚠️  Database schema push failed. Continuing anyway..."
  }
  cd ..
  echo "✅ Database setup complete"
}

# Check and setup PostgreSQL
if ! check_postgres_installed; then
  echo "❌ PostgreSQL is not installed!"
  echo ""
  echo "Please install PostgreSQL first:"
  echo "  brew install postgresql@14"
  echo "  brew services start postgresql@14"
  exit 1
fi

if ! check_postgres_running; then
  start_postgres
else
  echo "✅ PostgreSQL is already running"
fi

# Setup database
setup_database

echo ""

# Check if node_modules exist
if [ ! -d "node_modules" ]; then
  echo "📦 Installing root dependencies..."
  npm install
fi

if [ ! -d "backend/node_modules" ]; then
  echo "📦 Installing backend dependencies..."
  cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "📦 Installing frontend dependencies..."
  cd frontend && npm install && cd ..
fi

# Generate Prisma client if needed
if [ ! -d "backend/src/generated/prisma" ]; then
  echo "🔧 Generating Prisma client..."
  cd backend && npm run prisma:generate && cd ..
fi

echo ""
echo "🚀 Starting servers..."
echo "   Backend:  http://localhost:5000"
echo "   Frontend: http://localhost:5173"
echo "   Database: PostgreSQL (ocean_gate)"
echo ""

# Start both servers
npm run dev

