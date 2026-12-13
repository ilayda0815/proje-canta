/**
 * NOVA PAK — TEK KULLANIMLI ÇANTA İMALATI
 * Merkezi Ürün, Kategori, Alt Kategori ve Sektör Veri Katmanı
 * Kaynak: product-photos/etiketler(1).csv (138 Ürün)
 *
 * Ana Kategoriler (Karton Bardak en sonda):
 * 1. Tela Çanta (tela-canta) — Kulplu Alttan Körük, 3D Yandan ve Alt Körüklü, El Geçme, Yeni Nesil
 * 2. Ham Bez (ham-bez) — Kanvas, Rips, İnce Ham Bez
 * 3. Laminasyon (laminasyon) — 3D Çanta
 * 4. Dikişli Çanta (dikisli-canta)
 * 5. Karton Bardak (karton-bardak)
 */

const NOVA_PAK_CATALOG = {
  "company": {
    "name": "NOVA PAK ÇANTA & PROMOSYON",
    "title": "Tek Kullanımlı Çanta İmalatı",
    "motto": "Doğaya dost, geleceğe değer...",
    "owner": "Özgür KIRMAZ",
    "ownerTitle": "Firma Sahibi",
    "phone": "+90 530 568 44 16",
    "whatsapp": "905305684416",
    "email": "info@novapakcanta.com",
    "instagram": "novapak.canta",
    "instagramUrl": "https://www.instagram.com/novapak.canta",
    "officeAddress": "Kazım Karabekir Cad. 7/78 Altındağ/ANKARA",
    "factoryAddress": "Dağyaka Mah. 2029. Cad. No: 10 Kahramankazan/ANKARA",
    "address": "Kazım Karabekir Cad. 7/78 Altındağ/ANKARA — Fabrika: Dağyaka Mah. 2029. Cad. No: 10 Kahramankazan/ANKARA",
    "pillars": [
      {
        "title": "Doğaya Dost Çözümler",
        "desc": "Geri dönüştürülebilir, sürdürülebilir hammadde ile çevreye saygılı üretim."
      },
      {
        "title": "Pratik Kullanım",
        "desc": "Ergonomik kulp ve körük tasarımlarıyla mağaza ve müşteriler için maksimum konfor."
      },
      {
        "title": "Kaliteli Üretim",
        "desc": "Sağlam dikişler ve özenli baskı kalitesiyle kurumsal üretim."
      }
    ]
  },
  "categories": [
    {
      "id": "tela-canta",
      "slug": "tela-canta",
      "title": "Tela Çanta",
      "shortDesc": "Kulplu alttan körük, 3D yandan ve alt körüklü, el geçme ve yeni nesil seçenekleriyle özel baskılı tela çantalar.",
      "heroDesc": "Kulplu alttan körük, 3D yandan ve alt körüklü, el geçme ve yeni nesil modelleriyle markanıza özel baskılı tela çanta üretimi.",
      "badge": "Tela Çanta",
      "tag": "TELA ÇANTA KOLEKSİYONU",
      "featuredImage": "./assets/images/products/np-003.webp",
      "subcategories": [
        {
          "id": "kulplu-alttan-koruk",
          "slug": "kulplu-alttan-koruk",
          "title": "Kulplu Alttan Körük"
        },
        {
          "id": "3d-yandan-ve-alt-koruklu",
          "slug": "3d-yandan-ve-alt-koruklu",
          "title": "3D Yandan ve Alt Körüklü"
        },
        {
          "id": "el-gecme",
          "slug": "el-gecme",
          "title": "El Geçme"
        },
        {
          "id": "yeni-nesil",
          "slug": "yeni-nesil",
          "title": "Yeni Nesil"
        }
      ]
    },
    {
      "id": "ham-bez",
      "slug": "ham-bez",
      "title": "Ham Bez",
      "shortDesc": "Kanvas, rips ve ince ham bez seçenekleriyle tekrar kullanılabilir ve doğa dostu bez çantalar.",
      "heroDesc": "Kanvas, rips ve ince ham bez kumaş seçenekleriyle markanıza özel baskılı ham bez çanta üretimi.",
      "badge": "Ham Bez",
      "tag": "HAM BEZ KOLEKSİYONU",
      "featuredImage": "./assets/images/products/np-047.webp",
      "subcategories": [
        {
          "id": "kanvas",
          "slug": "kanvas",
          "title": "Kanvas"
        },
        {
          "id": "rips",
          "slug": "rips",
          "title": "Rips"
        },
        {
          "id": "ince-ham-bez",
          "slug": "ince-ham-bez",
          "title": "İnce Ham Bez"
        }
      ]
    },
    {
      "id": "laminasyon",
      "slug": "laminasyon",
      "title": "Laminasyon",
      "shortDesc": "Canlı baskı görünümü ve 3D çanta formuyla markanızı öne çıkaran laminasyonlu çantalar.",
      "heroDesc": "Canlı baskı ve 3D çanta formuyla markanıza özel üretilen laminasyon çanta koleksiyonu.",
      "badge": "Laminasyon",
      "tag": "LAMİNASYON ÇANTA SERİSİ",
      "featuredImage": "./assets/images/products/np-051.webp",
      "subcategories": [
        {
          "id": "3d-canta",
          "slug": "3d-canta",
          "title": "3D Çanta"
        }
      ]
    },
    {
      "id": "dikisli-canta",
      "slug": "dikisli-canta",
      "title": "Dikişli Çanta",
      "shortDesc": "Dayanıklı dikiş yapısıyla kurumsal, perakende ve günlük kullanıma uygun özel baskılı dikişli çantalar.",
      "heroDesc": "Sağlam dikiş yapısıyla markanıza ve kurumsal ihtiyaçlarınıza özel üretilen dikişli çanta modelleri.",
      "badge": "Dikişli Çanta",
      "tag": "DİKİŞLİ ÇANTA SERİSİ",
      "featuredImage": "./assets/images/products/np-030.webp",
      "subcategories": []
    },
    {
      "id": "karton-bardak",
      "slug": "karton-bardak",
      "title": "Karton Bardak",
      "shortDesc": "İşletmenizin logosuna ve kurumsal kimliğine özel baskılı karton bardak modelleri.",
      "heroDesc": "Cafe, restoran ve kurumsal sunumlarınız için işletmenize özel baskılı karton bardak koleksiyonu.",
      "badge": "Karton Bardak",
      "tag": "KARTON BARDAK SERİSİ",
      "featuredImage": "./assets/images/products/np-076.webp",
      "subcategories": []
    }
  ],
  "sectors": [
    {
      "id": "giyim-ve-ayakkabi",
      "slug": "giyim-ve-ayakkabi",
      "title": "Giyim ve Ayakkabı"
    },
    {
      "id": "kozmetik-ve-bujiteri",
      "slug": "kozmetik-ve-bujiteri",
      "title": "Kozmetik ve Bujiteri"
    },
    {
      "id": "kitap-kirtasiye",
      "slug": "kitap-kirtasiye",
      "title": "Kitap Kırtasiye"
    },
    {
      "id": "resmi-kurumlar",
      "slug": "resmi-kurumlar",
      "title": "Resmi Kurumlar"
    },
    {
      "id": "pastahane-ve-firin",
      "slug": "pastahane-ve-firin",
      "title": "Pastahane ve Fırın"
    },
    {
      "id": "kuruyemis",
      "slug": "kuruyemis",
      "title": "Kuruyemiş"
    },
    {
      "id": "market",
      "slug": "market",
      "title": "Market"
    },
    {
      "id": "eczacilik",
      "slug": "eczacilik",
      "title": "Eczacılık"
    },
    {
      "id": "restorant",
      "slug": "restorant",
      "title": "Restorant"
    },
    {
      "id": "kuyumculuk",
      "slug": "kuyumculuk",
      "title": "Kuyumculuk"
    }
  ],
  "products": [
    {
      "id": "NP-001",
      "name": "Güler Giyim (Pembe) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-001.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-002",
      "name": "Piyanta Ayakkabı Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-002.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-003",
      "name": "MTC Ceranoğlu Giyim Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-003.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-004",
      "name": "Meryem Şahin Butik Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-004.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-005",
      "name": "Yüksel Ergül Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-005.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-006",
      "name": "Alora Pure Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "eczacilik"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-006.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-007",
      "name": "La'Vella Eşarp Şal Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis",
        "eczacilik"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-007.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-008",
      "name": "Kale Başiskele Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-008.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-009",
      "name": "Sosyal Hizmetler Dairesi Başkanlığı Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-009.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-010",
      "name": "Anadolu Kayısı ve Kuruyemiş Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market",
        "kozmetik-ve-bujiteri",
        "kuruyemis"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-010.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-011",
      "name": "Arslantepe Nuts Store Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-011.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-012",
      "name": "TDV Kitabevi Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kitap-kirtasiye",
        "resmi-kurumlar"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-012.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-013",
      "name": "Talip GSM Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-013.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-014",
      "name": "OK Kuyumculuk Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kuyumculuk"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-014.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-015",
      "name": "Lokman Hekim Üniversitesi Hastanesi Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "market",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis",
        "eczacilik",
        "resmi-kurumlar"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-015.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-016",
      "name": "Sınav Eğitim Kurumları Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-016.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-017",
      "name": "Özer GSM Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "market",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis",
        "eczacilik",
        "kuyumculuk"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-017.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-018",
      "name": "Maybalım Balıbol Market Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-018.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-019",
      "name": "Datka Parfüm Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis",
        "kuyumculuk"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-019.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-020",
      "name": "White Stone Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kitap-kirtasiye",
        "kuruyemis",
        "kuyumculuk"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-020.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-021",
      "name": "Yusuf Öncebe Eğitim Kurumları Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kitap-kirtasiye"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-021.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-022",
      "name": "İşler Pastaneleri Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-022.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-023",
      "name": "Ankara Büyükşehir Belediyesi (Model 1) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-023.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-024",
      "name": "Ankara Büyükşehir Belediyesi (Model 2) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-024.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-025",
      "name": "Güler Giyim (Kırmızı) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-025.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-026",
      "name": "Anisma Tours & Congresses Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-026.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-027",
      "name": "Orman Genel Müdürlüğü Yeşil Vatan Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-027.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-028",
      "name": "Afiyet Fırın Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-028.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-029",
      "name": "Fatih Yüregilli Lingerie Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-029.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-030",
      "name": "Dünyayı Koru Çevreyi Koru Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "market",
        "restorant"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-030.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-031",
      "name": "Bem-Bir-Sen (Lacivert) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-031.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-032",
      "name": "Akasya Pasta Cafe Bistro Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-032.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-033",
      "name": "Kuğulu Pasta & Cafe Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-033.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-034",
      "name": "Uğur Kayısı & Kuruyemiş Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kuruyemis"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-034.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-035",
      "name": "Geometrik Desenli Kraft Tonlu Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-035.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-036",
      "name": "Keyf Künefe Katmer Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-036.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-037",
      "name": "Afyon Lokum Atölyesi Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-037.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-038",
      "name": "Bulvar Döner Lokantası Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-038.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-039",
      "name": "Tadında Burger Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-039.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-040",
      "name": "İşbilir Maraş Yöresel Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "kuruyemis"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-040.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-041",
      "name": "Işık Dağı Soğuksu Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-041.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-042",
      "name": "Hasdeğirmencioğlu Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-042.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-043",
      "name": "Asrın Kayısı Kuruyemiş Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "kuruyemis"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-043.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-044",
      "name": "Alfi Çörek Dünyası Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-044.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-045",
      "name": "Öztecer Helva & Lokum Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "kuruyemis"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-045.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-046",
      "name": "Tatilkalbi Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kitap-kirtasiye"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-046.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-047",
      "name": "Nuvo Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "resmi-kurumlar"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-047.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-048",
      "name": "Özel Baskılı Kanvas (Model 1) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "kitap-kirtasiye",
        "resmi-kurumlar"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-048.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-049",
      "name": "Join the Happiness (Model 1) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-049.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-050",
      "name": "Pro-Probiotic Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-050.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-051",
      "name": "Azura Deluxe Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-051.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-052",
      "name": "Evimi Çok Seviyorum Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-052.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-053",
      "name": "Pochet Supermarkt Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-053.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-054",
      "name": "Sheepshead Bay Marketplace Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-054.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-055",
      "name": "A101 Harca Harca Bitmez Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-055.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-056",
      "name": "Lacivert Sade Rips Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "rips",
      "subcategoryTitle": "Rips",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye"
      ],
      "badge": "Rips",
      "image": "./assets/images/products/np-056.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-057",
      "name": "Kaz Dağları Projesi Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "ince-ham-bez",
      "subcategoryTitle": "İnce Ham Bez",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "resmi-kurumlar"
      ],
      "badge": "İnce Ham Bez",
      "image": "./assets/images/products/np-057.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-058",
      "name": "Karabük Final Okulları Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "ince-ham-bez",
      "subcategoryTitle": "İnce Ham Bez",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "resmi-kurumlar"
      ],
      "badge": "İnce Ham Bez",
      "image": "./assets/images/products/np-058.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-059",
      "name": "Beyaz Sade Rips Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "rips",
      "subcategoryTitle": "Rips",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuyumculuk"
      ],
      "badge": "Rips",
      "image": "./assets/images/products/np-059.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-060",
      "name": "Doğal Krem Sade Kanvas Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "resmi-kurumlar"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-060.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-061",
      "name": "Yeşil Tipografik Baskılı Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-061.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-062",
      "name": "İstanbul Galata Kulesi (Mavi) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-062.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-063",
      "name": "Kiremit Tipografik Baskılı Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-063.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-064",
      "name": "İstanbul Kız Kulesi Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-064.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-065",
      "name": "Tipografik Baskılı (Model 1) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-065.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-066",
      "name": "Botanik Tipografik Baskılı Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-066.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-067",
      "name": "İstanbul Ayasofya Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-067.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-068",
      "name": "İstanbul Galata Kulesi (Doğal) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-068.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-069",
      "name": "Tipografik Baskılı (Model 2) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-069.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-070",
      "name": "Özel Baskılı Kanvas (Model 2) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-070.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-071",
      "name": "Join the Happiness (Model 2) Ham Bez Çanta",
      "category": "ham-bez",
      "subcategory": "kanvas",
      "subcategoryTitle": "Kanvas",
      "sectors": [
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kanvas",
      "image": "./assets/images/products/np-071.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen ham bez çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-072",
      "name": "Sambucol Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "eczacilik"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-072.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-073",
      "name": "Kahve Dünyası Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-073.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": true
    },
    {
      "id": "NP-074",
      "name": "Kaffee Schütz Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-074.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-075",
      "name": "Hope You Enjoy Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-075.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-076",
      "name": "MOC Coffee Roastery (Desenli) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-076.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": true
    },
    {
      "id": "NP-077",
      "name": "Fluxus (Lacivert) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-077.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-078",
      "name": "Enjoy Roastery Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-078.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": true
    },
    {
      "id": "NP-079",
      "name": "Damla Desenli (Lacivert) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-079.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-080",
      "name": "Gallo Rosso Artisan Coffee Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-080.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-081",
      "name": "Happy New Year Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-081.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-082",
      "name": "Uganda The Region Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-082.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-083",
      "name": "Kırmızı Logolu (Beyaz) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-083.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-084",
      "name": "But First Coffee Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-084.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-085",
      "name": "Wings Cup Coffee Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-085.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-086",
      "name": "Just Coffee Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-086.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-087",
      "name": "Diyalog Cafe Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-087.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-088",
      "name": "MOC Coffee Roastery (Lacivert) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-088.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-089",
      "name": "Fluxus (Bordo) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-089.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-090",
      "name": "MOC Coffee Roastery (Turkuaz) Karton Bardak",
      "category": "karton-bardak",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [],
      "badge": "Karton Bardak",
      "image": "./assets/images/products/np-090.webp",
      "description": "Markanıza özel baskı seçenekleriyle üretilen karton bardak modeli.",
      "featured": false
    },
    {
      "id": "NP-091",
      "name": "Eczane Ekose Desenli Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "eczacilik"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-091.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-092",
      "name": "TG Gömlek & Aksesuar Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-092.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-093",
      "name": "UHKİA Ulusal Hava Kalitesi İzleme Ağı Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-093.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-094",
      "name": "T.C. Enerji ve Tabii Kaynaklar Bakanlığı (Dikey) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-094.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-095",
      "name": "HKM Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-095.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-096",
      "name": "T.C. Enerji ve Tabii Kaynaklar Bakanlığı (Yatay) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-096.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-097",
      "name": "Eya Kimya Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-097.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-098",
      "name": "Azra Çeyiz Home Teks Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-098.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-099",
      "name": "Obir Natürel Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-099.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-100",
      "name": "Cumhurbaşkanlığı Millet Kütüphanesi Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-100.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-101",
      "name": "Cakeworld Turkey Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-101.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-102",
      "name": "Boutica Coffy & Paste Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-102.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-103",
      "name": "Az Laf Çok İş Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-103.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-104",
      "name": "Kids Step Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-104.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-105",
      "name": "Arslantepe Nuts Store (Desenli) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin",
        "kuruyemis"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-105.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-106",
      "name": "T.C. Enerji ve Tabii Kaynaklar Bakanlığı (Dar) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-106.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-107",
      "name": "Alora Pure (Desenli) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-107.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-108",
      "name": "Sevinç 1957 Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-108.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-109",
      "name": "Classic Granite & Marble Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-109.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-110",
      "name": "Beyan Supermarkt Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-110.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-111",
      "name": "Acima Supermarkt Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-111.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-112",
      "name": "Anadolu Frisch Markt Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "market"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-112.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-113",
      "name": "Piqo Shop Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-113.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-114",
      "name": "Les Coupons de Saint Pierre Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "market",
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-114.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-115",
      "name": "Harran Baklavacı Hasan Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-115.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-116",
      "name": "Mutlu Günler Fırını Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin",
        "restorant"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-116.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-117",
      "name": "Ottoman Lokum Laminasyon Çanta",
      "category": "laminasyon",
      "subcategory": "3d-canta",
      "subcategoryTitle": "3D Çanta",
      "sectors": [
        "pastahane-ve-firin",
        "kuruyemis"
      ],
      "badge": "3D Çanta",
      "image": "./assets/images/products/np-117.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen laminasyonlu çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-118",
      "name": "Crocus Toys Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-118.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-119",
      "name": "Aydın Kuyumculuk Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "kuyumculuk"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-119.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-120",
      "name": "Eczane (Cüneyt Yemenici) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "eczacilik"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-120.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-121",
      "name": "Dora Promosyon Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kitap-kirtasiye"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-121.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": true
    },
    {
      "id": "NP-122",
      "name": "T.C. Tarım ve Orman Bakanlığı Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-122.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-123",
      "name": "AFAD Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-123.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-124",
      "name": "Kliver Wiesbaden Dikişli Çanta",
      "category": "dikisli-canta",
      "subcategory": "",
      "subcategoryTitle": "",
      "sectors": [
        "market"
      ],
      "badge": "Dikişli Çanta",
      "image": "./assets/images/products/np-124.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen dikişli çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-125",
      "name": "Barrels and Oil Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-125.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-126",
      "name": "Pekeller Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-126.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-127",
      "name": "The Effe Collection Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-127.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-128",
      "name": "Sevinçler Medikal Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "eczacilik"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-128.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-129",
      "name": "Bem-Bir-Sen (Beyaz) Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-129.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-130",
      "name": "Vezir Gym Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-130.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-131",
      "name": "Samba Turizm Tela Çanta",
      "category": "tela-canta",
      "subcategory": "el-gecme",
      "subcategoryTitle": "El Geçme",
      "sectors": [
        "giyim-ve-ayakkabi",
        "kozmetik-ve-bujiteri",
        "kitap-kirtasiye",
        "kuruyemis"
      ],
      "badge": "El Geçme",
      "image": "./assets/images/products/np-131.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-132",
      "name": "Karadane Zeytincilik Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "kuruyemis"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-132.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-133",
      "name": "Türk Psikolojik Danışma ve Rehberlik Derneği Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "resmi-kurumlar"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-133.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-134",
      "name": "Moda Bebe Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-134.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-135",
      "name": "Alaca Giyim Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-135.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-136",
      "name": "Monesa Butik Tela Çanta",
      "category": "tela-canta",
      "subcategory": "3d-yandan-ve-alt-koruklu",
      "subcategoryTitle": "3D Yandan ve Alt Körüklü",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "3D Yandan ve Alt Körüklü",
      "image": "./assets/images/products/np-136.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-137",
      "name": "Duru Çamaşır Tela Çanta",
      "category": "tela-canta",
      "subcategory": "kulplu-alttan-koruk",
      "subcategoryTitle": "Kulplu Alttan Körük",
      "sectors": [
        "giyim-ve-ayakkabi"
      ],
      "badge": "Kulplu Alttan Körük",
      "image": "./assets/images/products/np-137.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    },
    {
      "id": "NP-138",
      "name": "U1 Coffee Tela Çanta",
      "category": "tela-canta",
      "subcategory": "yeni-nesil",
      "subcategoryTitle": "Yeni Nesil",
      "sectors": [
        "pastahane-ve-firin"
      ],
      "badge": "Yeni Nesil",
      "image": "./assets/images/products/np-138.webp",
      "description": "Markanıza özel baskı ve ölçü seçenekleriyle üretilen tela çanta modeli.",
      "featured": false
    }
  ]
};

window.NOVA_PAK_CATALOG = NOVA_PAK_CATALOG;
