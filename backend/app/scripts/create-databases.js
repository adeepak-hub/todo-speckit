/**
 * Create the dev and test databases named in backend/.env and backend/.env.test (if missing).
 * Usage: npm run db:create --prefix backend   (MySQL must be running, e.g. XAMPP)
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

const backendDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function readEnv(name) {
  for (const file of [name, `${name}.example`]) {
    const full = path.join(backendDir, file);
    if (fs.existsSync(full)) {
      return dotenv.parse(fs.readFileSync(full));
    }
  }
  return null;
}

const configs = [readEnv(".env"), readEnv(".env.test")].filter(Boolean);

for (const env of configs) {
  const connection = await mysql.createConnection({
    host: env.DB_HOST || "localhost",
    user: env.DB_USER || "root",
    password: env.DB_PW || "",
  });
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\``);
  await connection.end();
  console.log(`Database ready: ${env.DB_NAME}`);
}
