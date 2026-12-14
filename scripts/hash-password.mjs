#!/usr/bin/env node
/**
 * Cloudflare Workers Web Crypto API uyumlu PBKDF2-SHA256 parola hash üretici.
 *
 * Kullanım:
 *   npm run auth:hash-password -- "GucluParolaniz123!"
 *   node scripts/hash-password.mjs "GucluParolaniz123!"
 *
 * Çıktıyı `.dev.vars` içine (yerel) veya `wrangler secret put ADMIN_PASSWORD_HASH`
 * komutuyla canlı Cloudflare Workers ortamına kaydedebilirsiniz.
 */

import { webcrypto } from 'node:crypto';

const ITERATIONS = 100_000;

function toHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function main() {
  const password = process.argv[2];
  if (!password) {
    console.error('Kullanım: npm run auth:hash-password -- "Parolaniz"');
    process.exit(1);
  }

  const salt = new Uint8Array(16);
  webcrypto.getRandomValues(salt);

  const keyMaterial = await webcrypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await webcrypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: ITERATIONS,
    },
    keyMaterial,
    256
  );

  const hashHex = toHex(new Uint8Array(derivedBits));
  const formatted = `pbkdf2$${ITERATIONS}$${toHex(salt)}$${hashHex}`;
  console.log(formatted);
}

main().catch((err) => {
  console.error('Hash üretme hatası:', err);
  process.exit(1);
});
