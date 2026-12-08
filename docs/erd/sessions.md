# Oturumlar

Migration: `backend/src/main/resources/db/migration/V4__refresh_token.sql` · Modül: `identity`

Access token 15 dakika geçerli bir RS256 JWT'dir ve veritabanında tutulmaz. Refresh token 256 bitlik
rastgele bir değerdir; veritabanında yalnızca SHA-256 özeti saklanır.

```mermaid
erDiagram
    app_user ||--o{ refresh_token : "oturumlar"
    app_user ||--o{ user_device : "cihazlar"
    user_device |o--o{ refresh_token : "cihaz"

    refresh_token {
        uuid id PK
        uuid user_id FK
        uuid family_id
        varchar token_hash UK "SHA-256, 64 hex"
        uuid device_id FK
        timestamptz expires_at
        timestamptz revoked_at
        uuid replaced_by
        timestamptz created_at
    }
    user_device {
        uuid id PK
        uuid user_id FK
        varchar platform
        varchar push_token UK
        varchar app_version
        timestamptz last_seen_at
        timestamptz created_at
    }
```

## Kurallar

| Tablo | Alan | İzin verilen değerler |
| --- | --- | --- |
| user_device | platform | `IOS`, `ANDROID`, `WEB` |

- Her girişte yeni bir aile (`family_id`) açılır. Refresh, sunulan token'ı iptal eder
  (`revoked_at`, `replaced_by`) ve aynı ailede 14 gün geçerli yeni bir token üretir.
- İptal edilmiş bir token tekrar gelirse çalınmış sayılır ve ailenin tamamı iptal edilir. Kullanıcının
  diğer cihazlardaki oturumları etkilenmez.
- Çıkış yalnızca o ailenin token'larını, şifre değişikliği kullanıcının tüm token'larını iptal eder.
- Süresi dolan token'lar her gece 03:15'te (UTC) silinir.
- `user_device` push bildirimleri içindir; cihaz kaydı `POST /me/devices` ile yapılır
  (bkz. [notifications.md](notifications.md)).
