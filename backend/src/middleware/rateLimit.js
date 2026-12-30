import rateLimit from "express-rate-limit";

// Only failed attempts count, so normal sign-ins never use up the allowance.
export const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many failed attempts. Try again in 15 minutes." }
});
