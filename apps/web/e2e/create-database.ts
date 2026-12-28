// Creates the database in DATABASE_URL if it's missing. Playwright runs this before the migrations.
import pg from "pg";

const url = new URL(process.env.DATABASE_URL!);
const name = url.pathname.slice(1);
url.pathname = "/postgres"; // Every Postgres server has this one.

const client = new pg.Client({ connectionString: url.href });
await client.connect();
try {
  await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
} catch (error) {
  if ((error as pg.DatabaseError).code !== "42P04") throw error; // 42P04: it already exists.
} finally {
  await client.end();
}
