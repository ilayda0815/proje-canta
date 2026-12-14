-- ============================================================================
-- Nova Pak Çanta & Promosyon — Cloudflare D1 Veritabanı Şeması (SQLite)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Kategoriler
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL DEFAULT '',
  discount_rate REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 2. Sektörler
CREATE TABLE IF NOT EXISTS sectors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 3. Ürünler (Manuel çanta/bardak + XML promosyon ürünleri tek tabloda)
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'xml')),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  specs TEXT NOT NULL DEFAULT '',
  base_price REAL NOT NULL DEFAULT 0,
  discount_rate REAL DEFAULT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL DEFAULT '',
  gallery_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Ürün - Sektör Çoka-Çok İlişki Tablosu
CREATE TABLE IF NOT EXISTS product_sectors (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sector_id INTEGER NOT NULL REFERENCES sectors(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, sector_id)
);

-- 5. Kurumsal Referanslar
CREATE TABLE IF NOT EXISTS client_references (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 6. Site Ayarları (Anahtar-Değer: iletişim, hakkımızda, WhatsApp, XML URL vb.)
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- 7. XML Senkronizasyon Logları
CREATE TABLE IF NOT EXISTS sync_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  added_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  out_of_stock_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================================
-- Performans İndeksleri
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON categories (is_active, sort_order, name);

CREATE INDEX IF NOT EXISTS idx_sectors_active_name
  ON sectors (is_active, name);

CREATE INDEX IF NOT EXISTS idx_products_source_sku
  ON products (source, sku);

CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON products (category_id, is_active);

CREATE INDEX IF NOT EXISTS idx_products_slug
  ON products (slug);

CREATE INDEX IF NOT EXISTS idx_product_sectors_sector
  ON product_sectors (sector_id, product_id);

CREATE INDEX IF NOT EXISTS idx_client_references_active_sort
  ON client_references (is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_sync_logs_created_at
  ON sync_logs (created_at DESC);
