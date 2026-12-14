import { XMLParser } from 'fast-xml-parser';
import type { Env, XmlSyncResult } from '../types';
import { cleanXmlDescription, decodeHtmlEntities, parseNumber, slugify } from '../utils/slug';

interface ParsedXmlProduct {
  sku: string;
  name: string;
  slug: string;
  categoryName: string;
  categorySlug: string;
  description: string;
  specs: string;
  basePrice: number;
  stock: number;
  imageUrl: string;
  galleryJson: string;
}

interface ExistingProductBrief {
  id: number;
  sku: string;
  source: 'manual' | 'xml';
  base_price: number;
  stock: number;
}

const FETCH_TIMEOUT_MS = 30_000;
const D1_BATCH_CHUNK_SIZE = 100;

function asString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function splitCategory(rawCat: string): { mainCategory: string; subCategory: string } {
  const decoded = decodeHtmlEntities(rawCat).trim();
  if (!decoded) {
    return { mainCategory: 'Genel Promosyon', subCategory: '' };
  }
  const parts = decoded
    .split('>')
    .map((p) => p.trim())
    .filter(Boolean);

  return {
    mainCategory: parts[0] || 'Genel Promosyon',
    subCategory: parts.slice(1).join(' > '),
  };
}

function extractRecords(parsed: Record<string, unknown>): Record<string, unknown>[] {
  const candidates: unknown[] = [
    (parsed.RECORDS as Record<string, unknown> | undefined)?.RECORD,
    (parsed.records as Record<string, unknown> | undefined)?.record,
    (parsed.products as Record<string, unknown> | undefined)?.product,
    (parsed.PRODUCTS as Record<string, unknown> | undefined)?.PRODUCT,
    (parsed.items as Record<string, unknown> | undefined)?.item,
    (parsed.urunler as Record<string, unknown> | undefined)?.urun,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate) && candidate.length > 0) {
      return candidate.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    }
    if (candidate && typeof candidate === 'object') {
      return [candidate as Record<string, unknown>];
    }
  }
  return [];
}

function parseXmlProducts(xmlText: string): ParsedXmlProduct[] {
  if (!xmlText || !xmlText.trim()) {
    throw new Error('XML kaynağı boş yanıt döndürdü.');
  }

  const parser = new XMLParser({
    ignoreAttributes: true,
    parseTagValue: false,
    trimValues: true,
    processEntities: true,
  });

  const parsed = parser.parse(xmlText) as Record<string, unknown>;
  const records = extractRecords(parsed);

  if (records.length === 0) {
    throw new Error('XML içinde işlenebilir ürün kaydı (<RECORD>) bulunamadı.');
  }

  const deduped = new Map<string, ParsedXmlProduct>();

  for (const rec of records) {
    const urunKodu = asString(rec.urunkodu ?? rec.sku ?? rec.kod);
    const attrId = asString(rec.urunattr_id);
    const urunId = asString(rec.urun_id ?? rec.id);

    // Varyant bazlı benzersiz SKU (Akdeniz XML'de aynı urunkodu farklı renklerde tekrar eder)
    let sku = '';
    if (urunKodu && attrId) {
      sku = `${urunKodu}-${attrId}`;
    } else {
      sku = attrId || urunKodu || urunId;
    }

    const name = decodeHtmlEntities(
      asString(rec.urunadi ?? rec.urunattradi ?? rec.pure_prodname ?? rec.name ?? rec.title)
    );

    if (!sku || !name) continue;

    // Fiyat: Yalnızca katalog liste fiyatı (bayi netfiyat bilgisi kullanılmaz)
    const rawPrice = rec.listefiyati ?? rec.price ?? rec.fiyat ?? 0;
    const basePrice = Math.max(0, Math.round(parseNumber(rawPrice, 0) * 100) / 100);

    const rawStock = rec.stokmiktar ?? rec.stock ?? rec.stok ?? 0;
    const stock = Math.max(0, Math.floor(parseNumber(rawStock, 0)));

    const { mainCategory, subCategory } = splitCategory(asString(rec.kategori ?? rec.category));
    const categorySlug = slugify(mainCategory) || 'genel-promosyon';

    const description =
      cleanXmlDescription(rec.urunaciklamasi ?? rec.description ?? rec.aciklama) ||
      cleanXmlDescription(rec.urunaciklamasi_fiyatstoklu);

    const kdv = Math.floor(parseNumber(rec.kdvorani, 20));
    const currency = asString(rec.kur) || 'TL';
    const specParts: string[] = [];
    if (urunKodu) specParts.push(`Kod: ${urunKodu}`);
    if (subCategory) specParts.push(subCategory);
    if (currency) specParts.push(`Para Birimi: ${currency}`);
    if (kdv > 0) specParts.push(`KDV %${kdv}`);
    const specs = specParts.join(' | ');

    const imageCandidates = [
      asString(rec.stokresim),
      asString(rec.urunresim),
      asString(rec.image_url ?? rec.image),
    ];
    for (let i = 1; i <= 13; i++) {
      const url = asString(rec[`urunresim${i}`]);
      if (url) imageCandidates.push(url);
    }

    const gallery = Array.from(new Set(imageCandidates.filter(Boolean)));
    const imageUrl = gallery[0] || '';
    const productSlug = `${slugify(name)}-${slugify(sku)}`.replace(/^-+|-+$/g, '');

    deduped.set(sku, {
      sku,
      name,
      slug: productSlug || slugify(sku) || sku.toLowerCase(),
      categoryName: mainCategory,
      categorySlug,
      description,
      specs,
      basePrice,
      stock,
      imageUrl,
      galleryJson: JSON.stringify(gallery),
    });
  }

  return Array.from(deduped.values());
}

async function resolveXmlFeedUrl(env: Env, overrideUrl?: string): Promise<string> {
  if (overrideUrl && overrideUrl.trim()) {
    return overrideUrl.trim();
  }

  try {
    const row = await env.DB.prepare('SELECT value FROM site_settings WHERE key = ?')
      .bind('xml_feed_url')
      .first<{ value: string }>();
    if (row?.value && row.value.trim()) {
      return row.value.trim();
    }
  } catch {
    // site_settings henüz boş veya oluşturulmamış olabilir; env değişkenine düş
  }

  return (env.XML_FEED_URL || '').trim();
}

async function executeBatched(db: D1Database, statements: D1PreparedStatement[]): Promise<void> {
  for (let i = 0; i < statements.length; i += D1_BATCH_CHUNK_SIZE) {
    const chunk = statements.slice(i, i + D1_BATCH_CHUNK_SIZE);
    if (chunk.length > 0) {
      await db.batch(chunk);
    }
  }
}

async function recordSyncLog(
  db: D1Database,
  payload: {
    status: 'success' | 'error' | 'skipped';
    added_count: number;
    updated_count: number;
    out_of_stock_count: number;
    error_message: string | null;
  }
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO sync_logs (status, added_count, updated_count, out_of_stock_count, error_message)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(
        payload.status,
        payload.added_count,
        payload.updated_count,
        payload.out_of_stock_count,
        payload.error_message
      )
      .run();
  } catch (err) {
    console.error('[xmlSync] sync_logs kaydı yazılamadı:', err);
  }
}

export async function syncXmlFeed(env: Env, overrideUrl?: string): Promise<XmlSyncResult> {
  const startedAt = Date.now();
  let addedCount = 0;
  let updatedCount = 0;
  let outOfStockCount = 0;

  try {
    const feedUrl = await resolveXmlFeedUrl(env, overrideUrl);
    if (!feedUrl || feedUrl.includes('example.com/feed.xml')) {
      const msg =
        'Geçerli bir XML_FEED_URL tanımlı değil (wrangler secret veya site_settings.xml_feed_url ayarlayın).';
      await recordSyncLog(env.DB, {
        status: 'skipped',
        added_count: 0,
        updated_count: 0,
        out_of_stock_count: 0,
        error_message: msg,
      });
      return {
        ok: false,
        status: 'skipped',
        added_count: 0,
        updated_count: 0,
        out_of_stock_count: 0,
        total_parsed: 0,
        duration_ms: Date.now() - startedAt,
        error_message: msg,
      };
    }

    const response = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'NovaPak-Cloudflare-XmlSync/1.0',
        Accept: 'application/xml, text/xml, */*;q=0.8',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`XML kaynağı HTTP ${response.status} hatası döndürdü.`);
    }

    const xmlText = await response.text();
    const xmlProducts = parseXmlProducts(xmlText);

    if (xmlProducts.length === 0) {
      throw new Error('XML ayrıştırıldı ancak geçerli ürün bulunamadı; mevcut veriler korundu.');
    }

    // 1. Mevcut kategorileri yükle ve yeni XML kategorilerini ekle (varsayılan aktif, iskonto 0)
    const existingCatsRes = await env.DB.prepare('SELECT id, slug FROM categories').all<{
      id: number;
      slug: string;
    }>();
    const categoryIdBySlug = new Map<string, number>();
    for (const row of existingCatsRes.results || []) {
      categoryIdBySlug.set(row.slug, row.id);
    }

    const missingCategories = new Map<string, string>();
    for (const item of xmlProducts) {
      if (!categoryIdBySlug.has(item.categorySlug) && !missingCategories.has(item.categorySlug)) {
        missingCategories.set(item.categorySlug, item.categoryName);
      }
    }

    if (missingCategories.size > 0) {
      const catInserts: D1PreparedStatement[] = [];
      let sortOffset = categoryIdBySlug.size + 100;
      for (const [slug, name] of missingCategories.entries()) {
        catInserts.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO categories (name, slug, image_url, discount_rate, sort_order, is_active)
             VALUES (?, ?, '', 0, ?, 1)`
          ).bind(name, slug, sortOffset++)
        );
      }
      await executeBatched(env.DB, catInserts);

      const refreshedCatsRes = await env.DB.prepare('SELECT id, slug FROM categories').all<{
        id: number;
        slug: string;
      }>();
      categoryIdBySlug.clear();
      for (const row of refreshedCatsRes.results || []) {
        categoryIdBySlug.set(row.slug, row.id);
      }
    }

    // 2. Mevcut tüm ürünleri (manual + xml) SKU bazında haritala
    const existingProductsRes = await env.DB.prepare(
      'SELECT id, sku, source, base_price, stock FROM products'
    ).all<ExistingProductBrief>();

    const existingBySku = new Map<string, ExistingProductBrief>();
    for (const row of existingProductsRes.results || []) {
      existingBySku.set(row.sku, row);
    }

    const seenXmlSkus = new Set<string>();
    const statements: D1PreparedStatement[] = [];

    // 3. XML kayıtlarını işle
    for (const item of xmlProducts) {
      seenXmlSkus.add(item.sku);
      const existing = existingBySku.get(item.sku);

      if (existing) {
        // KRİTİK KURAL 1: source = 'manual' ürünlere ASLA dokunma
        if (existing.source === 'manual') {
          continue;
        }

        // KRİTİK KURAL 2: Mevcut XML ürünlerinde YALNIZCA base_price ve stock güncelle.
        // Adminin is_active, discount_rate, name, category_id vb. ayarlarına ASLA dokunma!
        const priceChanged = Math.abs(Number(existing.base_price) - item.basePrice) > 0.001;
        const stockChanged = Number(existing.stock) !== item.stock;

        if (priceChanged || stockChanged) {
          statements.push(
            env.DB.prepare(
              `UPDATE products
               SET base_price = ?, stock = ?, updated_at = datetime('now')
               WHERE id = ? AND source = 'xml'`
            ).bind(item.basePrice, item.stock, existing.id)
          );
          updatedCount++;
        }
      } else {
        // Yeni XML ürünü ekle (discount_rate NULL -> kategori iskontosunu miras alır)
        const categoryId = categoryIdBySlug.get(item.categorySlug) ?? null;
        statements.push(
          env.DB.prepare(
            `INSERT INTO products (
               sku, source, name, slug, category_id, description, specs,
               base_price, discount_rate, stock, image_url, gallery_json, is_active, updated_at
             ) VALUES (?, 'xml', ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, 1, datetime('now'))`
          ).bind(
            item.sku,
            item.name,
            item.slug,
            categoryId,
            item.description,
            item.specs,
            item.basePrice,
            item.stock,
            item.imageUrl,
            item.galleryJson
          )
        );
        addedCount++;
      }
    }

    // 4. KRİTİK KURAL 3: XML'den kalkan ürünleri SİLME, yalnızca stock = 0 yap
    for (const [sku, existing] of existingBySku.entries()) {
      if (existing.source === 'xml' && !seenXmlSkus.has(sku) && Number(existing.stock) > 0) {
        statements.push(
          env.DB.prepare(
            `UPDATE products
             SET stock = 0, updated_at = datetime('now')
             WHERE id = ? AND source = 'xml'`
          ).bind(existing.id)
        );
        outOfStockCount++;
      }
    }

    await executeBatched(env.DB, statements);

    await recordSyncLog(env.DB, {
      status: 'success',
      added_count: addedCount,
      updated_count: updatedCount,
      out_of_stock_count: outOfStockCount,
      error_message: null,
    });

    return {
      ok: true,
      status: 'success',
      added_count: addedCount,
      updated_count: updatedCount,
      out_of_stock_count: outOfStockCount,
      total_parsed: xmlProducts.length,
      duration_ms: Date.now() - startedAt,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    await recordSyncLog(env.DB, {
      status: 'error',
      added_count: addedCount,
      updated_count: updatedCount,
      out_of_stock_count: outOfStockCount,
      error_message: errorMessage,
    });

    return {
      ok: false,
      status: 'error',
      added_count: addedCount,
      updated_count: updatedCount,
      out_of_stock_count: outOfStockCount,
      total_parsed: 0,
      duration_ms: Date.now() - startedAt,
      error_message: errorMessage,
    };
  }
}
