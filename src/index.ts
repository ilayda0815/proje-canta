import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AppVariables, Env } from './types';
import { publicRoutes } from './routes/public';
import { authRoutes } from './routes/auth';
import { adminRoutes } from './routes/admin';
import { syncXmlFeed } from './services/xmlSync';

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// API için CORS yapılandırması (HttpOnly cookie ve Bearer token destekli)
app.use(
  '/api/*',
  cors({
    origin: (origin) => origin || '*',
    credentials: true,
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

// Sağlık kontrolü
app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    service: 'proje-canta-worker',
    timestamp: new Date().toISOString(),
  });
});

// Auth API (/api/auth/login, /api/auth/logout, /api/auth/me)
app.route('/api/auth', authRoutes);

// Public API (/api/categories, /api/sectors, /api/products, /api/references, /api/settings)
app.route('/api', publicRoutes);

// Admin API (JWT korumalı CRUD, toplu işlem, R2 upload ve XML senkronizasyonu)
app.route('/api/admin', adminRoutes);

// R2 Görsel Deposu sunum yolu (/media/*)
app.get('/media/*', async (c) => {
  if (!c.env.BUCKET) {
    return c.json(
      { ok: false, error: "R2 depolama henüz aktif değil, görsel URL'si girebilirsiniz." },
      503
    );
  }

  const key = c.req.path.replace(/^\/media\//, '');
  if (!key || key.includes('..')) {
    return c.json({ ok: false, error: 'Geçersiz medya yolu.' }, 400);
  }

  const object = await c.env.BUCKET.get(key);
  if (!object) {
    return c.json({ ok: false, error: 'Dosya bulunamadı.' }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('cache-control', 'public, max-age=31536000, immutable');

  return new Response(object.body, { headers });
});

// Bilinmeyen /api/* istekleri için 404 JSON
app.all('/api/*', (c) => {
  return c.json({ ok: false, error: 'API endpoint bulunamadı.' }, 404);
});

// Diğer tüm yolları Cloudflare Static Assets'e devret
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

// Genel hata yakalayıcı
app.onError((err, c) => {
  console.error('[worker] Yakalanmayan hata:', err);
  return c.json(
    {
      ok: false,
      error: 'Sunucu hatası oluştu.',
    },
    500
  );
});

const worker: ExportedHandler<Env> = {
  fetch: app.fetch,
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      syncXmlFeed(env).then((res) => {
        console.log('[cron:xmlSync] Tamamlandı:', JSON.stringify(res));
      })
    );
  },
};

export default worker;
