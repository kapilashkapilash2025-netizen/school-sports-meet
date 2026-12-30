import dotenv from "dotenv";

dotenv.config();

function parseOrigins(rawOrigins) {
  return String(rawOrigins || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const PLACEHOLDER_SECRETS = ["dev_secret", "change_this_secret", "long_random_secret_value"];

function requireJwtSecret() {
  const secret = String(process.env.JWT_SECRET || "").trim();
  if (!secret) {
    throw new Error("JWT_SECRET is not set. Add a long random value to backend/.env");
  }
  if (process.env.NODE_ENV === "production" && PLACEHOLDER_SECRETS.includes(secret)) {
    throw new Error("JWT_SECRET is still a placeholder. Set a long random value.");
  }
  return secret;
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: String(process.env.DATABASE_SSL || "false").toLowerCase() === "true",
  jwtSecret: requireJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN)
};
