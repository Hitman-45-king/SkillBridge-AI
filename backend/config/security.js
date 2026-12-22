import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
dotenv.config();

const secretFile = fileURLToPath(new URL('../.local-jwt-secret', import.meta.url));
let secret = process.env.JWT_SECRET;
if (!secret) {
  if (!fs.existsSync(secretFile)) {
    fs.writeFileSync(secretFile, randomBytes(64).toString('hex'), { mode: 0o600 });
  }
  secret = fs.readFileSync(secretFile, 'utf8').trim();
}
if (secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
export const JWT_SECRET = secret;
