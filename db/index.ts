import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath =
  process.env.DATABASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "/tmp/pos.sqlite"
    : "./storage/database/pos.sqlite");

// Ensure the parent directory exists before opening SQLite
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
export const db = drizzle(sqlite, { schema });