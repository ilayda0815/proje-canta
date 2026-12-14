import { Hono } from 'hono';
import type { AppVariables, Env } from '../types';
import {
  buildAdminCookieHeader,
  DEFAULT_JWT_TTL_SECONDS,
  extractAuthToken,
  signJwt,
  verifyJwt,
  verifyPassword,
} from '../utils/auth';

export const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

/**
 * POST /api/auth/login
 * Body: { username: string, password: string }
 * Başarılı olursa HttpOnly; SameSite=Lax; Path=/ cookie set eder ve token döndürür.
 */
authRoutes.post('/login', async (c) => {
  const expectedUsername = (c.env.ADMIN_USERNAME || '').trim();
  const expectedPasswordHash = (c.env.ADMIN_PASSWORD_HASH || '').trim();
  const jwtSecret = (c.env.JWT_SECRET || '').trim();

  if (
    !expectedUsername ||
    !expectedPasswordHash ||
    expectedPasswordHash === 'REPLACE_WITH_PASSWORD_HASH' ||
    !jwtSecret ||
    jwtSecret === 'REPLACE_WITH_STRONG_JWT_SECRET'
  ) {
    return c.json(
      {
        ok: false,
        error:
          'Admin kimlik ayarları yapılandırılmamış. ADMIN_USERNAME, ADMIN_PASSWORD_HASH ve JWT_SECRET değerlerini tanımlayın.',
      },
      503
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = (await c.req.json()) as { username?: string; password?: string };
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (!username || !password) {
    return c.json({ ok: false, error: 'Kullanıcı adı ve parola zorunludur.' }, 400);
  }

  const usernameMatches = username === expectedUsername;
  const passwordMatches = await verifyPassword(password, expectedPasswordHash);

  if (!usernameMatches || !passwordMatches) {
    return c.json({ ok: false, error: 'Kullanıcı adı veya parola hatalı.' }, 401);
  }

  const { token, payload } = await signJwt(username, jwtSecret, DEFAULT_JWT_TTL_SECONDS);
  const isHttps = c.req.url.startsWith('https://');
  c.header('Set-Cookie', buildAdminCookieHeader(token, DEFAULT_JWT_TTL_SECONDS, isHttps));

  return c.json({
    ok: true,
    token,
    user: {
      username: payload.sub,
      role: payload.role,
      exp: payload.exp,
    },
  });
});

/**
 * POST /api/auth/logout
 * Admin oturum cookie'sini temizler.
 */
authRoutes.post('/logout', (c) => {
  const isHttps = c.req.url.startsWith('https://');
  c.header('Set-Cookie', buildAdminCookieHeader('', 0, isHttps));
  return c.json({ ok: true, message: 'Oturum kapatıldı.' });
});

/**
 * GET /api/auth/me
 * Aktif JWT oturumunu (Cookie veya Bearer) doğrular ve kullanıcı bilgisini döndürür.
 */
authRoutes.get('/me', async (c) => {
  const jwtSecret = (c.env.JWT_SECRET || '').trim();
  const token = extractAuthToken(c.req.header('Authorization'), c.req.header('Cookie'));

  if (!token || !jwtSecret) {
    return c.json({ ok: false, authenticated: false, error: 'Oturum bulunamadı.' }, 401);
  }

  const payload = await verifyJwt(token, jwtSecret);
  if (!payload) {
    return c.json({ ok: false, authenticated: false, error: 'Geçersiz veya süresi dolmuş oturum.' }, 401);
  }

  return c.json({
    ok: true,
    authenticated: true,
    user: {
      username: payload.sub,
      role: payload.role,
      iat: payload.iat,
      exp: payload.exp,
    },
  });
});
