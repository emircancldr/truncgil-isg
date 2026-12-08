# Termin takibi, zaman çizelgesi ve yorumlar

Migration: `V8__sla_activity.sql` · Modüller: `sla`, `activity`

```mermaid
erDiagram
    work_order ||--o{ sla_event : "termin olayları"
    hazard_report |o--o{ comment : "yorumlar"
    work_order |o--o{ comment : "yorumlar"
    hazard_report |o--o{ timeline_event : "olaylar"
    work_order |o--o{ timeline_event : "olaylar"
    app_user ||--o{ comment : "yazar"
    app_user |o--o{ timeline_event : "yapan"

    sla_event {
        uuid id PK
        uuid work_order_id FK
        varchar type
        smallint level
        timestamptz due_at
        timestamptz occurred_at
    }
    comment {
        uuid id PK
        uuid report_id FK
        uuid work_order_id FK
        uuid author_id FK
        text body
        timestamptz created_at
        timestamptz edited_at
        timestamptz deleted_at
    }
    timeline_event {
        bigint id PK
        uuid report_id FK
        uuid work_order_id FK
        uuid actor_id FK
        varchar event_type
        varchar from_status
        varchar to_status
        jsonb payload
        timestamptz occurred_at
    }
```

## Termin motoru

| Kademe | Eşik (`sla_event.type`) | Ne zaman | Bildirim |
| --- | --- | --- | --- |
| 1 | `RESPONSE_WARNING` | Müdahale süresinin %75'i doldu, iş başlatılmadı | Birim sorumlusu |
| 2 | `RESPONSE_BREACH` | Müdahale süresi aşıldı, iş başlatılmadı | Birim sorumlusu, İSG uzmanı |
| 2 | `RESOLUTION_BREACH` | Çözüm süresi aşıldı, iş tamamlanmadı | Birim sorumlusu, İSG uzmanı |
| 3 | `RESOLUTION_CRITICAL` | Çözüm süresi iki katına ulaştı | Üst yönetim |

- Görev dakikada bir çalışır ve ShedLock ile aynı anda tek sunucuda yürür. Aday iş emirlerini kapanmamış
  işler için tanımlı kısmi termin indeksleriyle bulur.
- Her eşik `(work_order_id, type)` benzersiz anahtarıyla bir kez kaydedilir. Yeni kayıt olduğunda
  `SlaThresholdReached` olayı yayınlanır; tekrar çalışmada aynı eşik yeniden üretilmez.
- Uygulama kapalıyken geçen eşikler bir sonraki çalışmada yakalanır. Zaman çizelgesine fark edildiği an
  yazılır; eşiğin aşıldığı an `crossedAt` ayrıntısında tutulur.
- Termin sayacı beklemede durmaz. İSG uzmanı terminleri gerekçeyle değiştirebilir
  (`POST /work-orders/{id}/due-dates`); daha önce kaydedilmiş bir eşik yeniden tetiklenmez.
- İş emri listesinde `overdue` alanı ve `?overdue=true` filtresi geciken işleri gösterir.

## Zaman çizelgesi

- `report` ve `workorder` modülleri her değişiklikte `ReportActivity` ve `WorkOrderActivity` olaylarını
  yayınlar. `activity` modülü bunları ve SLA eşiklerini dinleyip `timeline_event` tablosuna yazar.
- Olay türleri: `REPORT_SUBMIT`, `REPORT_REVIEW`, `REPORT_REJECT`, `REPORT_LINK`, `REPORT_CONVERT`,
  `REPORT_CLOSE`, `REPORT_RETURN_TO_REVIEW`, `WORK_ORDER_<komut>` (CREATE, ASSIGN, START, HOLD...),
  `WORK_ORDER_CHANGE_DUE_DATES`, `WORK_ORDER_LINK_DUPLICATE`, `SLA_<eşik>`, `COMMENT`.
- Gerekçe, atanan kişi, bekleme nedeni gibi ayrıntılar `payload` (jsonb) alanında saklanır.
- Kayıtlar arka planda yazıldığından gerçekleşme anına göre (`occurred_at`, sonra `id`) sıralanır.
  Sayfalama imleçle yapılır: yanıttaki `nextCursor` sonraki istekte `?after=` ile gönderilir.
- Kayıtlar değiştirilmez ve silinmez.

## Yorumlar

- Kaydı görebilen herkes yorum yazabilir ve okuyabilir: bildirimde bildiren ve İSG uzmanları; iş
  emrinde İSG uzmanı, üst yönetim, birim sorumlusu ve atanan personel. Diğerleri `404` alır.
- Her yorum zaman çizelgesine `COMMENT` olarak düşer ve `CommentAdded` olayı yayınlanır; kaydın
  ilgilileri uygulama içi bildirim alır ([notifications.md](notifications.md)). Düzenleme ve silme
  alanları tabloda hazır, uç noktaları sonra eklenecek.
