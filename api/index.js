// Vercel entry point: runs the Express app as one serverless function.
import app from "../backend/src/app.js";
import { ensureDatabaseReady } from "../backend/src/config/db.js";

let ready;

export default async function handler(req, res) {
  ready ||= ensureDatabaseReady().catch((error) => {
    ready = undefined; // try again on the next request
    throw error;
  });

  try {
    await ready;
  } catch (error) {
    console.error("Database startup check failed:", error.message);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ message: "The database is not reachable. Try again shortly." }));
    return;
  }

  app(req, res);
}
