# İş emirleri

Migration: `V7__work_order.sql` · Modüller: `workorder`, `sla`, triyaj için `report`

```mermaid
erDiagram
    hazard_report ||--o{ work_order_report : "bağlantı"
    work_order ||--o{ work_order_report : "bağlı bildirimler"
    unit ||--o{ work_order : "sorumlu birim"
    app_user |o--o{ work_order : "üstlenir"
    sla_policy ||--o{ work_order : "termin politikası"
    work_order ||--o{ work_order_assignment : "atama geçmişi"
    work_order ||--o{ work_order_hold : "beklemeler"
    work_order |o--o{ attachment : "kanıtlar"

    work_order {
        uuid id PK
        varchar wo_no UK "IE-YYYY-NNNNNN"
        varchar title
        varchar status
        varchar priority
        uuid unit_id FK
        uuid assignee_id FK
        uuid sla_policy_id FK
        timestamptz response_due_at
        timestamptz resolution_due_at
        text interim_measure "P1'de zorunlu"
        text resolution_note
        timestamptz started_at
        timestamptz resolved_at
        timestamptz closed_at
        uuid closed_by FK
        smallint reopen_count
        int version
    }
    work_order_report {
        uuid work_order_id PK, FK
        uuid report_id PK, FK
        varchar link_type
        timestamptz linked_at
        timestamptz unlinked_at
    }
    work_order_assignment {
        uuid id PK
        uuid work_order_id FK
        uuid unit_id FK
        uuid assignee_id FK
        timestamptz assigned_at
        timestamptz ended_at
        varchar end_reason
    }
    work_order_hold {
        uuid id PK
        uuid work_order_id FK
        varchar reason
        text note
        timestamptz started_at
        timestamptz ended_at
    }
    sla_policy {
        uuid id PK
        varchar priority UK
        int response_minutes
        int resolution_minutes
        boolean is_active
    }
```

## Geçiş tablosu

Tablo `WorkOrderCommand` sınıfında tanımlıdır ve parametrik testlerle (her komut × her durum × her rol)
doğrulanır. Önce rol, sonra durum kontrol edilir: yanlış rol `403`, yanlış durum `409 INVALID_TRANSITION`.

| Komut | Uç nokta | Mevcut durum | Yeni durum | Yetkili | Koşul |
| --- | --- | --- | --- | --- | --- |
| Oluştur | `POST /reports/{id}/convert` | – | OPEN | İSG uzmanı | Bildirim incelemede; birim, öncelik; P1'de geçici önlem |
| Ata | `/assign` | OPEN | ASSIGNED | Birim sorumlusu | Atanan kişi birimin aktif üyesi |
| Yeniden ata | `/assign` | ASSIGNED | ASSIGNED | Birim sorumlusu | Farklı kişi |
| İade et | `/return` | OPEN, ASSIGNED | RETURNED | Birim sorumlusu | Gerekçe |
| Yönlendir | `/reroute` | RETURNED | OPEN | İSG uzmanı | Farklı ve aktif birim |
| Başlat | `/start` | ASSIGNED | IN_PROGRESS | Atanan personel | – |
| Beklet | `/hold` | IN_PROGRESS | ON_HOLD | Atanan, birim sorumlusu | Neden; OTHER'da not |
| Devam et | `/resume` | ON_HOLD | IN_PROGRESS | Atanan, birim sorumlusu | – |
| Tamamla | `/resolve` | IN_PROGRESS | RESOLVED | Atanan personel | Çözüm notu ve en az bir "sonra" fotoğrafı |
| Doğrula | `/verify` | RESOLVED | CLOSED | İSG uzmanı | – |
| Geri gönder | `/reopen` | RESOLVED | IN_PROGRESS | İSG uzmanı | Gerekçe; aynı personel, sayaç artar |
| İptal et | `/cancel` | Kapanmamış her durum | CANCELLED | İSG uzmanı | Gerekçe; bağlı bildirimler incelemeye döner |

## Kurallar

- **Kilitleme:** her komut `If-Match` başlığında iş emrinin ETag değerini ister. Başlık yoksa `428`, kayıt
  bu arada değiştiyse `409 VERSION_CONFLICT` döner. İki birim sorumlusu aynı anda atama yaparsa biri
  kabul edilir, diğeri `409` alır (UAT-03).
- **Görünürlük:** İSG uzmanı ve üst yönetim tüm iş emirlerini, birim sorumlusu kendi birimlerininkileri,
  personel kendisine atananları görür. Kapsam dışındaki iş emri `404` döner.
- **Termin:** müdahale ve çözüm terminleri açılışta önceliğin `sla_policy` kaydından hesaplanır. Hesap
  `workorder` modülünde tanımlı `DueDateCalculator` arayüzü üzerinden `sla` modülünde yapılır; böylece
  `sla` modülü iş emri olaylarını döngü oluşturmadan dinleyebilir
  (P1: 1 sa / 8 sa, P2: 4 sa / 2 gün, P3: 1 gün / 7 gün, P4: 3 gün / 30 gün). Beklemede sayaç durmaz.
  Süreler `PUT /api/v1/admin/sla-policies/{id}` ile değişir (`admin.settings` izni). Değişiklik
  yalnızca sonra açılan iş emirlerine uygulanır; açık işler açılıştaki terminlerini korur.
- **Bildirimler:** bir bildirim aynı anda yalnızca bir iş emrine bağlanabilir (koşullu benzersiz indeks).
  İş emri kapanınca bağlı bildirimler kapanır, iptal edilince bağlantılar sona erer ve bildirimler
  yeniden incelemeye döner. Bu güncellemeler olaylarla, işlem tamamlandıktan sonra yapılır.
- **Olaylar:** `WorkOrderCreated`, `WorkOrderAssigned`, `WorkOrderReturned`, `WorkOrderResolved`,
  `WorkOrderClosed`, `WorkOrderCancelled`, `ReportRejected`. Bildirim gönderen dinleyiciler Gün 9'da.
- **Gerekçeler:** iade gerekçesi atama geçmişine, ret gerekçesi bildirime yazılır. Bütün komutların
  gerekçe ve ayrıntıları zaman çizelgesinde saklanır ([activity.md](activity.md)).
- **Termin değişikliği:** İSG uzmanı kapanmamış bir iş emrinin terminlerini gerekçeyle değiştirebilir
  (`POST /work-orders/{id}/due-dates`). Bu bir durum geçişi olmadığı için geçiş tablosunda yer almaz.
