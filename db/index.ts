import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

const configuredPath = process.env.DATABASE_URL || "./storage/database/pos.sqlite";
const dbPath = path.resolve(
  process.env.VERCEL === "1" ? "/tmp/pos.sqlite" : configuredPath,
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
export const db = drizzle(sqlite, { schema });

if (process.env.VERCEL === "1") {
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
}