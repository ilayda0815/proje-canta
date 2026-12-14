import type { AdminJwtPayload } from '../types';

export const ADMIN_COOKIE_NAME = 'novapak_admin_token';
export const DEFAULT_JWT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 gün

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (!/^[0-9a-f]+$/.test(clean) || clean.length % 2 !== 0) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Web Crypto API parola doğrulama:
 * - Önerilen format: `pbkdf2$<iterations>$<saltHex>$<hashHex>` (`npm run auth:hash-password -- "Sifreniz"`)
 * - Alternatif format: `sha256$<64-char-hex>` veya ham 64 karakterlik SHA-256 hex
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const cleanHash = String(storedHash || '').trim();
  if (!password || !cleanHash || cleanHash === 'REPLACE_WITH_PASSWORD_HASH') {
    return false;
  }

  // 1. PBKDF2-HMAC-SHA256 formatı: pbkdf2$100000$<saltHex>$<hashHex>
  if (cleanHash.startsWith('pbkdf2$')) {
    const parts = cleanHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number.parseInt(parts[1], 10);
    const salt = hexToBytes(parts[2]);
    const expected = hexToBytes(parts[3]);
    if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 1_000_000 || !salt || !expected) {
      return false;
    }

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      textEncoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt,
        iterations,
      },
      keyMaterial,
      expected.length * 8
    );

    return constantTimeEqual(new Uint8Array(derivedBits), expected);
  }

  // 2. SHA-256 hex formatı: sha256$<hex> veya 64 karakter hex
  const rawHex = cleanHash.startsWith('sha256$') ? cleanHash.slice(7) : cleanHash;
  if (/^[0-9a-fA-F]{64}$/.test(rawHex)) {
    const expected = hexToBytes(rawHex);
    if (!expected) return false;
    const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(password));
    return constantTimeEqual(new Uint8Array(digest), expected);
  }

  return false;
}

async function importHmacKey(secret: string, usage: ('sign' | 'verify')[]): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    usage
  );
}

export async function signJwt(
  subject: string,
  secret: string,
  ttlSeconds = DEFAULT_JWT_TTL_SECONDS
): Promise<{ token: string; payload: AdminJwtPayload }> {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminJwtPayload = {
    sub: subject,
    role: 'admin',
    iat: now,
    exp: now + ttlSeconds,
  };

  const headerPart = bytesToBase64Url(
    textEncoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  );
  const payloadPart = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerPart}.${payloadPart}`;

  const key = await importHmacKey(secret, ['sign']);
  const sigBuffer = await crypto.subtle.sign('HMAC', key, textEncoder.encode(signingInput));
  const sigPart = bytesToBase64Url(new Uint8Array(sigBuffer));

  return {
    token: `${signingInput}.${sigPart}`,
    payload,
  };
}

export async function verifyJwt(token: string, secret: string): Promise<AdminJwtPayload | null> {
  if (!token || !secret || secret === 'REPLACE_WITH_STRONG_JWT_SECRET') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, sigPart] = parts;
  const headerBytes = base64UrlToBytes(headerPart);
  const payloadBytes = base64UrlToBytes(payloadPart);
  const sigBytes = base64UrlToBytes(sigPart);

  if (!headerBytes || !payloadBytes || !sigBytes) return null;

  try {
    const header = JSON.parse(textDecoder.decode(headerBytes)) as { alg?: string; typ?: string };
    if (header.alg !== 'HS256') return null;

    const key = await importHmacKey(secret, ['verify']);
    const signingInput = `${headerPart}.${payloadPart}`;
    const validSig = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      textEncoder.encode(signingInput)
    );
    if (!validSig) return null;

    const payload = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<AdminJwtPayload>;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof payload.sub !== 'string' ||
      payload.role !== 'admin' ||
      typeof payload.exp !== 'number' ||
      payload.exp <= now
    ) {
      return null;
    }

    return payload as AdminJwtPayload;
  } catch {
    return null;
  }
}

export function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx < 0) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractAuthToken(authHeader: string | undefined, cookieHeader: string | undefined): string | null {
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return parseCookie(cookieHeader, ADMIN_COOKIE_NAME);
}

export function buildAdminCookieHeader(token: string, maxAgeSeconds: number, isHttps: boolean): string {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
