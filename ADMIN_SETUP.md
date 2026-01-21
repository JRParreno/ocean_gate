# Admin Account Setup

To access the admin dashboard, you need to create an admin account first. There are several ways to do this:

## Method 1: Using the Create Admin Script (Recommended)

Run the script from the backend directory:

```bash
cd backend
npm run create:admin <email> <password> [name] [isSuperAdmin]
```

**Example:**
```bash
npm run create:admin admin@oceangate.com Admin123! "Admin User" true
```

**Parameters:**
- `email` (required) - Admin email address
- `password` (required) - Admin password (must meet password requirements)
- `name` (optional) - Admin name (default: "Admin")
- `isSuperAdmin` (optional) - Set to "true" or "1" for super admin (default: false)

## Method 2: Using Prisma Studio

1. Open Prisma Studio:
```bash
cd backend
npm run prisma:studio
```

2. Navigate to the `admins` table
3. Click "Add record"
4. Fill in the fields:
   - `email`: Your admin email
   - `passwordHash`: You'll need to hash the password first (see below)
   - `name`: Admin name (optional)
   - `role`: Set to `ADMIN`
   - `isSuperAdmin`: true/false

**To hash a password:**
You can use Node.js to hash the password:
```bash
node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('YourPassword123!', 10).then(hash => console.log(hash))"
```

## Method 3: Direct Database Query

If you have direct database access:

```sql
-- First, hash your password using bcrypt (you can use the script above)
-- Then insert into the admins table:

INSERT INTO admins (id, email, password_hash, name, role, is_super_admin, created_at, updated_at)
VALUES (
  gen_random_uuid()::text,
  'admin@oceangate.com',
  '$2a$10$YOUR_HASHED_PASSWORD_HERE',  -- Replace with actual bcrypt hash
  'Admin User',
  'ADMIN',
  true,
  NOW(),
  NOW()
);
```

## Login as Admin

Once you've created an admin account:

1. Go to the login page: `http://localhost:5173/login`
2. Enter your admin email and password
3. You'll be logged in and redirected to the dashboard
4. The dashboard will show your admin role

**Note:** Admin accounts do NOT require email verification (unlike seafarers and agencies), so you can login immediately after creation.

## Password Requirements

Admin passwords must meet the same requirements as other users:
- At least 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (@$!%*?&)

## Quick Start Example

```bash
# From the backend directory
npm run create:admin admin@oceangate.com Admin123! "Super Admin" true

# Then login at http://localhost:5173/login
# Email: admin@oceangate.com
# Password: Admin123!
```

