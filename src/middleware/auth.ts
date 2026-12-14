import type { Context, Next } from 'hono';
import type { AppVariables, Env } from '../types';
import { extractAuthToken, verifyJwt } from '../utils/auth';

export async function requireAdminAuth(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  next: Next
) {
  const jwtSecret = (c.env.JWT_SECRET || '').trim();
  if (!jwtSecret || jwtSecret === 'REPLACE_WITH_STRONG_JWT_SECRET') {
    return c.json(
      { ok: false, error: 'Sunucu JWT_SECRET yapılandırması eksik.' },
      503
    );
  }

  const token = extractAuthToken(c.req.header('Authorization'), c.req.header('Cookie'));
  if (!token) {
    return c.json({ ok: false, error: 'Oturum gerekli. Lütfen giriş yapın.' }, 401);
  }

  const payload = await verifyJwt(token, jwtSecret);
  if (!payload) {
    return c.json({ ok: false, error: 'Geçersiz veya süresi dolmuş oturum.' }, 401);
  }

  c.set('adminUser', payload);
  await next();
}
