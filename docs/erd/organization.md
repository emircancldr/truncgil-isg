# Organizasyon verileri

Migration: `backend/src/main/resources/db/migration/V2__organization.sql` · Modül: `organization`

Tesis, alan, birim, kategori ve ekipman ana verileri. Ana veriler silinmez, `is_active = false` ile
pasife alınır. Ortak denetim alanları (`created_at`, `created_by`, `updated_at`, `updated_by`,
`version`) tüm tablolarda vardır ve diyagramda gösterilmez.

```mermaid
erDiagram
    site ||--o{ location : "içerir"
    location |o--o{ location : "alt alan"
    location ||--o{ equipment : "bulunur"
    unit |o--o{ unit : "alt birim"
    unit |o--o{ equipment : "bakımından sorumlu"
    unit |o--o{ category : "varsayılan birim"
    category |o--o{ category : "alt kategori"

    site {
        uuid id PK
        varchar code UK
        varchar name
        text address
        geometry boundary "MultiPolygon, 4326"
        boolean is_active
    }
    location {
        uuid id PK
        uuid site_id FK
        uuid parent_id FK
        ltree path UK
        varchar code "tesis içinde benzersiz"
        varchar qr_code UK
        varchar name
        varchar type
        geometry area "Polygon, 4326"
        boolean is_active
    }
    unit {
        uuid id PK
        uuid parent_id FK
        varchar code UK
        varchar name
        varchar type
        boolean is_active
    }
    category {
        uuid id PK
        uuid parent_id FK
        varchar code UK
        varchar name
        uuid default_unit_id FK
        varchar default_priority
        boolean is_active
    }
    equipment {
        uuid id PK
        uuid location_id FK
        uuid unit_id FK
        varchar code UK
        varchar qr_code UK
        varchar name
        varchar type
        varchar criticality
        boolean is_active
    }
```

## Kurallar

| Tablo | Alan | İzin verilen değerler |
| --- | --- | --- |
| location | type | `BUILDING`, `FLOOR`, `ZONE`, `ROOM`, `LINE`, `OUTDOOR` |
| unit | type | `DEPARTMENT`, `UNIT`, `TEAM` |
| category | default_priority | `P1`, `P2`, `P3`, `P4` |
| equipment | criticality | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |

## Alan hiyerarşisi (ltree)

Her alanın `path` değeri, kökten kendisine kadar tüm alanların kimliklerinden (tiresiz UUID)
oluşur: `<bina>.<kat>.<oda>`. Bir alanın altındaki tüm kayıtlar GiST indeksli tek sorguyla bulunur:

```sql
SELECT * FROM location WHERE path <@ '<bina-path>'::ltree ORDER BY path;
```

## İndeksler

- GiST: `site.boundary`, `location.area`, `location.path`
- Benzersiz: `site.code`, `location.path`, `location(site_id, code)`, `location.qr_code`,
  `unit.code`, `category.code`, `equipment.code`, `equipment.qr_code`
- Yabancı anahtar indeksleri: `location.parent_id`, `unit.parent_id`, `category.parent_id`,
  `category.default_unit_id`, `equipment.location_id`, `equipment.unit_id`
- `qr_code` alan ve ekipman oluşturulurken üretilir: `L-` (alan) veya `E-` (ekipman) ve karışmayan
  karakterlerden 10 rastgele karakter (örnek `E-7KQ2MZP9HX`). Tahmin edilemez.
- **Katalog:** `GET /api/v1/catalog/sites`, `/catalog/categories` ve `/catalog/equipment?q=`
  bildirim formunun ihtiyaç duyduğu aktif kayıtları `report.create` izni olan herkese döner
  (yönetim alanları olmadan). Tesis merkezi sınırın ağırlık merkezidir; harita oradan açılır.
- **QR etiketleri:** `GET /api/v1/admin/qr-labels.pdf?locationIds=…&equipmentIds=…`
  (`admin.organization` izni) A4 kâğıda 3 × 8 etiket basar; tek çağrıda en fazla 240 etiket.
  Etikette QR kodu, alan veya ekipman adı, kökten gelen isim yolu ve kodun kendisi yazar. QR'ın
  içeriği `QR_BASE_URL` tanımlıysa `<QR_BASE_URL>/<kod>` (telefon kamerası doğrudan bildirim
  ekranını açar), boşsa yalnızca koddur. Bilinmeyen bir id `404` döner.
- `GET /api/v1/qr/{code}` alanı, ekipmanı, kökten alana uzanan isim yolunu ve harita merkezini döner.
  Merkez, alanın kendisinin ya da çizilmiş en yakın üst alanın ağırlık merkezidir.
- Alt alanı veya aktif ekipmanı olan bir alan, aktif alt birimi olan bir birim pasife alınamaz.
- Pasife alınan kayıt `POST …/{id}/activate` ile geri açılır; kod benzersiz olduğu için aynı kayıt
  yeniden oluşturulamaz. Sıra yukarıdan aşağıyadır: üst birim ya da üst alan pasifse `PARENT_INACTIVE`,
  ekipmanın alanı pasifse `INVALID_LOCATION` döner.
