# Kullanıcı ve yetki

Migration: `V3__users.sql`, `V4__refresh_token.sql` (`locked_until`), `R__seed_roles.sql` · Modül: `user`

Sistem rolleri (`EMPLOYEE`, `OHS_SPECIALIST` vb.) `user_role` üzerinden doğrudan atanır. Birim
rolleri (birim sorumlusu, birim personeli) `unit_member.member_role` alanından gelir ve yalnızca
o birimin kayıtlarını kapsar. Roller izin setleridir; yeni rol tanımlamak kod değişikliği gerektirmez.

```mermaid
erDiagram
    unit ||--o{ unit_member : "üyeler"
    app_user ||--o{ unit_member : "üyelikler"
    app_user ||--o{ user_role : "roller"
    role ||--o{ user_role : "atamalar"
    role ||--o{ role_permission : "izinler"
    permission ||--o{ role_permission : "roller"

    app_user {
        uuid id PK
        varchar employee_no UK
        varchar full_name
        varchar email UK "büyük/küçük harf duyarsız"
        varchar phone
        varchar job_title
        varchar password_hash
        varchar status
        boolean must_change_password
        smallint failed_login_count
        timestamptz last_login_at
        timestamptz locked_until
        timestamptz kvkk_consent_at
    }
    role {
        uuid id PK
        varchar code UK
        varchar name
        boolean is_system
    }
    permission {
        uuid id PK
        varchar code UK
        varchar description
    }
    role_permission {
        uuid role_id PK, FK
        uuid permission_id PK, FK
    }
    user_role {
        uuid user_id PK, FK
        uuid role_id PK, FK
        uuid granted_by FK
        timestamptz granted_at
    }
    unit_member {
        uuid unit_id PK, FK
        uuid user_id PK, FK
        varchar member_role
        varchar title
        timestamptz created_at
    }
```

## Kurallar

| Tablo | Alan | İzin verilen değerler |
| --- | --- | --- |
| app_user | status | `ACTIVE`, `LOCKED`, `INACTIVE` |
| unit_member | member_role | `MANAGER`, `STAFF` |

- `app_user`, `role`: ortak denetim alanları ve `version` (iyimser kilitleme) vardır.
- `unit_member.unit_id`, `organization` modülündeki `unit` tablosuna yabancı anahtarla bağlıdır;
  kodda modül sınırını korumak için yalnızca kimlik (UUID) olarak tutulur.
- Kullanıcılar silinmez; `status = 'INACTIVE'` ile pasife alınır.
- `locked_until`: beş hatalı girişten sonra 15 dakika ileriye ayarlanır; süre dolunca hesap kendiliğinden
  açılır. `status = 'LOCKED'` ise yöneticinin kalıcı kilididir.

## Roller ve izinler

`R__seed_roles.sql` tekrarlanabilir migration'dır; dosya değişince yeniden çalışır. Sistem rollerinin
izinleri bu listeyle birebir eşitlenir, yöneticinin eklediği rollere dokunulmaz.

| Rol | Ad | İzinler (hepsinde `report.create`, `report.read.own` var) |
| --- | --- | --- |
| `EMPLOYEE` | Çalışan | – |
| `UNIT_STAFF` | Birim personeli | `workorder.read.own`, `workorder.work` |
| `UNIT_MANAGER` | Birim sorumlusu | `workorder.read.unit`, `workorder.work`, `workorder.assign`, `analytics.read.unit` |
| `OHS_SPECIALIST` | İSG uzmanı | `report.review`, `workorder.verify`, `workorder.read.all`, `analytics.read.all` |
| `EXECUTIVE` | Üst yönetim | `workorder.read.all`, `analytics.read.all` |
| `SYSTEM_ADMIN` | Sistem yöneticisi | `admin.users`, `admin.roles`, `admin.organization`, `admin.settings`, `audit.read` |

`UNIT_MANAGER` ve `UNIT_STAFF` kullanıcıya doğrudan atanmaz; `unit_member.member_role` değeri
`MANAGER` veya `STAFF` olan kullanıcı bu rolün izinlerini alır.
