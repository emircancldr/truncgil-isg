# Bildirim merkezi, denetim kaydı ve sistem ayarları

Migration: `V9__notification_audit.sql`, `R__seed_settings.sql` · Modüller: `notification`, `audit`,
`settings`

```mermaid
erDiagram
    app_user ||--o{ notification : "alıcı"
    hazard_report |o--o{ notification : "ilgili bildirim"
    work_order |o--o{ notification : "ilgili iş emri"
    notification ||--o{ notification_delivery : "gönderimler"
    user_device |o--o{ notification_delivery : "push hedefi"
    app_user ||--o{ user_device : "cihazlar"
    app_user |o--o{ audit_log : "yapan"
    app_user |o--o{ system_setting : "günceller"
    app_user |o--o| company_logo : "yükler"

    notification {
        uuid id PK
        uuid recipient_id FK
        varchar type
        varchar title
        varchar body
        uuid report_id FK
        uuid work_order_id FK
        timestamptz read_at
        timestamptz created_at
    }
    notification_delivery {
        uuid id PK
        uuid notification_id FK
        varchar channel
        uuid device_id FK
        varchar status
        smallint attempt_count
        varchar last_error
        timestamptz next_attempt_at
        timestamptz sent_at
        timestamptz created_at
    }
    user_device {
        uuid id PK
        uuid user_id FK
        varchar platform
        varchar push_token UK
        varchar app_version
        timestamptz last_seen_at
    }
    audit_log {
        bigint id PK
        uuid actor_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb before_data
        jsonb after_data
        inet ip_address
        varchar user_agent
        timestamptz occurred_at
    }
    system_setting {
        varchar key PK
        jsonb value
        uuid updated_by FK
        timestamptz updated_at
        integer version
    }
    company_logo {
        boolean only_row PK
        bytea png
        uuid updated_by FK
        timestamptz updated_at
    }
```

`user_device` V4'te oturum tablolarıyla birlikte oluşturuldu; cihaz kaydı ve push gönderimi
`notification` modülündedir.

## Kurallar

| Tablo | Alan | İzin verilen değerler |
| --- | --- | --- |
| notification_delivery | channel | `PUSH`, `EMAIL` |
| notification_delivery | status | `PENDING`, `SENT`, `FAILED`, `SKIPPED` |

## Bildirim kuralları (Uygulama Planı 5.6)

| Olay | `notification.type` | Alıcı | Push |
| --- | --- | --- | :-: |
| `ReportSubmitted` | `REPORT_SUBMITTED` | `report.review` izni olanlar (İSG uzmanları) | ✓ |
| `ReportRejected` | `REPORT_REJECTED` | Bildirimi yapan çalışan | ✓ |
| `ReportClosed` | `REPORT_CLOSED` | Bildirimi yapan çalışan | ✓ |
| `WorkOrderCreated` | `WORK_ORDER_CREATED` | Birim sorumluları | ✓ |
| `WorkOrderRerouted` | `WORK_ORDER_REROUTED` | Yeni birimin sorumluları | ✓ |
| `WorkOrderAssigned` | `WORK_ORDER_ASSIGNED` | Atanan personel | ✓ |
| `WorkOrderReturned` | `WORK_ORDER_RETURNED` | `workorder.verify` izni olanlar (İSG uzmanları) | |
| `WorkOrderResolved` | `WORK_ORDER_RESOLVED` | `workorder.verify` izni olanlar | |
| `WorkOrderReopened` | `WORK_ORDER_REOPENED` | Atanan personel, birim sorumluları | ✓ |
| `SlaThresholdReached` | `SLA_THRESHOLD` | Kademe 1: birim sorumluları; 2: + İSG uzmanları; 3: üst yönetim (`EXECUTIVE`) | ✓ |
| `CommentAdded` | `COMMENT_ADDED` | Bildirimde: bildiren ve önceki yorumcular. İş emrinde: açan İSG uzmanı, birim sorumluları, atanan personel ve önceki yorumcular | |

- İşlemi yapan kişi kendi işlemi için bildirim almaz (ör. kendine iş atayan birim sorumlusu).
- Alıcılar yalnızca aktif kullanıcılardır. İzinle bulunan alıcılar, rolün kullanıcıya doğrudan mı
  yoksa birim üyeliğiyle mi verildiğine bakılmaksızın bulunur; yeni bir rol tanımlamak kod
  değişikliği gerektirmez.
- Dinleyiciler `@ApplicationModuleListener` ile işlem tamamlandıktan sonra arka planda çalışır;
  başarısız bir dinleyici Spring Modulith olay kaydından 5 dakikada bir, en çok 10 kez
  yeniden denenir (`EventPublicationMaintenance`); tamamlanan kayıtlar 7 gün sonra silinir.

## Kanallar

- **Uygulama içi:** Her bildirim `notification` tablosuna yazılır. `GET /me/notifications` en yeniden
  eskiye, imleçle sayfalı döner (`?before=<nextCursor>`, `?unread=true`). Okundu işaretleme
  (`POST /me/notifications/{id}/read`, `/read-all`) yalnızca kendi bildirimlerinde çalışır.
- **SSE:** `GET /me/notifications/stream` önce `ready` olayını (okunmamış sayısı), sonra her yeni
  bildirim için `notification` olayını gönderir; olayın `id` alanı bildirimin id'sidir. Bağlantı
  koparsa istemci `Last-Event-ID` başlığıyla bağlanır ve kaçırdığı en fazla 100 bildirimi alır. Her
  25 saniyede bir yorum satırı bağlantıyı canlı tutar. Kullanıcı başına en fazla 5 bağlantı açık
  kalır. Bağlantılar onları kabul eden sunucu örneğinde tutulur (bkz. bilinen sınırlar).
- **Push:** Push işaretli türler için alıcının iOS ve Android cihazlarına birer `PUSH` teslimatı
  kuyruğa alınır. Gönderici 5 saniyede bir, ShedLock ile tek sunucuda çalışır; kayıtları
  `FOR UPDATE SKIP LOCKED` ile alıp `next_attempt_at` değerini 2 dakika ileri atar. Geçici hatalar
  1, 2, 4 ve 8 dakika arayla en çok 5 kez denenir, sonra `FAILED` olur. Sağlayıcının geçersiz
  saydığı token'ın cihaz kaydı silinir. APNs veya FCM anahtarı yoksa teslimat `SKIPPED` olur ve
  nedeni `last_error` alanına yazılır; akış etkilenmez.
- **E-posta:** `notification.email.enabled` ayarı açık ve `SPRING_MAIL_HOST` tanımlıysa gönderilir;
  varsayılan olarak kapalıdır.
- `POST /me/devices` cihazı ve push token'ı kaydeder; aynı token tekrar gelirse kayıt güncellenir
  (paylaşılan telefonda token son giriş yapana geçer). `DELETE /me/devices/{id}` çıkışta push'u
  durdurur. Token yanıtta geri dönmez.

## Denetim kaydı (Uygulama Planı 13.2, 13.4)

| `action` | `entity_type` | Ne zaman |
| --- | --- | --- |
| `ACCESS_DENIED` | `REPORT`, `WORK_ORDER` | Kapsam dışındaki bir kayda erişim denemesi (yanıt `404`) |
| `PERSONAL_DATA_VIEWED` | `USER` | Yöneticinin bir kullanıcının ayrıntısını açması |
| `USER_CREATED`, `USER_UPDATED`, `USER_DEACTIVATED`, `USER_ACTIVATED`, `USER_PASSWORD_RESET` | `USER` | Kullanıcı yönetimi |
| `USER_ROLES_CHANGED`, `USER_MEMBERSHIP_CHANGED`, `USER_MEMBERSHIP_REMOVED` | `USER` | Rol ve birim atama |
| `USERS_BULK_ASSIGNED` | `USER` | Toplu atama (istek ve etkilenen kullanıcılar tek kayıtta) |
| `USERS_IMPORTED` | `IMPORT_JOB` | Excel/CSV personel aktarma özeti |
| `ROLE_CREATED`, `ROLE_UPDATED` | `ROLE` | Özel rol yönetimi |
| `SETTING_CHANGED` | `SYSTEM_SETTING` | Sistem ayarı değişikliği |
| `SLA_POLICY_CHANGED` | `SLA_POLICY` | Termin süresi değişikliği |

- Değişiklikler işlemle aynı transaction'da yazılır; işlem geri alınırsa denetim kaydı da yazılmaz. Erişim
  denemeleri ve kişisel veri okumaları ayrı transaction'da yazılır, istek `404` ile bitse de kalır.
- `before_data` ve `after_data` kullanıcıya gösterilen görünümün anlık görüntüsüdür; şifre özeti
  ve geçici şifre hiçbir zaman yazılmaz.
- Kayıtlar yalnızca eklenir. Uygulama kullanıcısının `UPDATE`, `DELETE` ve `TRUNCATE` yetkisi
  geri alınmıştır; süper kullanıcılar için de bir tetikleyici değişikliği reddeder. `SELECT` yetkisi
  yönetim ekranı için kalır.
- `GET /admin/audit-logs` (`audit.read`): `actorId`, `action`, `entityType`, `entityId`, `from`,
  `to` filtreleri; en yeniden eskiye, `?before=<nextCursor>` ile sayfalı.
  `entityName`, kullanıcı, bildirim ve iş emri kayıtlarında kimliğin karşılığı olan ad ya da
  numaradır; diğer kayıtların adı anlık görüntüdedir. Web'de `/yonetim/denetim-kaydi` ekranı gösterir.

## Sistem ayarları

| Anahtar | Tür | Varsayılan | Açıklama |
| --- | --- | --- | --- |
| `company.name` | text (en çok 100) | `""` | Firma adı; menüde ve kapanış formunda görünür |
| `ai.mode` | choice (`OFF`) | `"OFF"` | Yapay zekâ modu; diğer modlar yapay zekâ modülüyle eklenecek |
| `notification.push.enabled` | boolean | `true` | Push bildirimleri |
| `notification.email.enabled` | boolean | `false` | E-posta bildirimleri |
| `privacy.retention-days` | integer (30–3650) | `1825` | Kişisel verilerin anonimleştirilmeden önce saklanacağı gün (KVKK görevi sonra eklenecek) |

- `GET /admin/settings`, `GET /admin/settings/{key}` (`ETag`), `PUT /admin/settings/{key}` ile
  `{"value": ...}` (`admin.settings`, `If-Match` zorunlu). Bilinmeyen anahtar `404`, kurala uymayan
  değer `422` (`INVALID_SETTING_VALUE`) döner. Her değişiklik eski ve yeni değerle denetim kaydına
  yazılır.
- Firma logosu `company_logo` tablosunda tek satırdır (`V10__company_logo.sql`).
  `PUT /admin/company/logo` PNG ya da JPEG alır, resmi yeniden çizip en çok 600 piksellik PNG olarak
  saklar; okunamayan dosya `422` (`INVALID_LOGO`) döner. `DELETE` logoyu kaldırır. İkisi de
  `company.logo` anahtarıyla denetim kaydına yazılır.
- `GET /company` (oturum açmış herkes) firma adını ve `logoVersion` değerini, `GET /company/logo.png`
  logoyu döner. Logo bir gün önbellekte kaldığı için adresine `?v=<logoVersion>` eklenir.

## Bilinen sınırlar

- SSE bağlantıları sunucu örneği başına tutulur. Birden çok örnekte istemci yalnızca bağlı olduğu
  örnekte oluşan bildirimleri canlı alır; bildirim merkezi listesi her zaman eksiksizdir. Ortak
  yayın (ör. PostgreSQL `LISTEN/NOTIFY`) ölçeklendirme gerektiğinde eklenecek.
- Web istemcileri push değil SSE kullanır (`WEB` cihazlarına push kuyruğa alınmaz).
