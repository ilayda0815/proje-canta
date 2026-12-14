export interface AdminJwtPayload {
  sub: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export interface AppVariables {
  adminUser: AdminJwtPayload;
}

export interface Env {
  DB: D1Database;
  BUCKET?: R2Bucket;
  ASSETS: Fetcher;
  XML_FEED_URL?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD_HASH?: string;
  JWT_SECRET?: string;
}

export interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  image_url: string;
  discount_rate: number;
  sort_order: number;
  is_active: number;
}

export interface SectorRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: number;
}

export interface ProductRow {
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
}

export interface ClientReferenceRow {
  id: number;
  company_name: string;
  description: string;
  logo_url: string;
  sort_order: number;
  is_active: number;
}

export interface SiteSettingRow {
  key: string;
  value: string;
}

export interface SyncLogRow {
  id: number;
  status: 'success' | 'error' | 'skipped';
  added_count: number;
  updated_count: number;
  out_of_stock_count: number;
  error_message: string | null;
  created_at: string;
}

export interface XmlSyncResult {
  ok: boolean;
  status: 'success' | 'error' | 'skipped';
  added_count: number;
  updated_count: number;
  out_of_stock_count: number;
  total_parsed: number;
  duration_ms: number;
  error_message?: string;
}

export interface CorporatePageRow {
  page_key: string;
  button_label: string;
  page_type: 'builtin' | 'custom';
  is_active: number;
  sort_order: number;
  hero_tag: string;
  hero_title: string;
  hero_desc: string;
  section_tag: string;
  section_title: string;
  section_intro: string;
  body_content: string;
  cards_json: string;
  content_json: string;
  updated_at: string;
}

export interface TeamMemberRow {
  id: number;
  name: string;
  role: string;
  bio: string;
  photo_url: string;
  card_group: 'primary' | 'accent';
  sort_order: number;
  is_active: number;
}

export interface GroupCompanyRow {
  id: number;
  name: string;
  sector_badge: string;
  description: string;
  logo_url: string;
  website_url: string;
  sort_order: number;
  is_active: number;
}

export interface AwardSponsorshipRow {
  id: number;
  title: string;
  badge: string;
  category: 'award' | 'sponsorship';
  year: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: number;
}

export interface FaqRow {
  id: number;
  question: string;
  answer: string;
  sort_order: number;
  is_active: number;
}
