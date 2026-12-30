// Creates (or resets the password of) a sports system admin.
// Passwords are typed at a hidden prompt and are never written to a file.
//
//   node scripts/create-admin.js
//
// DB_HOST, DB_PORT, DB_USER and DB_NAME choose the database. DB_SSL=off is for a
// local database only.
import readline from "node:readline";
import bcrypt from "bcryptjs";
import pg from "pg";

const host = process.env.DB_HOST || "aws-1-ap-southeast-1.pooler.supabase.com";
const port = Number(process.env.DB_PORT || 5432);
const user = process.env.DB_USER || "postgres.uiwooeubsxdlnvhcgnpz";
const database = process.env.DB_NAME || "postgres";
const ssl = process.env.DB_SSL === "off" ? false : { rejectUnauthorized: false };

let hidden = false;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl._writeToOutput = (text) => {
  if (!hidden) process.stdout.write(text);
};
const lines = rl[Symbol.asyncIterator]();

async function ask(question, secret = false) {
  process.stdout.write(question);
  hidden = secret;
  const { value = "" } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return value;
}

async function main() {
  console.log(`Database: ${user}@${host}`);
  const databasePassword = await ask("Database password (hidden): ", true);
  const email = (await ask("Admin email: ")).trim().toLowerCase();
  const password = await ask("New admin password, at least 10 characters (hidden): ", true);
  const again = await ask("Type the admin password again (hidden): ", true);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That is not an email address.");
  if (password.length < 10) throw new Error("The admin password needs at least 10 characters.");
  if (Buffer.byteLength(password) > 72) throw new Error("The admin password is too long.");
  if (password !== again) throw new Error("The two admin passwords are different.");

  const client = new pg.Client({ host, port, user, database, password: databasePassword, ssl });
  await client.connect();
  try {
    await client.query(
      `INSERT INTO admins (email, password_hash, full_name)
       VALUES ($1, $2, 'Sports Meet Administrator')
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [email, await bcrypt.hash(password, 10)]
    );
    console.log(`Done. You can sign in as ${email}.`);
  } finally {
    await client.end();
  }
}

main()
  .catch((error) => {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => rl.close());
