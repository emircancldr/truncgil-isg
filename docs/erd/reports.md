# Bildirimler ve ekler

Migration: `V6__report.sql`, `V6.1__shedlock.sql` · Modüller: `report`, `media`

```mermaid
erDiagram
    app_user ||--o{ hazard_report : "bildirir"
    site ||--o{ hazard_report : "tesis"
    location |o--o{ hazard_report : "alan"
    hazard_report |o--o{ attachment : "ekler"
    app_user ||--o{ attachment : "yükler"

    hazard_report {
        uuid id PK
        varchar report_no UK "BLD-YYYY-NNNNNN"
        varchar type
        varchar status
        text description "en fazla 2000"
        tsvector search_vector "Türkçe, üretilen sütun"
        uuid category_id FK
        uuid equipment_id FK
        uuid site_id FK
        uuid location_id FK
        geometry position "Point 4326"
        varchar location_note
        uuid reporter_id FK
        varchar source
        uuid client_request_id UK "Idempotency-Key"
        uuid reviewed_by FK
        timestamptz reviewed_at
        text rejection_reason
        int version
    }
    attachment {
        uuid id PK
        uuid report_id FK
        uuid work_order_id "FK Gün 7"
        varchar purpose
        varchar status
        varchar storage_key UK
        varchar thumbnail_key
        varchar mime_type
        bigint size_bytes
        smallint duration_sec
        varchar sha256
        uuid uploaded_by FK
        timestamptz created_at
    }
    document_counter {
        varchar kind PK
        smallint year PK
        int last_value
    }
```

## Kurallar

| Tablo | Alan | İzin verilen değerler |
| --- | --- | --- |
| hazard_report | type | `UNSAFE_CONDITION`, `UNSAFE_ACT`, `NEAR_MISS`, `FAULT` |
| hazard_report | status | `SUBMITTED`, `UNDER_REVIEW`, `CONVERTED`, `DUPLICATE`, `REJECTED`, `CLOSED` |
| hazard_report | source | `WEB`, `IOS`, `ANDROID` |
| attachment | purpose | `REPORT`, `EVIDENCE` |
| attachment | status | `PENDING`, `READY`, `LINKED` |

- **Numara:** `document_counter` tablosunda tür ve yıl başına sayılır; yıl İstanbul saatine göre
  belirlenir. Sayaç kaydetme işlemiyle aynı transaction'da arttığı için numaralarda boşluk oluşmaz.
- **Tekrar gönderim:** `client_request_id` istemcinin `Idempotency-Key` başlığıdır. Aynı anahtarla
  gelen istek yeni kayıt açmaz, ilk bildirimi `Idempotent-Replayed: true` başlığıyla döner. Aynı anda
  gelen iki istekte benzersizlik kısıtı ikinciyi durdurur, o da ilk kaydı döner.
- **Alan:** QR'dan gelen alan veya ekipman öncelikli. Yoksa tesis, pinin içinde kaldığı tesis
  sınırından, alan ise pini içeren en derin çizili alandan bulunur (`ST_Contains`). Pin hiçbir tesisin
  içinde değilse bildirim reddedilir (`OUTSIDE_SITE`).
- **Ekler:** en fazla 5 fotoğraf ve 1 video. Tehlikeli durum ve arıza türlerinde en az bir fotoğraf
  zorunludur. Ekler bildirimle aynı transaction'da bağlanır; biri geçersizse bildirim de kaydedilmez.
- **Ek durumu:** planda iki durum vardı (bekliyor, bağlı). Doğrulanmamış bir dosyanın bildirime
  bağlanmasını önlemek için araya `READY` eklendi: yükleme adresi verilince `PENDING`, dosya
  doğrulanınca `READY`, bağlanınca `LINKED`.
- **Doğrulama:** gerçek tür içerikten bulunur (Apache Tika). Fotoğraf JPEG veya PNG ve en fazla 10 MB,
  video MP4 veya MOV, en fazla 50 MB ve 30 saniye olabilir. JPEG'lerden konum, cihaz, XMP ve IPTC bilgisi
  yeniden sıkıştırmadan silinir; yön (orientation) bilgisi korunur. SHA-256 temizlenmiş dosyadan alınır.
  Video meta verisi temizlenmez; bunun için ffmpeg gerekir.
- **Küçük resim:** fotoğraflar için 400 piksellik JPEG arka planda üretilir. Video küçük resmi yoktur.
- **Temizlik:** 24 saat içinde bağlanmayan ekler saatlik görevle silinir. Görev ShedLock ile tek
  sunucuda çalışır; kayıt yalnızca hâlâ bağlı değilse silinir, ardından dosyası silinir.
- **Erişim:** dosyalara yalnızca 5 dakika geçerli imzalı adreslerle erişilir. Bildirimi yalnızca
  bildiren ve İSG uzmanları görür; başkasının bildirimi 404 döner.
