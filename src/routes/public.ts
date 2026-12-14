import { Hono } from 'hono';
import type {
  AwardSponsorshipRow,
  ClientReferenceRow,
  CorporatePageRow,
  Env,
  FaqRow,
  GroupCompanyRow,
  SectorRow,
  SiteSettingRow,
  TeamMemberRow,
} from '../types';
import { calculateFinalPrice } from '../utils/slug';

export const publicRoutes = new Hono<{ Bindings: Env }>();

interface PublicCategoryRow {
  id: number;
  name: string;
  slug: string;
  image_url: string;
  discount_rate: number;
  sort_order: number;
  product_count: number;
  manual_count: number;
  xml_count: number;
}

interface JoinedProductRow {
  id: number;
  sku: string;
  source: 'manual' | 'xml';
  name: string;
  slug: string;
  category_id: number;
  description: string;
  specs: string;
  base_price: number;
  discount_rate: number | null;
  stock: number;
  image_url: string;
  gallery_json: string;
  updated_at: string;
  category_name: string;
  category_slug: string;
  category_discount_rate: number;
}

interface ProductSectorLinkRow {
  product_id: number;
  id: number;
  name: string;
  slug: string;
}

const PRIVATE_SETTING_PREFIXES = ['secret_', 'admin_', 'private_'];
const PRIVATE_SETTING_KEYS = new Set(['xml_feed_url', 'jwt_secret', 'admin_password_hash']);

function parseGallery(galleryJson: string, fallbackImage: string): string[] {
  try {
    const parsed = JSON.parse(galleryJson);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
    }
  } catch {
    // Bozuk JSON durumunda ana görsele dön
  }
  return fallbackImage ? [fallbackImage] : [];
}

/**
 * GET /api/categories
 * Yalnızca is_active = 1 olan VE içinde en az 1 adet aktif (is_active = 1) ürünü bulunan kategorileri döndürür.
 */
publicRoutes.get('/categories', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.image_url,
       c.discount_rate,
       c.sort_order,
       COUNT(p.id) AS product_count,
       SUM(CASE WHEN p.source = 'manual' THEN 1 ELSE 0 END) AS manual_count,
       SUM(CASE WHEN p.source = 'xml' THEN 1 ELSE 0 END) AS xml_count
     FROM categories c
     INNER JOIN products p
       ON p.category_id = c.id
      AND p.is_active = 1
     WHERE c.is_active = 1
     GROUP BY c.id
     HAVING COUNT(p.id) > 0
     ORDER BY c.sort_order ASC, c.name ASC`
  ).all<PublicCategoryRow>();

  const categories = (res.results || []).map((row) => ({
    ...row,
    product_count: Number(row.product_count ?? 0),
    manual_count: Number(row.manual_count ?? 0),
    xml_count: Number(row.xml_count ?? 0),
  }));

  return c.json({
    ok: true,
    categories,
  });
});

/**
 * GET /api/sectors
 * Yalnızca aktif (is_active = 1) sektörleri döndürür.
 */
publicRoutes.get('/sectors', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, name, slug, description
     FROM sectors
     WHERE is_active = 1
     ORDER BY name ASC`
  ).all<Omit<SectorRow, 'is_active'>>();

  return c.json({
    ok: true,
    sectors: res.results || [],
  });
});

/**
 * GET /api/products
 * Filtreler: ?category=<slug|id>&sector=<slug|id>&source=<manual|xml>&q=<arama>&in_stock=1&page=1&limit=100
 * Sadece aktif ürünleri (p.is_active = 1) ve aktif kategorilerdeki (c.is_active = 1) ürünleri döndürür.
 * Her ürün için ürün iskontosu (varsa) yoksa kategori iskontosu uygulanarak final_price hesaplanır.
 */
publicRoutes.get('/products', async (c) => {
  const categoryParam = (c.req.query('category') || '').trim();
  const sectorParam = (c.req.query('sector') || '').trim();
  const sourceParam = (c.req.query('source') || '').trim();
  const searchParam = (c.req.query('q') || '').trim();
  const inStockParam = (c.req.query('in_stock') || '').trim();

  const limitRaw = Number.parseInt(c.req.query('limit') || '200', 10);
  const pageRaw = Number.parseInt(c.req.query('page') || '1', 10);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 1000) : 200;
  const page = Number.isFinite(pageRaw) ? Math.max(pageRaw, 1) : 1;
  const offset = (page - 1) * limit;

  const whereClauses: string[] = ['p.is_active = 1', 'c.is_active = 1'];
  const bindings: (string | number)[] = [];

  if (categoryParam && categoryParam !== 'all') {
    if (/^\d+$/.test(categoryParam)) {
      whereClauses.push('c.id = ?');
      bindings.push(Number(categoryParam));
    } else {
      whereClauses.push('c.slug = ?');
      bindings.push(categoryParam);
    }
  }

  if (sectorParam && sectorParam !== 'all') {
    if (/^\d+$/.test(sectorParam)) {
      whereClauses.push(
        `EXISTS (
           SELECT 1
           FROM product_sectors ps
           INNER JOIN sectors s ON s.id = ps.sector_id AND s.is_active = 1
           WHERE ps.product_id = p.id AND s.id = ?
         )`
      );
      bindings.push(Number(sectorParam));
    } else {
      whereClauses.push(
        `EXISTS (
           SELECT 1
           FROM product_sectors ps
           INNER JOIN sectors s ON s.id = ps.sector_id AND s.is_active = 1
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

  if (inStockParam === '1' || inStockParam === 'true') {
    whereClauses.push('p.stock > 0');
  }

  if (searchParam) {
    const likeTerm = `%${searchParam}%`;
    whereClauses.push('(p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ? OR p.specs LIKE ?)');
    bindings.push(likeTerm, likeTerm, likeTerm, likeTerm);
  }

  const whereSql = whereClauses.join(' AND ');

  const countRow = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE ${whereSql}`
  )
    .bind(...bindings)
    .first<{ total: number }>();

  const total = Number(countRow?.total ?? 0);

  const productsRes = await c.env.DB.prepare(
    `SELECT
       p.id,
       p.sku,
       p.source,
       p.name,
       p.slug,
       p.category_id,
       p.description,
       p.specs,
       p.base_price,
       p.discount_rate,
       p.stock,
       p.image_url,
       p.gallery_json,
       p.updated_at,
       c.name AS category_name,
       c.slug AS category_slug,
       c.discount_rate AS category_discount_rate
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE ${whereSql}
     ORDER BY CASE WHEN p.source = 'manual' THEN 0 ELSE 1 END, p.id DESC
     LIMIT ? OFFSET ?`
  )
    .bind(...bindings, limit, offset)
    .all<JoinedProductRow>();

  const rows = productsRes.results || [];

  // Ürünlerin aktif sektör ilişkilerini D1 100-parametre sınırına uygun 80'lik bloklarla çek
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
         INNER JOIN sectors s ON s.id = ps.sector_id AND s.is_active = 1
         WHERE ps.product_id IN (${placeholders})
         ORDER BY s.name ASC`
      )
        .bind(...slice)
        .all<ProductSectorLinkRow>();

      for (const link of secRes.results || []) {
        const arr = sectorsByProductId.get(link.product_id) || [];
        arr.push({ id: link.id, name: link.name, slug: link.slug });
        sectorsByProductId.set(link.product_id, arr);
      }
    }
  }

  const products = rows.map((row) => {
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
      description: row.description,
      specs: row.specs,
      base_price: row.base_price,
      discount_rate: row.discount_rate,
      category_discount_rate: row.category_discount_rate,
      effective_discount_rate,
      final_price,
      stock: row.stock,
      image_url: row.image_url,
      gallery: parseGallery(row.gallery_json, row.image_url),
      sectors: sectorsByProductId.get(row.id) || [],
      updated_at: row.updated_at,
    };
  });

  return c.json({
    ok: true,
    total,
    page,
    limit,
    products,
  });
});

/**
 * GET /api/references
 * Yalnızca aktif (is_active = 1) kurumsal referansları sıralı döndürür.
 */
publicRoutes.get('/references', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT id, company_name, description, logo_url, sort_order
     FROM client_references
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC`
  ).all<Omit<ClientReferenceRow, 'is_active'>>();

  return c.json({
    ok: true,
    references: res.results || [],
  });
});

/**
 * GET /api/settings
 * Hassas/dahili anahtarlar hariç site ayarlarını anahtar-değer objesi olarak döndürür.
 */
publicRoutes.get('/settings', async (c) => {
  const res = await c.env.DB.prepare('SELECT key, value FROM site_settings ORDER BY key ASC').all<SiteSettingRow>();

  const settings: Record<string, string> = {};
  for (const row of res.results || []) {
    const lowered = row.key.toLowerCase();
    if (
      PRIVATE_SETTING_KEYS.has(lowered) ||
      PRIVATE_SETTING_PREFIXES.some((prefix) => lowered.startsWith(prefix))
    ) {
      continue;
    }
    settings[row.key] = row.value;
  }

  return c.json({
    ok: true,
    settings,
  });
});

function parseCorporateJson(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Bozuk JSON durumunda boş obje dön
  }
  return {};
}

function parseCorporateCards(raw: string): Array<{ badge: string; title: string; desc: string }> {
  try {
    const parsed = JSON.parse(raw || '[]');
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          badge: String((item as Record<string, unknown>).badge ?? '').trim(),
          title: String((item as Record<string, unknown>).title ?? '').trim(),
          desc: String((item as Record<string, unknown>).desc ?? '').trim(),
        }))
        .filter((item) => item.title || item.desc);
    }
  } catch {
    // Bozuk JSON durumunda boş dizi dön
  }
  return [];
}

function mapCorporatePageDto(row: CorporatePageRow) {
  const url = row.page_type === 'builtin' ? `/${row.page_key}.html` : `/kurumsal/${row.page_key}`;
  return {
    page_key: row.page_key,
    button_label: row.button_label || row.hero_title || row.page_key,
    page_type: row.page_type,
    is_active: row.is_active,
    sort_order: row.sort_order,
    url,
    hero_tag: row.hero_tag,
    hero_title: row.hero_title,
    hero_desc: row.hero_desc,
    section_tag: row.section_tag,
    section_title: row.section_title,
    section_intro: row.section_intro,
    body_content: row.body_content,
    cards: parseCorporateCards(row.cards_json),
    content: parseCorporateJson(row.content_json),
    updated_at: row.updated_at,
  };
}

/**
 * GET /api/corporate
 * Yalnızca aktif (is_active = 1) kurumsal sayfaları sort_order sırasıyla ve aktif liste kayıtlarıyla döndürür.
 */
publicRoutes.get('/corporate', async (c) => {
  const [pagesRes, teamRes, companiesRes, awardsRes, faqsRes] = await Promise.all([
    c.env.DB.prepare(
      `SELECT page_key, button_label, page_type, is_active, sort_order, hero_tag, hero_title, hero_desc,
              section_tag, section_title, section_intro, body_content, cards_json, content_json, updated_at
       FROM corporate_pages
       WHERE is_active = 1
       ORDER BY sort_order ASC, page_key ASC`
    ).all<CorporatePageRow>(),
    c.env.DB.prepare(
      `SELECT id, name, role, bio, photo_url, card_group, sort_order
       FROM team_members
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    ).all<Omit<TeamMemberRow, 'is_active'>>(),
    c.env.DB.prepare(
      `SELECT id, name, sector_badge, description, logo_url, website_url, sort_order
       FROM group_companies
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    ).all<Omit<GroupCompanyRow, 'is_active'>>(),
    c.env.DB.prepare(
      `SELECT id, title, badge, category, year, description, image_url, sort_order
       FROM awards_sponsorships
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    ).all<Omit<AwardSponsorshipRow, 'is_active'>>(),
    c.env.DB.prepare(
      `SELECT id, question, answer, sort_order
       FROM faqs
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`
    ).all<Omit<FaqRow, 'is_active'>>(),
  ]);

  const pagesList = (pagesRes.results || []).map(mapCorporatePageDto);
  const pages: Record<string, ReturnType<typeof mapCorporatePageDto>> = {};
  for (const dto of pagesList) {
    pages[dto.page_key] = dto;
  }

  return c.json({
    ok: true,
    pages_list: pagesList,
    pages,
    team_members: teamRes.results || [],
    group_companies: companiesRes.results || [],
    awards_sponsorships: awardsRes.results || [],
    faqs: faqsRes.results || [],
  });
});

/**
 * GET /api/corporate/:slug
 * Slug üzerinden tekil aktif kurumsal sayfa verisini döndürür.
 */
publicRoutes.get('/corporate/:slug', async (c) => {
  const slug = (c.req.param('slug') || '').trim().toLowerCase();
  if (!slug) {
    return c.json({ ok: false, error: 'Geçersiz sayfa anahtarı.' }, 400);
  }

  const row = await c.env.DB.prepare(
    `SELECT page_key, button_label, page_type, is_active, sort_order, hero_tag, hero_title, hero_desc,
            section_tag, section_title, section_intro, body_content, cards_json, content_json, updated_at
     FROM corporate_pages
     WHERE page_key = ? AND is_active = 1`
  )
    .bind(slug)
    .first<CorporatePageRow>();

  if (!row) {
    return c.json({ ok: false, error: 'Kurumsal sayfa bulunamadı.' }, 404);
  }

  return c.json({
    ok: true,
    page: mapCorporatePageDto(row),
  });
});
