// Creates the shop owner's admin account, or sets a new password for it.
//
//   npm run admin:create -- owner@example.com "Owner Name"
//
// You'll be asked to type the password (it isn't shown or saved anywhere
// except as a bcrypt hash in the database).

import "dotenv/config";
import { createInterface } from "node:readline";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../app/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }) });

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
      // Show the question, hide what's typed.
      if (s.startsWith(question)) write.call(rl, s);
      else if (s === "\r\n" || s === "\n") write.call(rl, s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('Usage: npm run admin:create -- owner@example.com "Owner Name"');
    process.exitCode = 1;
    return;
  }

  const password = await askHidden("New admin password (at least 10 characters): ");
  if (password.length < 10) {
    console.error("Password too short. Nothing was changed.");
    process.exitCode = 1;
    return;
  }
  const confirm = await askHidden("Type it again: ");
  if (confirm !== password) {
    console.error("The passwords don't match. Nothing was changed.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const name = nameParts.join(" ").trim();
  const existing = await db.adminUser.findUnique({ where: { email } });
  await db.adminUser.upsert({
    where: { email },
    create: { email, name, passwordHash },
    update: { passwordHash, failedAttempts: 0, lockedUntil: null, passwordChangedAt: new Date(), ...(name ? { name } : {}) },
  });
  console.log(existing ? `Password updated for ${email}.` : `Admin account created for ${email}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
