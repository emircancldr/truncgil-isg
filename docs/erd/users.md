# Kullanıcı ve yetki

Migration: `V3__users.sql`, `V4__refresh_token.sql` (`locked_until`), `V5__import_job.sql`, `R__seed_roles.sql` · Modül: `user`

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
- `kvkk_consent_at`: ilk girişte gösterilen aydınlatma metninin onay zamanı (Uygulama Planı 13.4).
  `GET /me` boşken `kvkkConsentRequired: true` döner; `POST /me/kvkk-consent` onayı kaydeder,
  tekrarı ilk zamanı değiştirmez.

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

## Toplu içe aktarma

```mermaid
erDiagram
    app_user ||--o{ import_job : "başlatır"
    import_job {
        uuid id PK
        varchar type
        varchar status
        varchar file_name
        int total_rows
        int success_rows
        int error_rows
        text error_report "CSV"
        uuid created_by FK
        timestamptz created_at
        timestamptz completed_at
    }
```

- Dosya istek sırasında işlenir; Excel (.xlsx, .xls) veya CSV (`;` ya da `,`, UTF-8 ya da Windows-1254) olabilir.
- Sütunlar: **Sicil No**, **Ad Soyad** (zorunlu), E-posta, Telefon, Unvan, Birim Kodu, Birim Rolü
  (`Personel` veya `Sorumlu`). Başlıklarda büyük/küçük harf, boşluk ve Türkçe karakter fark etmez.
- Yeni sicil numarası kullanıcı olarak açılır, `EMPLOYEE` rolünü ve istekteki ilk şifreyi alır; ilk girişte
  şifre değiştirmek zorunludur. Var olan sicil numarasının bilgileri güncellenir, şifresine dokunulmaz.
- İlk şifre istek gövdesinde gider, adreste değil; dosyada yeni kişi yoksa gerekmez.
- `POST /admin/users/import/preview` aynı kontrolleri yapar ama hiçbir şey kaydetmez.
- Hatalı satırlar atlanır ve `error_report` alanına yazılır; `GET /admin/users/import/{id}/errors.csv`
  ile indirilir. Planda dosyaların nesne deposunda tutulması öngörülüyordu (`file_key`); medya altyapısı
  Gün 6'da geldiğinde rapor oraya taşınabilir.
- Bir dosyada en fazla 5000 satır, 5 MB olabilir. Örnek dosya: `docs/samples/personel-ornek.csv`.
