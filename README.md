# Trunçgil İSG Raporlama Sistemi

Üretim tesislerinde sahadaki tehlikelerin web, iOS ve Android üzerinden bildirilmesini; İSG uzmanı
değerlendirmesini, iş emri ve termin takibini, bildirim merkezini ve raporlamayı tek platformda
toplayan sistem. Ayrıntılar: [implementation_plan.md](implementation_plan.md)

## Klasörler

| Klasör | İçerik |
| --- | --- |
| `backend/` | Spring Boot API (Java 25, Spring Modulith) |
| `web/` | Next.js web paneli ve PWA |
| `mobile/` | React Native (Expo) uygulaması: iOS ve Android |
| `packages/` | OpenAPI'den üretilen ortak API istemcisi |
| `infra/` | Docker Compose, Caddy, Prometheus, Grafana, yedekleme betikleri |
| `docs/adr/` | Mimari karar kayıtları |
| `docs/api/` | OpenAPI sözleşmesi |
| `docs/erd/` | Veri modeli |

## Gereksinimler

- JDK 25
- Docker Desktop (Compose v2, en az 6 GB bellek)
- Node.js 24 LTS (`.nvmrc`; `nvm use`) ve pnpm 11 (`corepack enable pnpm`; sürüm `package.json`'da)

## Yerel çalıştırma

1. Ortam değişkenlerini hazırla ve şifreleri değiştir:

   ```bash
   cp .env.example .env
   ```

   Makinende 5432 portunu kullanan başka bir PostgreSQL varsa `.env` içinde `POSTGRES_PORT=5433` yap.

2. Veritabanı (PostgreSQL 18 + PostGIS) ve nesne deposunu (SeaweedFS) başlat:

   ```bash
   docker compose --env-file .env -f infra/docker-compose.yml up -d
   docker compose --env-file .env -f infra/docker-compose.yml ps   # ikisi de "healthy" olmalı
   ```

3. API'yi başlat (JDK 25 yoksa Gradle otomatik indirir; ayarlar kökteki `.env` dosyasından okunur):

   ```bash
   cd backend
   ./gradlew bootRun
   ```

   İlk çalıştırmada `.env` içindeki `ISG_BOOTSTRAP_ADMIN_PASSWORD` ile `admin` kullanıcısı oluşur;
   ilk girişte şifresini değiştirmesi istenir.

4. Kontrol et:

   | Adres | Beklenen |
   | --- | --- |
   | <http://localhost:8080/actuator/health> | `{"status":"UP"}` |
   | <http://localhost:8080/v3/api-docs> | OpenAPI sözleşmesi |
   | <http://localhost:8080/swagger-ui.html> | API arayüzü |
| <http://localhost:8080/.well-known/jwks.json> | Token imza anahtarı (yalnızca açık anahtar) |

### Web paneli

```bash
pnpm install                          # kök dizinde; web ve packages/api-client kurulur
cp web/.env.example web/.env.local    # API_ORIGIN: API'nin adresi (varsayılan http://localhost:8080)
pnpm dev                              # http://localhost:3000
```

Tarayıcı API'ye doğrudan gitmez: giriş, çıkış ve tüm çağrılar web uygulamasının BFF katmanından
(`/api/auth/*`, `/api/bff/*`) geçer; token'lar httpOnly cookie'de tutulur. Menü ve ekran erişimi
JWT'deki izinlere göre belirlenir (`web/src/features/navigation/menu.ts`). Görsel dil: Liquid Glass
UI ve Trunçgil karanfil logosu. Ayrıntılar: [web/README.md](web/README.md)

**Bildirim formu (PWA):** `/bildirimler/yeni` üç adımdır: tür ve fotoğraf/video, harita üzerinde
konum (GPS, sürüklenebilir pin, QR okutma), açıklama (sesle yazdırma, kategori, ekipman). Harita
tesise kilitlidir: tesis dışındaki GPS konumu pini tesis merkezine koyar ve uyarı gösterir, pin sınır
dışına bırakılamaz, pinin düştüğü bina adı otomatik yazılır, 50 metreden kötü GPS doğruluğunda pinle
düzeltme ipucu çıkar. Bağlantı
yoksa bildirim cihazda saklanır ve bağlantı gelince aynı `Idempotency-Key` ile gönderilir;
"Bildirimlerim" listesinde "Gönderilmeyi bekliyor" olarak görünür. Telefonda "Ana ekrana ekle" ile
uygulama gibi açılır. Basılı QR etiketleri için API'de `QR_BASE_URL=<web adresi>/r` ayarla.

**Telefonda denemek (HTTPS):** kamera, konum ve PWA güvenli bağlantı ister. Aynı ağdaki telefonda:

```bash
# .env:            LAN_HOST=192.168.1.20   S3_PUBLIC_ENDPOINT=https://192.168.1.20:8443
# web/.env.local:  DEV_ORIGINS=192.168.1.20
docker compose --env-file .env -f infra/docker-compose.yml --profile https up -d
cd backend && ./gradlew bootRun        # ayrı terminalde
pnpm dev                               # kök dizinde, ayrı terminalde
```

Telefonda `https://192.168.1.20:8443` aç ve Caddy'nin yerel sertifikası için çıkan uyarıyı bir kez
onayla (ya da `docker compose ... exec caddy cat /data/caddy/pki/authorities/local/root.crt` ile kök
sertifikayı telefona yükle). Web uygulaması ve imzalı yüklemeler aynı adresten geçer.

API sözleşmesi (`docs/api/openapi.yaml`) değiştiğinde ortak istemciyi yeniden üret ve commit'e ekle:

```bash
pnpm generate   # packages/api-client: fonksiyonlar, TanStack Query hook'ları, Zod şemaları
```

### Giriş ve oturum

| Uç nokta | Açıklama |
| --- | --- |
| `POST /api/v1/auth/login` | Sicil no veya e-posta ile giriş; access token (15 dk) ve refresh token (14 gün) döner |
| `POST /api/v1/auth/refresh` | Refresh token'ı yenisiyle değiştirir; kullanılmış token tekrar gelirse oturum kapanır |
| `POST /api/v1/auth/logout` | O oturumu kapatır |
| `POST /api/v1/auth/password` | Şifre değiştirir, tüm oturumları kapatıp yeni token çifti döner |
| `GET /api/v1/me` | Profil, roller, izinler, birim üyelikleri |

Beş hatalı şifre hesabı 15 dakika kilitler; bir adresten dakikada en fazla 10 giriş isteği kabul edilir.

`local` profilinde imza anahtarı verilmezse geçici bir anahtar üretilir ve her yeniden başlatmada
token'lar geçersiz olur. Kalıcı anahtar için:

```bash
mkdir -p infra/secrets
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out infra/secrets/jwt-private.pem
# .env: ISG_JWT_PRIVATE_KEY=/tam/yol/infra/secrets/jwt-private.pem
```

Diğer profillerde anahtar zorunludur; yoksa uygulama başlamaz.

### Yönetim

`/api/v1/admin/**` altındaki uçlar en az bir yönetim izni ister; her uç ayrıca kendi iznini kontrol eder
(`admin.organization`, `admin.users`, `admin.roles`, `admin.settings`, `audit.read`). Kayıt güncellerken `GET` yanıtındaki `ETag` değeri
`If-Match` başlığıyla gönderilir; başlık yoksa `428`, kayıt bu arada değiştiyse `409` döner.

| Uç nokta | Açıklama |
| --- | --- |
| `/api/v1/admin/sites`, `/locations`, `/units`, `/categories`, `/equipment` | Tesis, alan ağacı (GeoJSON alan çizimi), birim, kategori, ekipman |
| `/api/v1/admin/users` | Kullanıcı listeleme, oluşturma (geçici şifre), pasife alma, şifre sıfırlama, rol ve birim atama |
| `/api/v1/admin/users/bulk-assign` | Filtre veya id listesiyle toplu rol ve birim atama |
| `/api/v1/admin/users/import` | Excel/CSV ile personel aktarma, hata raporu, şablon |
| `/api/v1/admin/roles`, `/permissions` | Özel roller (izin setleri); sistem rolleri salt okunur |
| `/api/v1/admin/settings` | Sistem ayarları (push, e-posta, saklama süresi); değişiklikler denetim kaydına yazılır |
| `GET /api/v1/admin/audit-logs` | Denetim kaydı: yönetim işlemleri, başkasının kaydına erişim denemeleri, kişisel veri okumaları |
| `GET /api/v1/qr/{code}` | QR etiketinden alan, ekipman ve harita merkezi (tüm kullanıcılar) |

### Bildirim ve medya

1. `POST /api/v1/attachments/upload-url`: 5 dakika geçerli imzalı yükleme adresi alınır.
2. Dosya bu adrese doğrudan nesne deposuna `PUT` ile gönderilir.
3. `POST /api/v1/attachments/{id}/complete`: sunucu dosyayı doğrular, konum bilgisini siler ve SHA-256
   özetini kaydeder. Küçük resim arka planda üretilir.
4. `POST /api/v1/reports`: `Idempotency-Key` başlığıyla bildirim gönderilir; alan konumdan bulunur.

`GET /api/v1/reports` (İSG uzmanı; filtre ve Türkçe tam metin arama), `GET /api/v1/reports/{id}` ve
`GET /api/v1/me/reports` ile listelenir. Kurallar: [docs/erd/reports.md](docs/erd/reports.md)

### Triyaj ve iş emirleri

İSG uzmanı bildirimi `POST /reports/{id}/review` ile açar; ardından `/reject` (gerekçeyle ret), `/link`
(açık bir iş emrine mükerrer olarak bağlama) veya `/convert` (iş emri açma) komutlarından birini verir.
İş emri `/api/v1/work-orders/{id}/` altındaki `assign`, `return`, `reroute`, `start`, `hold`, `resume`,
`resolve`, `verify`, `reopen` ve `cancel` komutlarıyla ilerler. Tüm komutlar `If-Match` ister.
Triyaj ekranları bekleyen bildirimleri `GET /reports?status=SUBMITTED&status=UNDER_REVIEW&sort=createdAt,asc`
ile, mükerrer bağlanacak açık işleri `GET /work-orders?q=...` ile arar; birimler
`GET /catalog/units`, öncelik terminleri `GET /sla-policies` ucundan gelir. Birim sorumlusu ekibini ve
herkesin elindeki açık iş sayısını `GET /work-orders/teams` ile görür. İşi gören birim, bağlı bildirimi
(fotoğraf ve konum) bildirenin kimliği olmadan okur.
Geçiş tablosu ve kurallar: [docs/erd/work-orders.md](docs/erd/work-orders.md)

### Termin takibi, zaman çizelgesi ve yorumlar

Dakikada bir çalışan görev terminleri izler ve üç kademeli eşikleri `sla_event` tablosuna bir kez yazar;
geciken işler `GET /api/v1/work-orders?overdue=true` ile listelenir. Her bildirim ve iş emrinin
`/timeline` (imleçle sayfalı) ve `/comments` uçları vardır. Ayrıntılar: [docs/erd/activity.md](docs/erd/activity.md)

### Bildirim merkezi ve canlı akış

Olaylar (yeni bildirim, iş emri açıldı/atandı/iade/tamamlandı/geri gönderildi, termin uyarısı, yorum)
ilgili kişilere uygulama içi bildirim olarak düşer; atama gibi işlem gerektirenler push olarak da
gönderilir. `GET /api/v1/me/notifications` (imleçle sayfalı), `/unread-count`, `POST .../{id}/read`,
`.../read-all`; cihaz kaydı `POST /api/v1/me/devices`. Canlı akış (SSE):

```bash
curl -N -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/v1/me/notifications/stream
```

APNs ve FCM anahtarları `.env` içinde boşsa push teslimatları `SKIPPED` olarak kaydedilir, akış
etkilenmez. Kurallar, kanallar ve denetim kaydı: [docs/erd/notifications.md](docs/erd/notifications.md)

### Dashboard, harita, Excel, kapanış formu ve QR etiketleri

İSG uzmanı ve üst yönetim tüm birimleri, birim sorumlusu kendi birimlerini görür:
`GET /api/v1/dashboard/summary` ve `/trends`, `GET /api/v1/map/work-orders` ve `/heatmap` (GeoJSON),
`GET /api/v1/exports/work-orders.xlsx`, `GET /api/v1/work-orders/{id}/closure-form.pdf`. Harita
tesis sınırını `GET /catalog/sites`, çizilmiş alanları `GET /catalog/areas` ucundan alır; tüm
birimleri gören kullanıcılar birim filtresi için `GET /catalog/units` ucunu da okur. Yönetici
`GET /api/v1/admin/qr-labels.pdf?locationIds=…&equipmentIds=…` ile A4 etiket sayfası basar;
`QR_BASE_URL` tanımlıysa QR kodu bağlantı olarak basılır. Metrik tanımları ve sınırlar:
[docs/erd/analytics.md](docs/erd/analytics.md)

### Demo verisi

`demo` profili boş bir veritabanına Gaziantep Üniversitesi Merkez Yerleşkesi'ni yükler: kampüs
sınırı (Teknopark içinde), Tıp Fakültesi Hastanesi ve Turizm Otelcilik MYO ek yerleşkeleri, 39 binanın
dış hattı ve bunların içinde 7 oda (toplam 46 alan), 9 birim, 14 ekipman, 40 kullanıcı, 150 bildirim ve
bunlardan açılan iş emirleri (son 90 güne yayılmış; açık, geciken, kapanmış). Sınırlar ve bina dış
hatları OpenStreetMap'ten alınmıştır (© OpenStreetMap katkıda bulunanlar,
[ODbL](https://www.openstreetmap.org/copyright)); kişiler, bildirimler, ekipmanlar ve odalar kurgusaldır.
Profil, `DEMO` sahası zaten varsa hiçbir şey yapmaz; eski demo verisini yenilemek için yerel
veritabanını sıfırla (`isg` veritabanını silip yeniden oluştur, API açılışta tabloları kurar).

```bash
cd backend
DEMO_PASSWORD='en-az-10-karakter' SPRING_PROFILES_ACTIVE=local,demo ./gradlew bootRun
```

Tüm demo kullanıcılarının şifresi `DEMO_PASSWORD` değeridir. Giriş adları: `isg1`–`isg3` (İSG uzmanı),
`yonetim1`, `yonetim2` (üst yönetim), `sorumlu.elk`, `sorumlu.mek` … (birim sorumlusu),
`personel.elk1` … (bakım personeli), `calisan01`–`calisan08` (çalışan). Gerçek kurulumda kullanma.

### İzleme

API, `METRICS_TOKEN` tanımlıysa `/actuator/prometheus` ucunu bu token ile açar. Prometheus ve Grafana
`monitoring` profiliyle başlar ve bilgisayarda çalışan API'yi izler:

```bash
docker compose --env-file .env -f infra/docker-compose.yml --profile monitoring up -d
```

Grafana <http://localhost:3001> (kullanıcı `admin`, şifre `GRAFANA_ADMIN_PASSWORD`), Prometheus
<http://localhost:9090>. "Trunçgil İSG · API" panosu istek hızı, 5xx oranı, p50/p95 yanıt süresi,
JVM, bağlantı havuzu, açık ve geciken iş emirleri ile bildirim gönderimlerini gösterir. Alarm
kuralları (Uygulama Planı 14.3): `infra/prometheus/alerts.yml`.

**Bruno:** `docs/api/bruno` klasörünü Bruno'da aç ve `local` ortamını seç. `password`, `newPassword` ve
`initialPassword` değerlerini gir. Önce `auth`, sonra `admin`, `reports` ve `workflow` klasörlerindeki
istekleri sırayla çalıştır. `workflow` klasörü bir bildirimi açılıştan kapanışa kadar yürütür,
`notifications` klasörü ardından bildirim merkezini ve cihaz kaydını gösterir;
`activity` klasörünü `workflow/05` ile `06` arasında çalıştırırsan iş emri gecikmeye düşer ve zaman
çizelgesinde termin eşikleri görünür. `analytics` klasörü `workflow` sonrasında dashboard, harita,
Excel ve kapanış formunu indirir.

### Testler

```bash
cd backend
./gradlew test        # birim, mimari ve (Docker açıksa) Testcontainers testleri
./gradlew bootTestRun # API'yi geçici PostGIS ve SeaweedFS konteynerleriyle başlatır, compose gerekmez
```

Testcontainers testleri Docker çalışmıyorsa atlanır; CI'da her zaman çalışır.

`docs/api/openapi.yaml` dondurulmuş API sözleşmesidir; `OpenApiContractTest` çalışan API'nin
sözleşmesini bu dosyayla karşılaştırır ve fark varsa test kırılır. API'yi bilerek değiştirdiysen
dosyayı yeniden üret ve farkı commit'e ekle:

```bash
OPENAPI_UPDATE=true ./gradlew test --tests '*OpenApiContractTest'
```

## Mimari kararlar

- [ADR-0001: Modüler monolit](docs/adr/0001-modular-monolith.md)
- [ADR-0002: Web oturumu BFF ile, arayüz Liquid Glass ile](docs/adr/0002-web-bff-and-liquid-glass.md)

## Veri modeli

- [Organizasyon](docs/erd/organization.md)
- [Kullanıcı ve yetki](docs/erd/users.md)
- [Oturumlar](docs/erd/sessions.md)
- [Bildirimler ve ekler](docs/erd/reports.md)
- [İş emirleri](docs/erd/work-orders.md)
- [Termin takibi, zaman çizelgesi ve yorumlar](docs/erd/activity.md)
- [Bildirim merkezi, denetim kaydı ve sistem ayarları](docs/erd/notifications.md)
- [Dashboard, harita, dışa aktarım ve kapanış formu](docs/erd/analytics.md)
