import { Hono } from 'hono';
import type {
  AppVariables,
  AwardSponsorshipRow,
  CategoryRow,
  ClientReferenceRow,
  CorporatePageRow,
  Env,
  FaqRow,
  GroupCompanyRow,
  SectorRow,
  SiteSettingRow,
  SyncLogRow,
  TeamMemberRow,
} from '../types';
import { requireAdminAuth } from '../middleware/auth';
import { syncXmlFeed } from '../services/xmlSync';
import { calculateFinalPrice, slugify } from '../utils/slug';

export const adminRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

// Tüm /api/admin/* uç noktaları Web Crypto JWT middleware ile korunur
adminRoutes.use('*', requireAdminAuth);

// -----------------------------------------------------------------------------
// 0. ÖZET İSTATİSTİKLER (GET /api/admin/stats)
// -----------------------------------------------------------------------------
adminRoutes.get('/stats', async (c) => {
  const row = await c.env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM products) AS total_products,
       (SELECT COUNT(*) FROM products WHERE source = 'manual') AS manual_products,
       (SELECT COUNT(*) FROM products WHERE source = 'xml') AS xml_products,
       (SELECT COUNT(*) FROM products WHERE is_active = 1) AS active_products,
       (SELECT COUNT(*) FROM products WHERE is_active = 0) AS passive_products,
       (SELECT COUNT(*) FROM products WHERE stock <= 0) AS out_of_stock_products,
       (SELECT COUNT(*) FROM categories) AS total_categories,
       (SELECT COUNT(*) FROM categories WHERE is_active = 1) AS active_categories,
       (SELECT COUNT(*) FROM sectors) AS total_sectors,
       (SELECT COUNT(*) FROM sectors WHERE is_active = 1) AS active_sectors,
       (SELECT COUNT(*) FROM client_references) AS total_references,
       (SELECT COUNT(*) FROM client_references WHERE is_active = 1) AS active_references`
  ).first<Record<string, number>>();

  const lastSync = await c.env.DB.prepare(
    `SELECT id, status, added_count, updated_count, out_of_stock_count, error_message, created_at
     FROM sync_logs
     ORDER BY id DESC
     LIMIT 1`
  ).first<SyncLogRow>();

  return c.json({
    ok: true,
    stats: row || {},
    last_sync: lastSync || null,
  });
});

// -----------------------------------------------------------------------------
// Yardımcılar
// -----------------------------------------------------------------------------
function parseIdParam(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function toBoolInt(val: unknown, fallback = 1): number {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'number') return val ? 1 : 0;
  const s = String(val).trim().toLowerCase();
  if (s === '0' || s === 'false' || s === 'no') return 0;
  if (s === '1' || s === 'true' || s === 'yes') return 1;
  return fallback;
}

function clampDiscount(val: unknown): number | null {
  if (val === null || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(Math.max(n, 0), 100) * 100) / 100;
}

function parseGalleryInput(gallery: unknown, galleryJson: unknown, fallbackImage: string): string {
  if (Array.isArray(gallery)) {
    const clean = gallery
      .map((u) => String(u ?? '').trim())
      .filter(Boolean);
    return JSON.stringify(Array.from(new Set(clean)));
  }
  if (typeof galleryJson === 'string' && galleryJson.trim()) {
    try {
      const parsed = JSON.parse(galleryJson);
      if (Array.isArray(parsed)) {
        const clean = parsed.map((u) => String(u ?? '').trim()).filter(Boolean);
        return JSON.stringify(Array.from(new Set(clean)));
      }
    } catch {
      // ignore invalid json
    }
  }
  return JSON.stringify(fallbackImage ? [fallbackImage] : []);
}

function parseGalleryOut(galleryJson: string, fallbackImage: string): string[] {
  try {
    const parsed = JSON.parse(galleryJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
    }
  } catch {
    // ignore
  }
  return fallbackImage ? [fallbackImage] : [];
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('UNIQUE constraint failed');
}

// -----------------------------------------------------------------------------
// 1. KATEGORİLER CRUD (/api/admin/categories)
// -----------------------------------------------------------------------------
interface AdminCategoryRow extends CategoryRow {
  product_count: number;
  active_product_count: number;
}

adminRoutes.get('/categories', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.image_url,
       c.discount_rate,
       c.sort_order,
       c.is_active,
       COUNT(p.id) AS product_count,
       SUM(CASE WHEN p.is_active = 1 THEN 1 ELSE 0 END) AS active_product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.id ASC`
  ).all<AdminCategoryRow>();

  const categories = (res.results || []).map((row) => ({
    ...row,
    product_count: Number(row.product_count ?? 0),
    active_product_count: Number(row.active_product_count ?? 0),
  }));

  return c.json({ ok: true, categories });
});

adminRoutes.post('/categories', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const name = String(body.name || '').trim();
  if (!name) {
    return c.json({ ok: false, error: 'Kategori adı (name) zorunludur.' }, 400);
  }

  const slug = slugify(String(body.slug || name));
  if (!slug) {
    return c.json({ ok: false, error: 'Geçerli bir kategori slug üretilemedi.' }, 400);
  }

  const imageUrl = String(body.image_url || '').trim();
  const discountRate = clampDiscount(body.discount_rate) ?? 0;
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.floor(Number(body.sort_order)) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  try {
    const info = await c.env.DB.prepare(
      `INSERT INTO categories (name, slug, image_url, discount_rate, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(name, slug, imageUrl, discountRate, sortOrder, isActive)
      .run();

    const created = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?')
      .bind(info.meta.last_row_id)
      .first<CategoryRow>();

    return c.json({ ok: true, category: created }, 201);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu slug ile zaten bir kategori mevcut.' }, 409);
    }
    throw err;
  }
});

adminRoutes.put('/categories/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz kategori ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?')
    .bind(id)
    .first<CategoryRow>();
  if (!existing) return c.json({ ok: false, error: 'Kategori bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  if (!name) return c.json({ ok: false, error: 'Kategori adı boş olamaz.' }, 400);

  const slug = body.slug !== undefined ? slugify(String(body.slug)) : existing.slug;
  if (!slug) return c.json({ ok: false, error: 'Kategori slug boş olamaz.' }, 400);

  const imageUrl = body.image_url !== undefined ? String(body.image_url).trim() : existing.image_url;
  const discountRate =
    body.discount_rate !== undefined ? (clampDiscount(body.discount_rate) ?? 0) : existing.discount_rate;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Math.floor(Number(body.sort_order))
      : existing.sort_order;
  const isActive = body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  try {
    await c.env.DB.prepare(
      `UPDATE categories
       SET name = ?, slug = ?, image_url = ?, discount_rate = ?, sort_order = ?, is_active = ?
       WHERE id = ?`
    )
      .bind(name, slug, imageUrl, discountRate, sortOrder, isActive, id)
      .run();

    const updated = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?')
      .bind(id)
      .first<CategoryRow>();

    return c.json({ ok: true, category: updated });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu slug başka bir kategoride kullanılıyor.' }, 409);
    }
    throw err;
  }
});

adminRoutes.delete('/categories/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz kategori ID.' }, 400);

  const res = await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) {
    return c.json({ ok: false, error: 'Kategori bulunamadı.' }, 404);
  }
  return c.json({ ok: true, deleted_id: id });
});

// -----------------------------------------------------------------------------
// 2. SEKTÖRLER CRUD (/api/admin/sectors)
// -----------------------------------------------------------------------------
interface AdminSectorRow extends SectorRow {
  product_count: number;
}

adminRoutes.get('/sectors', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT
       s.id,
       s.name,
       s.slug,
       s.description,
       s.is_active,
       COUNT(ps.product_id) AS product_count
     FROM sectors s
     LEFT JOIN product_sectors ps ON ps.sector_id = s.id
     GROUP BY s.id
     ORDER BY s.name ASC`
  ).all<AdminSectorRow>();

  return c.json({
    ok: true,
    sectors: (res.results || []).map((r) => ({ ...r, product_count: Number(r.product_count ?? 0) })),
  });
});

adminRoutes.post('/sectors', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const name = String(body.name || '').trim();
  if (!name) return c.json({ ok: false, error: 'Sektör adı (name) zorunludur.' }, 400);

  const slug = slugify(String(body.slug || name));
  if (!slug) return c.json({ ok: false, error: 'Geçerli bir sektör slug üretilemedi.' }, 400);

  const description = String(body.description || '').trim();
  const isActive = toBoolInt(body.is_active, 1);

  try {
    const info = await c.env.DB.prepare(
      `INSERT INTO sectors (name, slug, description, is_active) VALUES (?, ?, ?, ?)`
    )
      .bind(name, slug, description, isActive)
      .run();

    const created = await c.env.DB.prepare('SELECT * FROM sectors WHERE id = ?')
      .bind(info.meta.last_row_id)
      .first<SectorRow>();

    return c.json({ ok: true, sector: created }, 201);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu slug ile zaten bir sektör mevcut.' }, 409);
    }
    throw err;
  }
});

adminRoutes.put('/sectors/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz sektör ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM sectors WHERE id = ?')
    .bind(id)
    .first<SectorRow>();
  if (!existing) return c.json({ ok: false, error: 'Sektör bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  if (!name) return c.json({ ok: false, error: 'Sektör adı boş olamaz.' }, 400);

  const slug = body.slug !== undefined ? slugify(String(body.slug)) : existing.slug;
  if (!slug) return c.json({ ok: false, error: 'Sektör slug boş olamaz.' }, 400);

  const description =
    body.description !== undefined ? String(body.description).trim() : existing.description;
  const isActive =
    body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  try {
    await c.env.DB.prepare(
      `UPDATE sectors SET name = ?, slug = ?, description = ?, is_active = ? WHERE id = ?`
    )
      .bind(name, slug, description, isActive, id)
      .run();

    const updated = await c.env.DB.prepare('SELECT * FROM sectors WHERE id = ?')
      .bind(id)
      .first<SectorRow>();

    return c.json({ ok: true, sector: updated });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu slug başka bir sektörde kullanılıyor.' }, 409);
    }
    throw err;
  }
});

adminRoutes.delete('/sectors/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz sektör ID.' }, 400);

  const res = await c.env.DB.prepare('DELETE FROM sectors WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) {
    return c.json({ ok: false, error: 'Sektör bulunamadı.' }, 404);
  }
  return c.json({ ok: true, deleted_id: id });
});

// -----------------------------------------------------------------------------
// 3. ÜRÜNLER CRUD + TOPLU İŞLEM (/api/admin/products)
// -----------------------------------------------------------------------------
interface AdminJoinedProductRow {
  id: number;
  sku: string;
  source: 'manual' | 'xml';
  name: string;
  slug: string;
  category_id: number | null;
  description: string;
  specs: string;
  base_price: number;
  discount_rate: number | null;
  stock: number;
  image_url: string;
  gallery_json: string;
  is_active: number;
  updated_at: string;
  category_name: string | null;
  category_slug: string | null;
  category_discount_rate: number | null;
  category_is_active: number | null;
}

interface AdminSectorLinkRow {
  product_id: number;
  id: number;
  name: string;
  slug: string;
}

async function fetchAdminProductById(db: D1Database, id: number) {
  const row = await db
    .prepare(
      `SELECT
         p.*,
         c.name AS category_name,
         c.slug AS category_slug,
         c.discount_rate AS category_discount_rate,
         c.is_active AS category_is_active
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`
    )
    .bind(id)
    .first<AdminJoinedProductRow>();

  if (!row) return null;

  const secRes = await db
    .prepare(
      `SELECT s.id, s.name, s.slug
       FROM product_sectors ps
       INNER JOIN sectors s ON s.id = ps.sector_id
       WHERE ps.product_id = ?
       ORDER BY s.name ASC`
    )
    .bind(id)
    .all<{ id: number; name: string; slug: string }>();

  const { effective_discount_rate, final_price } = calculateFinalPrice(
    row.base_price,
    row.discount_rate,
    row.category_discount_rate
  );

  return {
    id: row.id,
    sku: row.sku,
    source: row.source,
    name: row.name,
    slug: row.slug,
    category_id: row.category_id,
    category_name: row.category_name,
    category_slug: row.category_slug,
    category_is_active: row.category_is_active,
    description: row.description,
    specs: row.specs,
    base_price: row.base_price,
    discount_rate: row.discount_rate,
    category_discount_rate: row.category_discount_rate ?? 0,
    effective_discount_rate,
    final_price,
    stock: row.stock,
    image_url: row.image_url,
    gallery: parseGalleryOut(row.gallery_json, row.image_url),
    is_active: row.is_active,
    sectors: secRes.results || [],
    sector_ids: (secRes.results || []).map((s) => s.id),
    updated_at: row.updated_at,
  };
}

async function syncProductSectors(db: D1Database, productId: number, sectorIds: number[]) {
  const cleanIds = Array.from(
    new Set(
      sectorIds
        .map((n) => Number.parseInt(String(n), 10))
        .filter((n) => Number.isSafeInteger(n) && n > 0)
    )
  );

  const stmts: D1PreparedStatement[] = [
    db.prepare('DELETE FROM product_sectors WHERE product_id = ?').bind(productId),
  ];

  for (const sectorId of cleanIds) {
    stmts.push(
      db
        .prepare('INSERT OR IGNORE INTO product_sectors (product_id, sector_id) VALUES (?, ?)')
        .bind(productId, sectorId)
    );
  }

  await db.batch(stmts);
}

/**
 * GET /api/admin/products
 * Pasif ve stoksuz ürünler dahil tüm ürünleri filtreleyerek listeler.
 */
adminRoutes.get('/products', async (c) => {
  const categoryParam = (c.req.query('category') || '').trim();
  const sectorParam = (c.req.query('sector') || '').trim();
  const sourceParam = (c.req.query('source') || '').trim();
  const isActiveParam = (c.req.query('is_active') || '').trim();
  const inStockParam = (c.req.query('in_stock') || '').trim();
  const searchParam = (c.req.query('q') || '').trim();

  const limitRaw = Number.parseInt(c.req.query('limit') || '100', 10);
  const pageRaw = Number.parseInt(c.req.query('page') || '1', 10);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 500) : 100;
  const page = Number.isFinite(pageRaw) ? Math.max(pageRaw, 1) : 1;
  const offset = (page - 1) * limit;

  const whereClauses: string[] = ['1 = 1'];
  const bindings: (string | number)[] = [];

  if (categoryParam && categoryParam !== 'all') {
    if (/^\d+$/.test(categoryParam)) {
      whereClauses.push('p.category_id = ?');
      bindings.push(Number(categoryParam));
    } else {
      whereClauses.push('c.slug = ?');
      bindings.push(categoryParam);
    }
  }

  if (sectorParam && sectorParam !== 'all') {
    if (/^\d+$/.test(sectorParam)) {
      whereClauses.push(
        `EXISTS (SELECT 1 FROM product_sectors ps WHERE ps.product_id = p.id AND ps.sector_id = ?)`
      );
      bindings.push(Number(sectorParam));
    } else {
      whereClauses.push(
        `EXISTS (
           SELECT 1 FROM product_sectors ps
           INNER JOIN sectors s ON s.id = ps.sector_id
           WHERE ps.product_id = p.id AND s.slug = ?
         )`
      );
      bindings.push(sectorParam);
    }
  }

  if (sourceParam === 'manual' || sourceParam === 'xml') {
    whereClauses.push('p.source = ?');
    bindings.push(sourceParam);
  }

  if (isActiveParam === '0' || isActiveParam === '1') {
    whereClauses.push('p.is_active = ?');
    bindings.push(Number(isActiveParam));
  }

  if (inStockParam === '1' || inStockParam === 'true') {
    whereClauses.push('p.stock > 0');
  } else if (inStockParam === '0' || inStockParam === 'false') {
    whereClauses.push('p.stock <= 0');
  }

  if (searchParam) {
    const like = `%${searchParam}%`;
    whereClauses.push('(p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ? OR p.specs LIKE ?)');
    bindings.push(like, like, like, like);
  }

  const whereSql = whereClauses.join(' AND ');

  const countRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${whereSql}`
  )
    .bind(...bindings)
    .first<{ total: number }>();

  const total = Number(countRow?.total ?? 0);

  const res = await c.env.DB.prepare(
    `SELECT
       p.*,
       c.name AS category_name,
       c.slug AS category_slug,
       c.discount_rate AS category_discount_rate,
       c.is_active AS category_is_active
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ${whereSql}
     ORDER BY p.id DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...bindings, limit, offset)
    .all<AdminJoinedProductRow>();

  const rows = res.results || [];
  const sectorsByProductId = new Map<number, { id: number; name: string; slug: string }[]>();

  if (rows.length > 0) {
    const ids = rows.map((r) => r.id);
    const CHUNK = 80;
    for (let i = 0; i < ids.length; i += CHUNK) {
      const slice = ids.slice(i, i + CHUNK);
      const placeholders = slice.map(() => '?').join(', ');
      const secRes = await c.env.DB.prepare(
        `SELECT ps.product_id, s.id, s.name, s.slug
         FROM product_sectors ps
         INNER JOIN sectors s ON s.id = ps.sector_id
         WHERE ps.product_id IN (${placeholders})
         ORDER BY s.name ASC`
      )
        .bind(...slice)
        .all<AdminSectorLinkRow>();

      for (const link of secRes.results || []) {
        const list = sectorsByProductId.get(link.product_id) || [];
        list.push({ id: link.id, name: link.name, slug: link.slug });
        sectorsByProductId.set(link.product_id, list);
      }
    }
  }

  const products = rows.map((row) => {
    const { effective_discount_rate, final_price } = calculateFinalPrice(
      row.base_price,
      row.discount_rate,
      row.category_discount_rate
    );
    const secs = sectorsByProductId.get(row.id) || [];
    return {
      id: row.id,
      sku: row.sku,
      source: row.source,
      name: row.name,
      slug: row.slug,
      category_id: row.category_id,
      category_name: row.category_name,
      category_slug: row.category_slug,
      category_is_active: row.category_is_active,
      description: row.description,
      specs: row.specs,
      base_price: row.base_price,
      discount_rate: row.discount_rate,
      category_discount_rate: row.category_discount_rate ?? 0,
      effective_discount_rate,
      final_price,
      stock: row.stock,
      image_url: row.image_url,
      gallery: parseGalleryOut(row.gallery_json, row.image_url),
      is_active: row.is_active,
      sectors: secs,
      sector_ids: secs.map((s) => s.id),
      updated_at: row.updated_at,
    };
  });

  return c.json({ ok: true, total, page, limit, products });
});

/**
 * POST /api/admin/products/bulk
 * Seçili ürünlere (product_ids) veya bir kategorideki tüm ürünlere (category_id)
 * toplu iskonto (discount_rate — null gönderilirse kategori iskontosuna döner) ve/veya toplu aktif/pasif uygular.
 */
adminRoutes.post('/products/bulk', async (c) => {
  let body: {
    action?: 'set_discount' | 'set_active';
    product_ids?: number[];
    category_id?: number;
    discount_rate?: number | null;
    is_active?: number | boolean;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const productIds = Array.isArray(body.product_ids)
    ? Array.from(
        new Set(
          body.product_ids
            .map((v) => Number.parseInt(String(v), 10))
            .filter((n) => Number.isSafeInteger(n) && n > 0)
        )
      )
    : [];

  const categoryId =
    body.category_id !== undefined && body.category_id !== null && /^\d+$/.test(String(body.category_id))
      ? Number.parseInt(String(body.category_id), 10)
      : null;

  if (productIds.length === 0 && !categoryId) {
    return c.json(
      { ok: false, error: 'En az bir hedef belirtilmelidir: product_ids veya category_id.' },
      400
    );
  }

  const setClauses: string[] = [];
  const setBindings: (number | null)[] = [];

  const wantsDiscount =
    body.action === 'set_discount' || body.discount_rate !== undefined;
  const wantsActive =
    body.action === 'set_active' || body.is_active !== undefined;

  if (!wantsDiscount && !wantsActive) {
    return c.json(
      { ok: false, error: 'Uygulanacak işlem belirtilmedi (discount_rate veya is_active).' },
      400
    );
  }

  if (wantsDiscount) {
    const rate = body.discount_rate === null ? null : clampDiscount(body.discount_rate);
    if (body.discount_rate !== null && rate === null) {
      return c.json({ ok: false, error: 'Geçersiz discount_rate değeri (0-100 arası veya null).' }, 400);
    }
    setClauses.push('discount_rate = ?');
    setBindings.push(rate);
  }

  if (wantsActive) {
    setClauses.push('is_active = ?');
    setBindings.push(toBoolInt(body.is_active, 1));
  }

  setClauses.push("updated_at = datetime('now')");

  let affectedCount = 0;
  if (productIds.length > 0) {
    const CHUNK = 80;
    for (let i = 0; i < productIds.length; i += CHUNK) {
      const slice = productIds.slice(i, i + CHUNK);
      const whereParts = [`id IN (${slice.map(() => '?').join(', ')})`];
      const whereBindings: number[] = [...slice];
      if (categoryId) {
        whereParts.push('category_id = ?');
        whereBindings.push(categoryId);
      }
      const res = await c.env.DB.prepare(
        `UPDATE products SET ${setClauses.join(', ')} WHERE ${whereParts.join(' AND ')}`
      )
        .bind(...setBindings, ...whereBindings)
        .run();
      affectedCount += Number(res.meta.changes ?? 0);
    }
  } else if (categoryId) {
    const res = await c.env.DB.prepare(
      `UPDATE products SET ${setClauses.join(', ')} WHERE category_id = ?`
    )
      .bind(...setBindings, categoryId)
      .run();
    affectedCount = Number(res.meta.changes ?? 0);
  }

  return c.json({
    ok: true,
    affected_count: affectedCount,
  });
});

/**
 * POST /api/admin/products
 * Yeni ürün oluşturur (varsayılan source = 'manual') ve çoklu sektör bağlar.
 */
adminRoutes.post('/products', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const name = String(body.name || '').trim();
  if (!name) return c.json({ ok: false, error: 'Ürün adı (name) zorunludur.' }, 400);

  const source = body.source === 'xml' ? 'xml' : 'manual';
  const rawSku = String(body.sku || '').trim();
  const sku = rawSku || `NP-MAN-${Date.now().toString(36).toUpperCase()}`;
  const slug =
    slugify(String(body.slug || `${name}-${sku}`)) ||
    slugify(sku) ||
    `urun-${Date.now()}`;

  const categoryId =
    body.category_id !== undefined && body.category_id !== null && body.category_id !== ''
      ? parseIdParam(String(body.category_id))
      : null;

  const description = String(body.description || '').trim();
  const specs = String(body.specs || '').trim();
  const basePrice = Math.max(0, Math.round((Number(body.base_price) || 0) * 100) / 100);
  const discountRate = body.discount_rate === undefined ? null : clampDiscount(body.discount_rate);
  const stock = Math.max(0, Math.floor(Number.isFinite(Number(body.stock)) ? Number(body.stock) : 999));
  const imageUrl = String(body.image_url || '').trim();
  const galleryJson = parseGalleryInput(body.gallery, body.gallery_json, imageUrl);
  const isActive = toBoolInt(body.is_active, 1);

  try {
    const info = await c.env.DB.prepare(
      `INSERT INTO products (
         sku, source, name, slug, category_id, description, specs,
         base_price, discount_rate, stock, image_url, gallery_json, is_active, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
      .bind(
        sku,
        source,
        name,
        slug,
        categoryId,
        description,
        specs,
        basePrice,
        discountRate,
        stock,
        imageUrl,
        galleryJson,
        isActive
      )
      .run();

    const productId = Number(info.meta.last_row_id);
    if (Array.isArray(body.sector_ids)) {
      await syncProductSectors(c.env.DB, productId, body.sector_ids as number[]);
    }

    const created = await fetchAdminProductById(c.env.DB, productId);
    return c.json({ ok: true, product: created }, 201);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu SKU ile zaten bir ürün mevcut.' }, 409);
    }
    throw err;
  }
});

/**
 * PUT /api/admin/products/:id
 * Hem manuel hem XML ürünlerini düzenler ve çoklu sektör bağlantılarını günceller.
 */
adminRoutes.put('/products/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ürün ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?')
    .bind(id)
    .first<{
      id: number;
      sku: string;
      source: 'manual' | 'xml';
      name: string;
      slug: string;
      category_id: number | null;
      description: string;
      specs: string;
      base_price: number;
      discount_rate: number | null;
      stock: number;
      image_url: string;
      gallery_json: string;
      is_active: number;
    }>();

  if (!existing) return c.json({ ok: false, error: 'Ürün bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const sku = body.sku !== undefined ? String(body.sku).trim() : existing.sku;
  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  if (!sku || !name) {
    return c.json({ ok: false, error: 'SKU ve ürün adı boş olamaz.' }, 400);
  }

  const slug = body.slug !== undefined ? slugify(String(body.slug)) || existing.slug : existing.slug;
  const categoryId =
    body.category_id !== undefined
      ? body.category_id === null || body.category_id === ''
        ? null
        : parseIdParam(String(body.category_id))
      : existing.category_id;
  const description =
    body.description !== undefined ? String(body.description).trim() : existing.description;
  const specs = body.specs !== undefined ? String(body.specs).trim() : existing.specs;
  const basePrice =
    body.base_price !== undefined && Number.isFinite(Number(body.base_price))
      ? Math.max(0, Math.round(Number(body.base_price) * 100) / 100)
      : existing.base_price;
  const discountRate =
    body.discount_rate !== undefined
      ? body.discount_rate === null || body.discount_rate === ''
        ? null
        : clampDiscount(body.discount_rate)
      : existing.discount_rate;
  const stock =
    body.stock !== undefined && Number.isFinite(Number(body.stock))
      ? Math.max(0, Math.floor(Number(body.stock)))
      : existing.stock;
  const imageUrl = body.image_url !== undefined ? String(body.image_url).trim() : existing.image_url;
  const galleryJson =
    body.gallery !== undefined || body.gallery_json !== undefined
      ? parseGalleryInput(body.gallery, body.gallery_json, imageUrl)
      : existing.gallery_json;
  const isActive =
    body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  try {
    await c.env.DB.prepare(
      `UPDATE products
       SET sku = ?, name = ?, slug = ?, category_id = ?, description = ?, specs = ?,
           base_price = ?, discount_rate = ?, stock = ?, image_url = ?, gallery_json = ?,
           is_active = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(
        sku,
        name,
        slug,
        categoryId,
        description,
        specs,
        basePrice,
        discountRate,
        stock,
        imageUrl,
        galleryJson,
        isActive,
        id
      )
      .run();

    if (Array.isArray(body.sector_ids)) {
      await syncProductSectors(c.env.DB, id, body.sector_ids as number[]);
    }

    const updated = await fetchAdminProductById(c.env.DB, id);
    return c.json({ ok: true, product: updated });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return c.json({ ok: false, error: 'Bu SKU başka bir üründe kullanılıyor.' }, 409);
    }
    throw err;
  }
});

/**
 * DELETE /api/admin/products/:id
 */
adminRoutes.delete('/products/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ürün ID.' }, 400);

  const res = await c.env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) {
    return c.json({ ok: false, error: 'Ürün bulunamadı.' }, 404);
  }
  return c.json({ ok: true, deleted_id: id });
});

// -----------------------------------------------------------------------------
// 4. KURUMSAL REFERANSLAR CRUD (/api/admin/references)
// -----------------------------------------------------------------------------
adminRoutes.get('/references', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, company_name, description, logo_url, sort_order, is_active
     FROM client_references
     ORDER BY sort_order ASC, id ASC`
  ).all<ClientReferenceRow>();

  return c.json({ ok: true, references: res.results || [] });
});

adminRoutes.post('/references', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const companyName = String(body.company_name || '').trim();
  if (!companyName) {
    return c.json({ ok: false, error: 'Firma adı (company_name) zorunludur.' }, 400);
  }

  const description = String(body.description || '').trim();
  const logoUrl = String(body.logo_url || '').trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Math.floor(Number(body.sort_order)) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  const info = await c.env.DB.prepare(
    `INSERT INTO client_references (company_name, description, logo_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(companyName, description, logoUrl, sortOrder, isActive)
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM client_references WHERE id = ?')
    .bind(info.meta.last_row_id)
    .first<ClientReferenceRow>();

  return c.json({ ok: true, reference: created }, 201);
});

adminRoutes.put('/references/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz referans ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM client_references WHERE id = ?')
    .bind(id)
    .first<ClientReferenceRow>();
  if (!existing) return c.json({ ok: false, error: 'Referans bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const companyName =
    body.company_name !== undefined ? String(body.company_name).trim() : existing.company_name;
  if (!companyName) return c.json({ ok: false, error: 'Firma adı boş olamaz.' }, 400);

  const description =
    body.description !== undefined ? String(body.description).trim() : existing.description;
  const logoUrl = body.logo_url !== undefined ? String(body.logo_url).trim() : existing.logo_url;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Math.floor(Number(body.sort_order))
      : existing.sort_order;
  const isActive =
    body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE client_references
     SET company_name = ?, description = ?, logo_url = ?, sort_order = ?, is_active = ?
     WHERE id = ?`
  )
    .bind(companyName, description, logoUrl, sortOrder, isActive, id)
    .run();

  const updated = await c.env.DB.prepare('SELECT * FROM client_references WHERE id = ?')
    .bind(id)
    .first<ClientReferenceRow>();

  return c.json({ ok: true, reference: updated });
});

adminRoutes.delete('/references/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz referans ID.' }, 400);

  const res = await c.env.DB.prepare('DELETE FROM client_references WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) {
    return c.json({ ok: false, error: 'Referans bulunamadı.' }, 404);
  }
  return c.json({ ok: true, deleted_id: id });
});

// -----------------------------------------------------------------------------
// 5. SİTE AYARLARI (/api/admin/settings)
// -----------------------------------------------------------------------------
adminRoutes.get('/settings', async (c) => {
  const res = await c.env.DB.prepare('SELECT key, value FROM site_settings ORDER BY key ASC').all<SiteSettingRow>();
  const settings: Record<string, string> = {};
  for (const row of res.results || []) {
    settings[row.key] = row.value;
  }
  return c.json({
    ok: true,
    settings,
    has_env_xml_feed_url: Boolean(
      c.env.XML_FEED_URL && !c.env.XML_FEED_URL.includes('example.com/feed.xml')
    ),
  });
});

adminRoutes.put('/settings', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON istek gövdesi.' }, 400);
  }

  const payload =
    body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
      ? (body.settings as Record<string, unknown>)
      : body;

  const entries = Object.entries(payload).filter(([key]) => /^[a-z0-9_]{1,80}$/i.test(key));
  if (entries.length === 0) {
    return c.json({ ok: false, error: 'Güncellenecek geçerli ayar anahtarı bulunamadı.' }, 400);
  }

  const stmts = entries.map(([key, val]) => {
    const strVal = typeof val === 'string' ? val : JSON.stringify(val ?? '');
    return c.env.DB.prepare(
      `INSERT INTO site_settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    ).bind(key, strVal);
  });

  await c.env.DB.batch(stmts);

  const res = await c.env.DB.prepare('SELECT key, value FROM site_settings ORDER BY key ASC').all<SiteSettingRow>();
  const settings: Record<string, string> = {};
  for (const row of res.results || []) {
    settings[row.key] = row.value;
  }

  return c.json({ ok: true, updated_keys: entries.map(([k]) => k), settings });
});

// -----------------------------------------------------------------------------
// 6. R2 GÖRSEL YÜKLEME SERVİSİ (POST /api/admin/upload)
// -----------------------------------------------------------------------------
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_EXTS: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

function matchesImageSignature(ext: string, bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  if (ext === 'jpg' || ext === 'jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (ext === 'png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (ext === 'webp') {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  if (ext === 'svg') {
    const head = new TextDecoder().decode(bytes.slice(0, 512)).trimStart();
    return head.includes('<svg') || head.startsWith('<?xml');
  }
  return false;
}

adminRoutes.post('/upload', async (c) => {
  if (!c.env.BUCKET) {
    return c.json(
      { ok: false, error: "R2 depolama henüz aktif değil, görsel URL'si girebilirsiniz." },
      503
    );
  }

  let formData: FormData;
  try {
    formData = await c.req.formData();
  } catch {
    return c.json({ ok: false, error: 'Geçersiz multipart/form-data isteği.' }, 400);
  }

  const rawFile = formData.get('file') ?? formData.get('image');
  if (!rawFile || typeof rawFile === 'string') {
    return c.json({ ok: false, error: 'Yüklenecek görsel (file) alanı eksik.' }, 400);
  }

  const file = rawFile as File;
  if (file.size <= 0) {
    return c.json({ ok: false, error: 'Boş dosya yüklenemez.' }, 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return c.json({ ok: false, error: 'Dosya boyutu maksimum 5 MB olabilir.' }, 413);
  }

  const originalName = file.name || 'image.png';
  const dotIdx = originalName.lastIndexOf('.');
  const rawExt = dotIdx >= 0 ? originalName.slice(dotIdx + 1).toLowerCase() : '';
  const baseName = dotIdx >= 0 ? originalName.slice(0, dotIdx) : originalName;

  const expectedContentType = ALLOWED_IMAGE_EXTS[rawExt];
  if (!expectedContentType) {
    return c.json(
      { ok: false, error: 'Desteklenmeyen dosya türü. Yalnızca jpg, jpeg, png, webp ve svg kabul edilir.' },
      400
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  if (!matchesImageSignature(rawExt, bytes)) {
    return c.json({ ok: false, error: 'Dosya içeriği bildirilen görsel formatıyla eşleşmiyor.' }, 400);
  }

  const now = new Date();
  const yyyyMm = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const cleanSlug = slugify(baseName).slice(0, 48) || 'gorsel';
  const uuid = crypto.randomUUID();
  const key = `uploads/${yyyyMm}/${uuid}-${cleanSlug}.${rawExt}`;

  const adminUser = c.get('adminUser');
  await c.env.BUCKET.put(key, arrayBuffer, {
    httpMetadata: {
      contentType: expectedContentType,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    customMetadata: {
      originalName,
      uploadedBy: adminUser?.sub || 'admin',
    },
  });

  return c.json(
    {
      ok: true,
      url: `/media/${key}`,
      key,
      size: file.size,
      content_type: expectedContentType,
    },
    201
  );
});

// -----------------------------------------------------------------------------
// 7. XML SENKRONİZASYONU & LOGLAR (/api/admin/sync-xml, /api/admin/sync-logs)
// -----------------------------------------------------------------------------
adminRoutes.post('/sync-xml', async (c) => {
  let overrideUrl: string | undefined;
  try {
    const contentType = c.req.header('Content-Type') || '';
    if (contentType.includes('application/json')) {
      const body = (await c.req.json()) as { xml_url?: string };
      if (typeof body?.xml_url === 'string' && body.xml_url.trim()) {
        overrideUrl = body.xml_url.trim();
      }
    }
  } catch {
    // Boş gövde ile çağrılabilir
  }

  const result = await syncXmlFeed(c.env, overrideUrl);
  const statusCode = result.ok ? 200 : result.status === 'skipped' ? 400 : 500;
  return c.json(result, statusCode);
});

adminRoutes.get('/sync-logs', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, status, added_count, updated_count, out_of_stock_count, error_message, created_at
     FROM sync_logs
     ORDER BY id DESC
     LIMIT 30`
  ).all<SyncLogRow>();

  return c.json({
    ok: true,
    logs: res.results || [],
  });
});

// -----------------------------------------------------------------------------
// 8. KURUMSAL YÖNETİM (/api/admin/corporate/*)
// -----------------------------------------------------------------------------
const BUILTIN_CORP_PAGE_KEYS = new Set([
  'firma-profili',
  'yonetim-ve-ekibimiz',
  'grup-sirketleri',
  'misyon-ve-vizyon',
  'sponsorluklar-ve-oduller',
  'sss',
]);

const RESERVED_CORP_SLUGS = new Set(['admin', 'api', 'media', 'kurumsal', 'index', 'kategori', 'promosyon']);

function safeParseJsonObj(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // geçersiz JSON
  }
  return {};
}

function safeParseCardsArray(raw: unknown): Array<{ badge: string; title: string; desc: string }> {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw || '[]');
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      badge: String((item as Record<string, unknown>).badge ?? '').trim(),
      title: String((item as Record<string, unknown>).title ?? '').trim(),
      desc: String((item as Record<string, unknown>).desc ?? '').trim(),
    }))
    .filter((item) => item.title || item.desc);
}

function formatAdminCorporatePage(row: CorporatePageRow) {
  return {
    ...row,
    url: row.page_type === 'builtin' ? `/${row.page_key}.html` : `/kurumsal/${row.page_key}`,
    cards: safeParseCardsArray(row.cards_json),
    content: safeParseJsonObj(row.content_json),
  };
}

adminRoutes.get('/corporate/pages', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT page_key, button_label, page_type, is_active, sort_order, hero_tag, hero_title, hero_desc,
            section_tag, section_title, section_intro, body_content, cards_json, content_json, updated_at
     FROM corporate_pages
     ORDER BY sort_order ASC, page_key ASC`
  ).all<CorporatePageRow>();

  const pagesList = (res.results || []).map(formatAdminCorporatePage);
  const pages: Record<string, ReturnType<typeof formatAdminCorporatePage>> = {};
  for (const item of pagesList) {
    pages[item.page_key] = item;
  }

  return c.json({ ok: true, pages_list: pagesList, pages });
});

adminRoutes.post('/corporate/pages', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const buttonLabel = String(body.button_label ?? '').trim();
  if (!buttonLabel) {
    return c.json({ ok: false, error: 'Buton adı (button_label) zorunludur.' }, 400);
  }

  const rawSlug = String(body.page_key ?? body.slug ?? '').trim();
  const pageKey = slugify(rawSlug || buttonLabel);
  if (!pageKey || pageKey.length < 2) {
    return c.json({ ok: false, error: 'Geçerli bir sayfa slug anahtarı üretilemedi.' }, 400);
  }
  if (RESERVED_CORP_SLUGS.has(pageKey) || BUILTIN_CORP_PAGE_KEYS.has(pageKey)) {
    return c.json({ ok: false, error: `"${pageKey}" anahtarı sistem tarafından ayrılmıştır; farklı bir slug girin.` }, 409);
  }

  const duplicate = await c.env.DB.prepare('SELECT page_key FROM corporate_pages WHERE page_key = ?')
    .bind(pageKey)
    .first<{ page_key: string }>();
  if (duplicate) {
    return c.json({ ok: false, error: `"${pageKey}" slug değerine sahip bir kurumsal sayfa zaten mevcut.` }, 409);
  }

  const maxOrderRow = await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM corporate_pages').first<{
    max_order: number;
  }>();
  const defaultOrder = Number(maxOrderRow?.max_order ?? 0) + 1;

  const isActive = toBoolInt(body.is_active, 1);
  const sortOrder = Number.isFinite(Number(body.sort_order)) && body.sort_order !== '' ? Number(body.sort_order) : defaultOrder;
  const heroTag = String(body.hero_tag ?? '').trim() || `Kurumsal • ${buttonLabel}`;
  const heroTitle = String(body.hero_title ?? '').trim() || buttonLabel;
  const heroDesc = String(body.hero_desc ?? '').trim();
  const sectionTag = String(body.section_tag ?? '').trim() || buttonLabel;
  const sectionTitle = String(body.section_title ?? '').trim() || heroTitle;
  const sectionIntro = String(body.section_intro ?? '').trim();
  const bodyContent = String(body.body_content ?? '').trim();
  const cardsArr = safeParseCardsArray(body.cards ?? body.cards_json ?? []);
  const cardsJson = JSON.stringify(cardsArr);
  const contentObj =
    body.content && typeof body.content === 'object' && !Array.isArray(body.content)
      ? (body.content as Record<string, unknown>)
      : safeParseJsonObj(typeof body.content_json === 'string' ? body.content_json : '{}');
  const contentJson = JSON.stringify(contentObj);

  await c.env.DB.prepare(
    `INSERT INTO corporate_pages (
       page_key, button_label, page_type, is_active, sort_order,
       hero_tag, hero_title, hero_desc, section_tag, section_title, section_intro,
       body_content, cards_json, content_json, updated_at
     ) VALUES (?, ?, 'custom', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  )
    .bind(
      pageKey,
      buttonLabel,
      isActive,
      sortOrder,
      heroTag,
      heroTitle,
      heroDesc,
      sectionTag,
      sectionTitle,
      sectionIntro,
      bodyContent,
      cardsJson,
      contentJson
    )
    .run();

  const created = await c.env.DB.prepare('SELECT * FROM corporate_pages WHERE page_key = ?')
    .bind(pageKey)
    .first<CorporatePageRow>();

  return c.json({ ok: true, page: created ? formatAdminCorporatePage(created) : null }, 201);
});

adminRoutes.put('/corporate/pages/:pageKey', async (c) => {
  const pageKey = (c.req.param('pageKey') || '').trim().toLowerCase();
  if (!pageKey) {
    return c.json({ ok: false, error: 'Geçersiz kurumsal sayfa anahtarı.' }, 400);
  }

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const existing = await c.env.DB.prepare('SELECT * FROM corporate_pages WHERE page_key = ?')
    .bind(pageKey)
    .first<CorporatePageRow>();

  if (!existing && !BUILTIN_CORP_PAGE_KEYS.has(pageKey)) {
    return c.json({ ok: false, error: 'Kurumsal sayfa bulunamadı.' }, 404);
  }

  const pageType: 'builtin' | 'custom' =
    existing?.page_type || (BUILTIN_CORP_PAGE_KEYS.has(pageKey) ? 'builtin' : 'custom');
  const buttonLabel =
    body.button_label !== undefined
      ? String(body.button_label ?? '').trim() || existing?.button_label || pageKey
      : existing?.button_label || pageKey;
  const isActive =
    body.is_active !== undefined ? toBoolInt(body.is_active, existing?.is_active ?? 1) : existing?.is_active ?? 1;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Number(body.sort_order)
      : existing?.sort_order ?? 0;

  const heroTag = body.hero_tag !== undefined ? String(body.hero_tag ?? '').trim() : existing?.hero_tag || '';
  const heroTitle = body.hero_title !== undefined ? String(body.hero_title ?? '').trim() : existing?.hero_title || '';
  const heroDesc = body.hero_desc !== undefined ? String(body.hero_desc ?? '').trim() : existing?.hero_desc || '';
  const sectionTag = body.section_tag !== undefined ? String(body.section_tag ?? '').trim() : existing?.section_tag || '';
  const sectionTitle =
    body.section_title !== undefined ? String(body.section_title ?? '').trim() : existing?.section_title || '';
  const sectionIntro =
    body.section_intro !== undefined ? String(body.section_intro ?? '').trim() : existing?.section_intro || '';
  const bodyContent =
    body.body_content !== undefined ? String(body.body_content ?? '').trim() : existing?.body_content || '';

  let cardsArr = safeParseCardsArray(existing?.cards_json || '[]');
  if (body.cards !== undefined) {
    cardsArr = safeParseCardsArray(body.cards);
  } else if (body.cards_json !== undefined) {
    cardsArr = safeParseCardsArray(body.cards_json);
  }
  const cardsJson = JSON.stringify(cardsArr);

  let contentObj = safeParseJsonObj(existing?.content_json || '{}');
  if (body.content && typeof body.content === 'object' && !Array.isArray(body.content)) {
    contentObj = body.content as Record<string, unknown>;
  } else if (typeof body.content_json === 'string') {
    contentObj = safeParseJsonObj(body.content_json);
  }
  const contentJson = JSON.stringify(contentObj);

  await c.env.DB.prepare(
    `INSERT INTO corporate_pages (
       page_key, button_label, page_type, is_active, sort_order,
       hero_tag, hero_title, hero_desc, section_tag, section_title, section_intro,
       body_content, cards_json, content_json, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(page_key) DO UPDATE SET
       button_label = excluded.button_label,
       is_active = excluded.is_active,
       sort_order = excluded.sort_order,
       hero_tag = excluded.hero_tag,
       hero_title = excluded.hero_title,
       hero_desc = excluded.hero_desc,
       section_tag = excluded.section_tag,
       section_title = excluded.section_title,
       section_intro = excluded.section_intro,
       body_content = excluded.body_content,
       cards_json = excluded.cards_json,
       content_json = excluded.content_json,
       updated_at = datetime('now')`
  )
    .bind(
      pageKey,
      buttonLabel,
      pageType,
      isActive,
      sortOrder,
      heroTag,
      heroTitle,
      heroDesc,
      sectionTag,
      sectionTitle,
      sectionIntro,
      bodyContent,
      cardsJson,
      contentJson
    )
    .run();

  // Firma Profili güncellendiğinde eski site_settings hakkimizda_* anahtarlarını da eşitle
  if (pageKey === 'firma-profili') {
    const syncPairs: [string, string][] = [
      ['hakkimizda_alt_baslik', sectionTag],
      ['hakkimizda_baslik', sectionTitle],
      ['hakkimizda_icerik', sectionIntro],
      ['hakkimizda_gorsel', typeof contentObj.image_url === 'string' ? contentObj.image_url.trim() : ''],
      [
        'hakkimizda_istatistikler',
        Array.isArray(contentObj.stats) ? JSON.stringify(contentObj.stats) : '[]',
      ],
    ];
    for (const [k, v] of syncPairs) {
      await c.env.DB.prepare(
        `INSERT INTO site_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      )
        .bind(k, v)
        .run();
    }
  }

  const updated = await c.env.DB.prepare('SELECT * FROM corporate_pages WHERE page_key = ?')
    .bind(pageKey)
    .first<CorporatePageRow>();

  return c.json({
    ok: true,
    page: updated ? formatAdminCorporatePage(updated) : null,
  });
});

adminRoutes.delete('/corporate/pages/:pageKey', async (c) => {
  const pageKey = (c.req.param('pageKey') || '').trim().toLowerCase();
  if (!pageKey) return c.json({ ok: false, error: 'Geçersiz sayfa anahtarı.' }, 400);

  const existing = await c.env.DB.prepare('SELECT page_key, page_type FROM corporate_pages WHERE page_key = ?')
    .bind(pageKey)
    .first<{ page_key: string; page_type: string }>();

  if (!existing) {
    return c.json({ ok: false, error: 'Kurumsal sayfa bulunamadı.' }, 404);
  }
  if (existing.page_type === 'builtin' || BUILTIN_CORP_PAGE_KEYS.has(pageKey)) {
    return c.json(
      { ok: false, error: 'Yerleşik kurumsal sayfalar silinemez; görünmesini istemiyorsanız pasife alabilirsiniz.' },
      400
    );
  }

  await c.env.DB.prepare('DELETE FROM corporate_pages WHERE page_key = ?').bind(pageKey).run();
  return c.json({ ok: true, deleted_key: pageKey });
});

// --- 8.1 Yönetim ve Ekibimiz (team_members) ---
adminRoutes.get('/corporate/team', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, name, role, bio, photo_url, card_group, sort_order, is_active
     FROM team_members
     ORDER BY sort_order ASC, id ASC`
  ).all<TeamMemberRow>();
  return c.json({ ok: true, items: res.results || [] });
});

adminRoutes.post('/corporate/team', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }
  const name = String(body.name ?? '').trim();
  if (!name) return c.json({ ok: false, error: 'Ad / başlık alanı zorunludur.' }, 400);

  const role = String(body.role ?? '').trim();
  const bio = String(body.bio ?? '').trim();
  const photoUrl = String(body.photo_url ?? '').trim();
  const cardGroup = body.card_group === 'accent' ? 'accent' : 'primary';
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  const ins = await c.env.DB.prepare(
    `INSERT INTO team_members (name, role, bio, photo_url, card_group, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(name, role, bio, photoUrl, cardGroup, sortOrder, isActive)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM team_members WHERE id = ?')
    .bind(ins.meta.last_row_id)
    .first<TeamMemberRow>();

  return c.json({ ok: true, item }, 201);
});

adminRoutes.put('/corporate/team/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM team_members WHERE id = ?')
    .bind(id)
    .first<TeamMemberRow>();
  if (!existing) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const name = body.name !== undefined ? String(body.name ?? '').trim() : existing.name;
  if (!name) return c.json({ ok: false, error: 'Ad / başlık alanı boş olamaz.' }, 400);

  const role = body.role !== undefined ? String(body.role ?? '').trim() : existing.role;
  const bio = body.bio !== undefined ? String(body.bio ?? '').trim() : existing.bio;
  const photoUrl = body.photo_url !== undefined ? String(body.photo_url ?? '').trim() : existing.photo_url;
  const cardGroup =
    body.card_group !== undefined ? (body.card_group === 'accent' ? 'accent' : 'primary') : existing.card_group;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Number(body.sort_order)
      : existing.sort_order;
  const isActive = body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE team_members
     SET name = ?, role = ?, bio = ?, photo_url = ?, card_group = ?, sort_order = ?, is_active = ?
     WHERE id = ?`
  )
    .bind(name, role, bio, photoUrl, cardGroup, sortOrder, isActive, id)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM team_members WHERE id = ?').bind(id).first<TeamMemberRow>();
  return c.json({ ok: true, item });
});

adminRoutes.delete('/corporate/team/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM team_members WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);
  return c.json({ ok: true, deleted_id: id });
});

// --- 8.2 Grup Şirketleri (group_companies) ---
adminRoutes.get('/corporate/companies', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, name, sector_badge, description, logo_url, website_url, sort_order, is_active
     FROM group_companies
     ORDER BY sort_order ASC, id ASC`
  ).all<GroupCompanyRow>();
  return c.json({ ok: true, items: res.results || [] });
});

adminRoutes.post('/corporate/companies', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }
  const name = String(body.name ?? '').trim();
  if (!name) return c.json({ ok: false, error: 'Şirket adı zorunludur.' }, 400);

  const sectorBadge = String(body.sector_badge ?? '').trim();
  const description = String(body.description ?? '').trim();
  const logoUrl = String(body.logo_url ?? '').trim();
  const websiteUrl = String(body.website_url ?? '').trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  const ins = await c.env.DB.prepare(
    `INSERT INTO group_companies (name, sector_badge, description, logo_url, website_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(name, sectorBadge, description, logoUrl, websiteUrl, sortOrder, isActive)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM group_companies WHERE id = ?')
    .bind(ins.meta.last_row_id)
    .first<GroupCompanyRow>();

  return c.json({ ok: true, item }, 201);
});

adminRoutes.put('/corporate/companies/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM group_companies WHERE id = ?')
    .bind(id)
    .first<GroupCompanyRow>();
  if (!existing) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const name = body.name !== undefined ? String(body.name ?? '').trim() : existing.name;
  if (!name) return c.json({ ok: false, error: 'Şirket adı boş olamaz.' }, 400);

  const sectorBadge =
    body.sector_badge !== undefined ? String(body.sector_badge ?? '').trim() : existing.sector_badge;
  const description = body.description !== undefined ? String(body.description ?? '').trim() : existing.description;
  const logoUrl = body.logo_url !== undefined ? String(body.logo_url ?? '').trim() : existing.logo_url;
  const websiteUrl = body.website_url !== undefined ? String(body.website_url ?? '').trim() : existing.website_url;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Number(body.sort_order)
      : existing.sort_order;
  const isActive = body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE group_companies
     SET name = ?, sector_badge = ?, description = ?, logo_url = ?, website_url = ?, sort_order = ?, is_active = ?
     WHERE id = ?`
  )
    .bind(name, sectorBadge, description, logoUrl, websiteUrl, sortOrder, isActive, id)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM group_companies WHERE id = ?')
    .bind(id)
    .first<GroupCompanyRow>();
  return c.json({ ok: true, item });
});

adminRoutes.delete('/corporate/companies/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM group_companies WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);
  return c.json({ ok: true, deleted_id: id });
});

// --- 8.3 Sponsorluklar ve Ödüller (awards_sponsorships) ---
adminRoutes.get('/corporate/awards', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, title, badge, category, year, description, image_url, sort_order, is_active
     FROM awards_sponsorships
     ORDER BY sort_order ASC, id ASC`
  ).all<AwardSponsorshipRow>();
  return c.json({ ok: true, items: res.results || [] });
});

adminRoutes.post('/corporate/awards', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }
  const title = String(body.title ?? '').trim();
  if (!title) return c.json({ ok: false, error: 'Başlık alanı zorunludur.' }, 400);

  const badge = String(body.badge ?? '').trim();
  const category = body.category === 'sponsorship' ? 'sponsorship' : 'award';
  const year = String(body.year ?? '').trim();
  const description = String(body.description ?? '').trim();
  const imageUrl = String(body.image_url ?? '').trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  const ins = await c.env.DB.prepare(
    `INSERT INTO awards_sponsorships (title, badge, category, year, description, image_url, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(title, badge, category, year, description, imageUrl, sortOrder, isActive)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM awards_sponsorships WHERE id = ?')
    .bind(ins.meta.last_row_id)
    .first<AwardSponsorshipRow>();

  return c.json({ ok: true, item }, 201);
});

adminRoutes.put('/corporate/awards/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM awards_sponsorships WHERE id = ?')
    .bind(id)
    .first<AwardSponsorshipRow>();
  if (!existing) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const title = body.title !== undefined ? String(body.title ?? '').trim() : existing.title;
  if (!title) return c.json({ ok: false, error: 'Başlık alanı boş olamaz.' }, 400);

  const badge = body.badge !== undefined ? String(body.badge ?? '').trim() : existing.badge;
  const category =
    body.category !== undefined ? (body.category === 'sponsorship' ? 'sponsorship' : 'award') : existing.category;
  const year = body.year !== undefined ? String(body.year ?? '').trim() : existing.year;
  const description = body.description !== undefined ? String(body.description ?? '').trim() : existing.description;
  const imageUrl = body.image_url !== undefined ? String(body.image_url ?? '').trim() : existing.image_url;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Number(body.sort_order)
      : existing.sort_order;
  const isActive = body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE awards_sponsorships
     SET title = ?, badge = ?, category = ?, year = ?, description = ?, image_url = ?, sort_order = ?, is_active = ?
     WHERE id = ?`
  )
    .bind(title, badge, category, year, description, imageUrl, sortOrder, isActive, id)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM awards_sponsorships WHERE id = ?')
    .bind(id)
    .first<AwardSponsorshipRow>();
  return c.json({ ok: true, item });
});

adminRoutes.delete('/corporate/awards/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM awards_sponsorships WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);
  return c.json({ ok: true, deleted_id: id });
});

// --- 8.4 Sıkça Sorulan Sorular (faqs) ---
adminRoutes.get('/corporate/faqs', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, question, answer, sort_order, is_active
     FROM faqs
     ORDER BY sort_order ASC, id ASC`
  ).all<FaqRow>();
  return c.json({ ok: true, items: res.results || [] });
});

adminRoutes.post('/corporate/faqs', async (c) => {
  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }
  const question = String(body.question ?? '').trim();
  if (!question) return c.json({ ok: false, error: 'Soru alanı zorunludur.' }, 400);

  const answer = String(body.answer ?? '').trim();
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  const isActive = toBoolInt(body.is_active, 1);

  const ins = await c.env.DB.prepare(
    `INSERT INTO faqs (question, answer, sort_order, is_active)
     VALUES (?, ?, ?, ?)`
  )
    .bind(question, answer, sortOrder, isActive)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM faqs WHERE id = ?').bind(ins.meta.last_row_id).first<FaqRow>();
  return c.json({ ok: true, item }, 201);
});

adminRoutes.put('/corporate/faqs/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);

  const existing = await c.env.DB.prepare('SELECT * FROM faqs WHERE id = ?').bind(id).first<FaqRow>();
  if (!existing) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);

  let body: Record<string, unknown>;
  try {
    body = (await c.req.json()) as Record<string, unknown>;
  } catch {
    return c.json({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
  }

  const question = body.question !== undefined ? String(body.question ?? '').trim() : existing.question;
  if (!question) return c.json({ ok: false, error: 'Soru alanı boş olamaz.' }, 400);

  const answer = body.answer !== undefined ? String(body.answer ?? '').trim() : existing.answer;
  const sortOrder =
    body.sort_order !== undefined && Number.isFinite(Number(body.sort_order))
      ? Number(body.sort_order)
      : existing.sort_order;
  const isActive = body.is_active !== undefined ? toBoolInt(body.is_active, existing.is_active) : existing.is_active;

  await c.env.DB.prepare(
    `UPDATE faqs
     SET question = ?, answer = ?, sort_order = ?, is_active = ?
     WHERE id = ?`
  )
    .bind(question, answer, sortOrder, isActive, id)
    .run();

  const item = await c.env.DB.prepare('SELECT * FROM faqs WHERE id = ?').bind(id).first<FaqRow>();
  return c.json({ ok: true, item });
});

adminRoutes.delete('/corporate/faqs/:id', async (c) => {
  const id = parseIdParam(c.req.param('id'));
  if (!id) return c.json({ ok: false, error: 'Geçersiz ID.' }, 400);
  const res = await c.env.DB.prepare('DELETE FROM faqs WHERE id = ?').bind(id).run();
  if ((res.meta.changes ?? 0) === 0) return c.json({ ok: false, error: 'Kayıt bulunamadı.' }, 404);
  return c.json({ ok: true, deleted_id: id });
});
