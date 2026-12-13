// backend/scripts/reset-admin-password.js
// Usage (from the backend folder):
//   node scripts/reset-admin-password.js admin@inscovia.com "NewStrongPassword123"
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import prisma from "../src/lib/prisma.js";

dotenv.config();

const [email, newPassword] = process.argv.slice(2);

if (!email || !newPassword) {
  console.error('Usage: node scripts/reset-admin-password.js <email> "<new password>"');
  process.exit(1);
}

if (newPassword.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

try {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.role !== "ADMIN") {
    console.error(`No admin account found for ${email}. Nothing was changed.`);
    process.exit(1);
  }

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { email },
    data: { password: hashed, isActive: true },
  });

  console.log(`Password reset for ${email}. Account is active.`);
} catch (error) {
  console.error("Reset failed:", error.message);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}