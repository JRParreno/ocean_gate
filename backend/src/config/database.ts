import { PrismaClient } from '../generated/prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';

// Load environment variables if not already loaded
dotenv.config();

// Create PostgreSQL connection pool
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is not set. Please check your .env file in the backend directory.');
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

// Prisma 7 requires adapter to be passed
const prisma = new PrismaClient({ adapter });

export default prisma;

