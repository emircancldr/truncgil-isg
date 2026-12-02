# Kullanıcı ve yetki

Migration: `backend/src/main/resources/db/migration/V3__users.sql` · Modül: `user`

Sistem rolleri (`EMPLOYEE`, `HSE_SPECIALIST` vb.) `user_role` üzerinden doğrudan atanır. Birim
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
