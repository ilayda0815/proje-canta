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

-- 8. Kurumsal Sayfalar & Dinamik Butonlar (Yerleşik 6 sayfa + Admin tarafından eklenen özel sayfalar)
CREATE TABLE IF NOT EXISTS corporate_pages (
  page_key TEXT PRIMARY KEY,
  button_label TEXT NOT NULL DEFAULT '',
  page_type TEXT NOT NULL DEFAULT 'custom' CHECK (page_type IN ('builtin', 'custom')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  hero_tag TEXT NOT NULL DEFAULT '',
  hero_title TEXT NOT NULL DEFAULT '',
  hero_desc TEXT NOT NULL DEFAULT '',
  section_tag TEXT NOT NULL DEFAULT '',
  section_title TEXT NOT NULL DEFAULT '',
  section_intro TEXT NOT NULL DEFAULT '',
  body_content TEXT NOT NULL DEFAULT '',
  cards_json TEXT NOT NULL DEFAULT '[]',
  content_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 9. Yönetim ve Ekibimiz
CREATE TABLE IF NOT EXISTS team_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  card_group TEXT NOT NULL DEFAULT 'primary' CHECK (card_group IN ('primary', 'accent')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 10. Grup Şirketleri
CREATE TABLE IF NOT EXISTS group_companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sector_badge TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 11. Sponsorluklar ve Ödüller
CREATE TABLE IF NOT EXISTS awards_sponsorships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'award' CHECK (category IN ('award', 'sponsorship')),
  year TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

-- 12. Sıkça Sorulan Sorular (S.S.S.)
CREATE TABLE IF NOT EXISTS faqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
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

CREATE INDEX IF NOT EXISTS idx_corporate_pages_active_sort
  ON corporate_pages (is_active, sort_order, page_key);

CREATE INDEX IF NOT EXISTS idx_team_members_active_sort
  ON team_members (is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_group_companies_active_sort
  ON group_companies (is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_awards_sponsorships_active_sort
  ON awards_sponsorships (is_active, sort_order, id);

CREATE INDEX IF NOT EXISTS idx_faqs_active_sort
  ON faqs (is_active, sort_order, id);
