#!/usr/bin/env python3
"""
Nova Pak — Promosyon XML -> JSON Otomatik Güncelleme Betiği

Canlı XML kaynağından (veya test için yerel XML dosyasından) akdeniz.xml
şemasındaki <RECORDS><RECORD> verilerini çeker, stoğu 0 veya negatif olan
ürünleri eler, veri bütünlüğü korumalarından (minimum ürün eşiği, fiyat/isim
doğrulaması) geçirir ve atomik geçici dosya (.tmp) doğrulamasıyla
promosyonlar.json dosyasına güvenle yazar.

Kullanım:
  PROMOSYON_XML_URL="https://..." python3 scripts/update_promosyonlar.py
  python3 scripts/update_promosyonlar.py --url "https://..." --output promosyonlar.json
  python3 scripts/update_promosyonlar.py --file akdeniz.xml --output promosyonlar.json
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path


DEFAULT_OUTPUT = Path(__file__).resolve().parent.parent / "promosyonlar.json"
DEFAULT_TIMEOUT_SECONDS = 60
MAX_RETRIES = 3

# Güvenlik koruma eşikleri
MIN_VALID_PRODUCTS = 50
MIN_VALID_PRICE_NAME_RATIO = 0.80  # En az %80 geçerli fiyat (>0) ve ürün adı zorunlu

# Açıklama sonundaki değişken tarih/saat satırını temizler (gereksiz git diff oluşmaması için)
UPDATE_STAMP_RE = re.compile(
    r"(?:Son\s+veri\s+güncelleme\s*:?\s*)?\d{1,2}[-./]\d{1,2}[-./]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?",
    re.IGNORECASE,
)
BR_TAG_RE = re.compile(r"<\s*br\s*/?\s*>", re.IGNORECASE)
HTML_TAG_RE = re.compile(r"<[^>]+>")
WHITESPACE_RE = re.compile(r"[ \t\r\f\v]+")


def fetch_xml_bytes(url: str, timeout: int = DEFAULT_TIMEOUT_SECONDS) -> bytes:
    """Canlı XML bağlantısından veriyi yeniden deneme (retry) desteğiyle indirir."""
    headers = {
        "User-Agent": "NovaPak-Promosyon-Sync/1.0 (+https://novapakcanta.com)",
        "Accept": "application/xml, text/xml, */*;q=0.8",
    }
    last_error: Exception | None = None

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                status = getattr(resp, "status", 200)
                if status != 200:
                    raise RuntimeError(f"Beklenmeyen HTTP durum kodu: {status}")
                data = resp.read()
                if not data or not data.strip():
                    raise RuntimeError("Canlı XML kaynağı boş yanıt döndürdü.")
                return data
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, RuntimeError) as exc:
            last_error = exc
            if attempt < MAX_RETRIES:
                wait_sec = attempt * 3
                print(
                    f"[UYARI] XML indirme denemesi {attempt}/{MAX_RETRIES} başarısız ({exc}). "
                    f"{wait_sec} sn sonra tekrar denenecek...",
                    file=sys.stderr,
                )
                time.sleep(wait_sec)

    raise RuntimeError(f"Canlı XML kaynağına ulaşılamadı ({url}): {last_error}")


def parse_float(value: str | None, default: float = 0.0) -> float:
    if not value:
        return default
    cleaned = value.strip().replace(",", ".")
    try:
        return float(cleaned)
    except ValueError:
        return default


def clean_description(raw: str | None) -> str:
    """HTML etiketlerini, entity'leri ve değişken güncelleme tarihlerini temizler."""
    if not raw:
        return ""
    text = html.unescape(raw)
    text = BR_TAG_RE.sub("\n", text)
    text = HTML_TAG_RE.sub(" ", text)
    text = UPDATE_STAMP_RE.sub("", text)

    lines: list[str] = []
    for line in text.splitlines():
        normalized = WHITESPACE_RE.sub(" ", line).strip(" -•»\t")
        if normalized:
            lines.append(normalized)

    return " • ".join(lines)


def split_category(raw_cat: str | None) -> tuple[str, str, str]:
    """'Teknoloji Ürünleri > Powerbanklar' biçimindeki kategoriyi böler."""
    full = html.unescape((raw_cat or "").strip())
    if not full:
        return ("Genel Promosyon", "", "Genel Promosyon")

    parts = [p.strip() for p in full.split(">") if p.strip()]
    main_cat = parts[0] if parts else "Genel Promosyon"
    sub_cat = " > ".join(parts[1:]) if len(parts) > 1 else ""
    return (main_cat, sub_cat, " > ".join(parts))


def parse_records(xml_bytes: bytes, price_field: str = "listefiyati") -> list[dict]:
    """akdeniz.xml şemasındaki <RECORDS><RECORD> öğelerini ayrıştırır ve stoğu 0 olanları eler."""
    if not xml_bytes or not xml_bytes.strip():
        raise ValueError("XML içeriği boş.")

    try:
        root = ET.fromstring(xml_bytes)
    except ET.ParseError as exc:
        raise ValueError(f"XML ayrıştırma hatası (bozuk XML): {exc}") from exc

    records = root.findall(".//RECORD")
    if not records:
        raise ValueError("XML içinde hiç <RECORD> etiketi bulunamadı.")

    products: list[dict] = []
    skipped_zero_stock = 0

    for rec in records:
        stock_val = parse_float(rec.findtext("stokmiktar"), 0.0)
        stock_qty = int(stock_val)
        if stock_qty <= 0:
            skipped_zero_stock += 1
            continue

        urun_adi = html.unescape(
            (
                rec.findtext("urunadi")
                or rec.findtext("urunattradi")
                or rec.findtext("pure_prodname")
                or ""
            ).strip()
        )

        kod = (rec.findtext("urunkodu") or "").strip()
        urun_id = (rec.findtext("urun_id") or "").strip()
        attr_id = (rec.findtext("urunattr_id") or urun_id or kod).strip()

        # Fiyat (varsayılan: katalog liste fiyatı; bayi iskontosu/netfiyat dışarı sızdırılmaz)
        price_raw = rec.findtext(price_field) or rec.findtext("listefiyati") or "0"
        fiyat = round(parse_float(price_raw, 0.0), 2)
        para_birimi = (rec.findtext("kur") or "TL").strip() or "TL"
        kdv_orani = int(parse_float(rec.findtext("kdvorani"), 20.0))

        aciklama = clean_description(rec.findtext("urunaciklamasi"))
        if not aciklama:
            aciklama = clean_description(rec.findtext("urunaciklamasi_fiyatstoklu"))

        # Öncelik renk/varyant görselinde (stokresim), yoksa ana ürün görseli
        gorsel_url = (
            rec.findtext("stokresim")
            or rec.findtext("urunresim")
            or rec.findtext("urunresim1")
            or ""
        ).strip()

        ana_kategori, alt_kategori, kategori = split_category(rec.findtext("kategori"))

        products.append(
            {
                "id": attr_id,
                "urun_id": urun_id,
                "kod": kod,
                "urun_adi": urun_adi,
                "kategori": kategori,
                "ana_kategori": ana_kategori,
                "alt_kategori": alt_kategori,
                "fiyat": fiyat,
                "para_birimi": para_birimi,
                "kdv_orani": kdv_orani,
                "aciklama": aciklama,
                "stok": stock_qty,
                "stok_durumu": "Stokta",
                "gorsel_url": gorsel_url,
            }
        )

    # Deterministik sıralama: içerik değişmedikçe JSON çıktısı birebir aynı kalır
    products.sort(
        key=lambda p: (
            p["ana_kategori"],
            p["alt_kategori"],
            p["kod"],
            p["id"],
        )
    )

    print(
        f"[INFO] Toplam {len(records)} XML kaydı işlendi -> "
        f"{len(products)} stoklu ürün bulundu ({skipped_zero_stock} stoksuz ürün elendi)."
    )
    return products


def validate_products(
    products: list[dict],
    min_products: int = MIN_VALID_PRODUCTS,
    min_valid_ratio: float = MIN_VALID_PRICE_NAME_RATIO,
) -> list[dict]:
    """
    Bozuk veya eksik XML verilerinin promosyonlar.json dosyasını bozmasını engeller:
      1. Minimum ürün eşiği kontrolü (>= 50 geçerli stoklu ürün)
      2. Fiyat (> 0) ve ürün adı doluluk oranı kontrolü (>= %80)
    Başarısız olursa ValueError fırlatır; mevcut JSON dosyasına kesinlikle dokunulmaz.
    """
    total_in_stock = len(products)
    valid_with_name = [p for p in products if isinstance(p.get("urun_adi"), str) and p["urun_adi"].strip()]

    # 1. Minimum Ürün Eşiği Kontrolü
    if len(valid_with_name) < min_products:
        raise ValueError(
            f"Minimum ürün eşiği karşılanmadı: yalnızca {len(valid_with_name)} geçerli stoklu ürün bulundu "
            f"(en az {min_products} ürün gerekli). Mevcut promosyonlar.json korundu."
        )

    # 2. Fiyat ve Ürün Adı Doğrulaması (en az %80'inde geçerli fiyat > 0 ve ürün adı olmalı)
    valid_price_and_name_count = sum(
        1
        for p in products
        if isinstance(p.get("urun_adi"), str)
        and p["urun_adi"].strip()
        and isinstance(p.get("fiyat"), (int, float))
        and p["fiyat"] > 0
    )
    ratio = valid_price_and_name_count / total_in_stock if total_in_stock > 0 else 0.0

    if ratio < min_valid_ratio:
        raise ValueError(
            f"Fiyat ve alan doğrulaması başarısız: {valid_price_and_name_count}/{total_in_stock} "
            f"üründe geçerli (>0) fiyat ve ürün adı var (%{ratio * 100:.1f} < %{min_valid_ratio * 100:.0f}). "
            f"Mevcut promosyonlar.json korundu."
        )

    print(
        f"[OK] Doğrulama geçti: {len(valid_with_name)} geçerli ürün, "
        f"fiyat+isim oranı %{ratio * 100:.1f} ({valid_price_and_name_count}/{total_in_stock})."
    )
    return valid_with_name


def atomic_write_verified_json(target_path: Path, serialized: str, expected_count: int) -> None:
    """
    Güvenli atomik yazma:
      1. Önce aynı dizindeki '<dosya>.tmp' geçici dosyasına yazar ve fsync ile diske indirir.
      2. Geçici dosyayı geri okuyup geçerli JSON olduğunu ve ürün sayısını doğrular.
      3. Doğrulama geçerse os.replace() ile atomik olarak hedef dosyanın üzerine taşır.
      4. Herhangi bir hata olursa geçici dosyayı temizler ve hedef dosyaya dokunmaz.
    """
    target_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target_path.with_name(f"{target_path.name}.tmp")

    try:
        with tmp_path.open("w", encoding="utf-8") as tmp_file:
            tmp_file.write(serialized)
            tmp_file.flush()
            os.fsync(tmp_file.fileno())

        # Geçici dosyayı geri oku ve geçerli JSON yapısını doğrula
        parsed = json.loads(tmp_path.read_text(encoding="utf-8"))
        if (
            not isinstance(parsed, dict)
            or not isinstance(parsed.get("urunler"), list)
            or parsed.get("toplam_urun") != expected_count
            or len(parsed["urunler"]) != expected_count
        ):
            raise ValueError("Geçici JSON dosyası beklenen şemayı/ürün sayısını doğrulayamadı.")

        os.replace(tmp_path, target_path)
    except Exception:
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
        raise


def write_json_safely(products: list[dict], output_path: Path, sync_public: Path | None) -> None:
    payload = {
        "toplam_urun": len(products),
        "urunler": products,
    }
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"

    atomic_write_verified_json(output_path, serialized, len(products))
    print(f"[OK] Atomik olarak kaydedildi: {output_path} ({len(serialized.encode('utf-8')) / 1024:.1f} KB)")

    if sync_public is not None:
        atomic_write_verified_json(sync_public, serialized, len(products))
        print(f"[OK] Yayın kopyası atomik olarak güncellendi: {sync_public}")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Canlı XML kaynağından promosyon ürünlerini çekip doğrulayarak promosyonlar.json oluşturur."
    )
    parser.add_argument(
        "--url",
        default=os.environ.get("PROMOSYON_XML_URL", "").strip(),
        help="Canlı XML URL (varsayılan: PROMOSYON_XML_URL ortam değişkeni)",
    )
    parser.add_argument(
        "--file",
        default="",
        help="Yerel örnek XML dosyası yolu (örn. akdeniz.xml)",
    )
    parser.add_argument(
        "--output",
        default=str(DEFAULT_OUTPUT),
        help="Çıktı JSON dosya yolu (varsayılan: promosyonlar.json)",
    )
    parser.add_argument(
        "--sync-public",
        default="",
        help="Opsiyonel ek kopya yolu",
    )
    parser.add_argument(
        "--price-field",
        default=os.environ.get("PROMOSYON_PRICE_FIELD", "listefiyati").strip() or "listefiyati",
        help="XML fiyat etiketi (varsayılan: listefiyati)",
    )
    parser.add_argument(
        "--min-products",
        type=int,
        default=int(os.environ.get("PROMOSYON_MIN_PRODUCTS", str(MIN_VALID_PRODUCTS))),
        help=f"Minimum geçerli stoklu ürün eşiği (varsayılan: {MIN_VALID_PRODUCTS})",
    )
    args = parser.parse_args()

    try:
        if args.url:
            print("[INFO] Canlı XML indiriliyor...")
            xml_bytes = fetch_xml_bytes(args.url)
        elif args.file:
            src_path = Path(args.file)
            if not src_path.exists():
                raise FileNotFoundError(f"XML dosyası bulunamadı: {src_path}")
            print(f"[INFO] Yerel XML okunuyor: {src_path}")
            xml_bytes = src_path.read_bytes()
        else:
            raise ValueError(
                "Canlı XML linki verilmedi. --url parametresi veya PROMOSYON_XML_URL "
                "ortam değişkeni (GitHub Secret) tanımlanmalıdır."
            )

        products = parse_records(xml_bytes, price_field=args.price_field)
        validated_products = validate_products(
            products,
            min_products=args.min_products,
            min_valid_ratio=MIN_VALID_PRICE_NAME_RATIO,
        )

        sync_path = Path(args.sync_public) if args.sync_public else None
        write_json_safely(validated_products, Path(args.output), sync_path)
        return 0
    except Exception as exc:
        print(f"[HATA] Güncelleme güvenlik koruması nedeniyle iptal edildi: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
