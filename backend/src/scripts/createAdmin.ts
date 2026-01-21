import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { UserRole } from '../generated/prisma/enums';

async function createAdmin() {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.log('Usage: ts-node src/scripts/createAdmin.ts <email> <password> [name] [isSuperAdmin]');
    console.log('Example: ts-node src/scripts/createAdmin.ts admin@oceangate.com Admin123! "Admin User" true');
    process.exit(1);
  }

  const email = args[0];
  const password = args[1];
  const name = args[2] || 'Admin';
  const isSuperAdmin = args[3] === 'true' || args[3] === '1';

  try {
    // Check if admin already exists
    const existingAdmin = await prisma.admin.findUnique({ where: { email } });
    if (existingAdmin) {
      console.log(`❌ Admin with email ${email} already exists!`);
      process.exit(1);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create admin
    const admin = await prisma.admin.create({
      data: {
        email,
        passwordHash,
        name,
        role: UserRole.ADMIN,
        isSuperAdmin,
      },
    });

    console.log('✅ Admin created successfully!');
    console.log('📧 Email:', admin.email);
    console.log('👤 Name:', admin.name);
    console.log('🔑 Role:', admin.role);
    console.log('⭐ Super Admin:', admin.isSuperAdmin);
    console.log('\n💡 You can now login with this email and password at /login');
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();

