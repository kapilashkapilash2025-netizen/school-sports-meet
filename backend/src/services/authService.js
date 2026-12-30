import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../config/db.js";
import { env } from "../config/env.js";
import { AdminModel } from "../models/adminModel.js";

export async function loginAdmin(email, password) {
  const result = await query(AdminModel.findByEmail, [email]);
  const admin = result.rows[0];

  if (!admin) {
    throw Object.assign(new Error("Invalid credentials"), { statusCode: 401 });
  }

  const passwordOk = await bcrypt.compare(password, admin.password_hash);
  if (!passwordOk) {
    throw Object.assign(new Error("Invalid credentials"), { statusCode: 401 });
  }

  const token = jwt.sign({ sub: admin.id, email: admin.email, fullName: admin.full_name }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });

  return {
    token,
    admin: {
      id: admin.id,
      email: admin.email,
      fullName: admin.full_name
    }
  };
}

export async function changeAdminPassword(adminId, currentPassword, newPassword) {
  const next = String(newPassword || "");
  // bcrypt ignores everything past 72 bytes.
  if (next.length < 8 || Buffer.byteLength(next) > 72) {
    throw Object.assign(new Error("New password must be 8 to 72 characters"), { statusCode: 400 });
  }

  const result = await query("SELECT password_hash FROM admins WHERE id = $1", [adminId]);
  const current = result.rows[0]?.password_hash;
  // 400, not 401: the session is fine, only the typed password is wrong.
  if (!current || !(await bcrypt.compare(String(currentPassword || ""), current))) {
    throw Object.assign(new Error("Current password is wrong"), { statusCode: 400 });
  }

  await query("UPDATE admins SET password_hash = $1 WHERE id = $2", [await bcrypt.hash(next, 10), adminId]);
}
