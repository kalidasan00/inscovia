// backend/checkPassword.js
// Check a password:  node checkPassword.js check email@example.com MyPassword123
// Reset a password:  node checkPassword.js reset email@example.com NewPassword123
import prisma from "./src/lib/prisma.js";
import bcrypt from "bcryptjs";

const [mode, email, password] = process.argv.slice(2);

const run = async () => {
  try {
    if (!["check", "reset"].includes(mode) || !email || !password) {
      console.log("Usage:");
      console.log("  node checkPassword.js check email password");
      console.log("  node checkPassword.js reset email newPassword");
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: { id: true, email: true, role: true, adminRole: true, isActive: true, password: true },
    });

    if (!user) {
      console.log("❌ No user found with that email");
      return;
    }

    console.log(`User: ${user.email} | role: ${user.role} | adminRole: ${user.adminRole} | active: ${user.isActive}`);

    if (mode === "check") {
      const ok = await bcrypt.compare(password, user.password);
      console.log(ok ? "✅ Password MATCHES" : "❌ Password does NOT match");
    } else {
      if (password.length < 6) {
        console.log("❌ Password must be at least 6 characters");
        return;
      }
      const hashed = await bcrypt.hash(password, 10);
      await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });
      console.log("✅ Password reset. You can log in with the new password.");
    }
  } catch (err) {
    console.error("❌ Failed:", err.message);
  } finally {
    await prisma.$disconnect();
  }
};

run();