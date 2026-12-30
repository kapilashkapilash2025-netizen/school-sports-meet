// Stores the sports system's private settings in the linked Vercel project.
// The database password is typed at a hidden prompt, checked against the
// database, and sent only to Vercel. Nothing is written to a file.
//
//   node scripts/set-vercel-env.js
//
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import pg from "pg";

const host = "aws-1-ap-southeast-1.pooler.supabase.com";
const port = 6543; // transaction pooler, meant for serverless functions
const user = "postgres.uiwooeubsxdlnvhcgnpz";
const projectDir = fileURLToPath(new URL("../..", import.meta.url));

let hidden = false;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl._writeToOutput = (text) => {
  if (!hidden) process.stdout.write(text);
};
const lines = rl[Symbol.asyncIterator]();

function save(name, value) {
  const result = spawnSync("vercel", ["env", "add", name, "production", "--sensitive", "--force"], {
    cwd: projectDir,
    input: value,
    encoding: "utf8"
  });
  if (result.status !== 0) {
    throw new Error(`Vercel did not accept ${name}: ${(result.stderr || result.error?.message || "").trim()}`);
  }
  console.log(`Saved ${name}`);
}

async function main() {
  process.stdout.write("Database password (hidden): ");
  hidden = true;
  const { value: password = "" } = await lines.next();
  hidden = false;
  process.stdout.write("\n");

  const client = new pg.Client({
    host,
    port,
    user,
    password,
    database: "postgres",
    ssl: { rejectUnauthorized: false }
  });
  await client.connect();
  await client.end();
  console.log("The database accepted the password.");

  save("DATABASE_URL", `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/postgres`);
  save("DATABASE_SSL", "true");
  save("JWT_SECRET", randomBytes(48).toString("base64url"));
  console.log("All three settings are saved in Vercel.");
}

main()
  .catch((error) => {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
