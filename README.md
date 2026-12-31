<!-- markdownlint-disable MD033 MD041 -->
<p align="center">
  <img src="web/src/app/icon.svg" width="88" alt="Trunçgil karanfil amblemi">
</p>

<h1 align="center">Trunçgil İSG Raporlama Sistemi</h1>

<p align="center">
  <b>Sahadaki tehlikeyi fotoğraf ve konumla bildir, iş emrini termine kadar izle, kapanışı kanıtla.</b><br>
  İş sağlığı ve güvenliği bildirimlerini, değerlendirmeyi, onarımı ve raporlamayı tek platformda toplar.
</p>

<p align="center">
  <img alt="Java 25" src="https://img.shields.io/badge/Java-25-E31E24?style=flat-square&logo=openjdk&logoColor=white">
  <img alt="Spring Boot 4" src="https://img.shields.io/badge/Spring%20Boot-4.2-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white">
  <img alt="PostgreSQL ve PostGIS" src="https://img.shields.io/badge/PostgreSQL%2018-PostGIS-336791?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="MapLibre" src="https://img.shields.io/badge/Harita-MapLibre%20GL-F47230?style=flat-square&logo=maplibre&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-çevrimdışı%20bildirim-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
</p>

<p align="center">
  <a href="#-ekranlar">Ekranlar</a> ·
  <a href="#-nasıl-çalışır">Nasıl çalışır</a> ·
  <a href="#-mimari">Mimari</a> ·
  <a href="#-yol-haritası">Yol haritası</a> ·
  <a href="#-hızlı-başlangıç">Hızlı başlangıç</a> ·
  <a href="#-geliştirici-rehberi">Geliştirici rehberi</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-dark.jpg">
  <img alt="Dashboard: açık ve geciken işler, müdahale ve çözüm süreleri, eğilim grafiği, birim, alan ve kategori dağılımları" src="docs/screenshots/dashboard-light.jpg">
</picture>

## ✨ Bir bakışta

|                                  | Ne sağlar                                                                                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 📸 **Hızlı bildirim**            | Çalışan tehlikeyi telefondan fotoğraf, video, sesle yazdırılan açıklama ve harita konumuyla bildirir. QR etiketi okutunca alan ve ekipman kendiliğinden dolar. İnternet yoksa bildirim cihazda bekler, bağlantı gelince gider. |
| 🦺 **İSG triyajı**               | Bildirimler bekleme süresine göre sıralanır. İSG uzmanı reddeder, açık bir işe bağlar ya da önceliği ve sorumlu birimi seçerek iş emrine dönüştürür. Terminler otomatik hesaplanır.                                            |
| 🔧 **Takipli onarım**            | Birim sorumlusu işi personele atar. Personel başlatır, gerekirse nedenini seçerek bekletir, "sonra" fotoğrafıyla tamamlar. İSG önce ve sonra fotoğraflarını yan yana görerek doğrular.                                         |
| ⏰ **Termin ve eskalasyon**      | Süresi yaklaşan ve geçen işler üç kademede üst kademeye bildirilir. Her adım zaman çizelgesine yazılır, kim, ne zaman, ne yaptı görünür.                                                                                       |
| 🗺️ **Harita ve dashboard**       | Açık işler kampüs haritasında durum ve önceliğe göre renklenir, bildirim yoğunluğu ısı katmanıyla görünür. Dashboard müdahale ve çözüm sürelerini, termine uyumu ve dağılımları gösterir.                                      |
| 📄 **Kanıtlanabilir çıktılar**   | Filtreli listeler Excel olarak, her iş emri önce ve sonra fotoğrafları, zaman çizelgesi ve onaylarıyla PDF kapanış formu olarak iner.                                                                                          |
| 🔐 **Güvenli ve denetlenebilir** | Rol ve birim bazlı yetki, httpOnly oturum çerezleri, kilitlenen hesaplar, kişisel veri okumalarının denetim kaydı ve KVKK onayı.                                                                                               |

**Rakamlarla (gün 15):** 13 iş modülü · 108 API işlemi · 561 backend testi · 151 web testi · OpenStreetMap'ten alınmış 39 binalık gerçek kampüs.

## 📱 Ekranlar

Demo, Trunçgil'in bulunduğu Gaziantep Teknopark'ı da içine alan **Gaziantep Üniversitesi Merkez Yerleşkesi** üzerinde çalışır. Kampüs sınırı ve bina dış hatları OpenStreetMap'ten alınmıştır. Kişiler, bildirimler ve ekipmanlar kurgusaldır.

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/heatmap-dark.jpg">
        <img alt="İş emri haritası ve bildirim yoğunluğu katmanı" src="docs/screenshots/heatmap-light.jpg">
      </picture>
      <br><sub><b>İş emri haritası</b>: renk durumu, büyüklük önceliği gösterir. Kırmızı halka termini geçmiş iştir. Isı katmanı seçilen dönemde bildirimlerin yoğunlaştığı yerleri gösterir.</sub>
    </td>
    <td width="50%">
      <img alt="Haritada seçilen iş emrinin özet kartı" src="docs/screenshots/map-card.jpg">
      <br><sub><b>Pin kartı</b>: bina dış hatları üzerinde işin durumu, önceliği, birimi, termini ve tek tıkla PDF kapanış formu.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img alt="İSG değerlendirme kuyruğu" src="docs/screenshots/isg-queue.jpg">
      <br><sub><b>İSG değerlendirme kuyruğu</b>: bekleme süresine göre sıralı, arama ve filtreli liste.</sub>
    </td>
    <td width="50%">
      <img alt="Bildirim değerlendirme ekranı" src="docs/screenshots/isg-review.jpg">
      <br><sub><b>Triyaj</b>: bildirimin bilgileri ve konumu solda, dönüştür, bağla ve reddet komutları sağda. Birim ve öncelik kategoriden önerilir.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img alt="Birim işleri ve ekip yükü" src="docs/screenshots/unit-work.jpg">
      <br><sub><b>Birim işleri</b>: birim sorumlusu ekibinin iş yükünü görür, atar, yeniden atar ya da gerekçeyle iade eder.</sub>
    </td>
    <td width="50%">
      <img alt="Canlı bildirim merkezi" src="docs/screenshots/notification-center.jpg">
      <br><sub><b>Bildirim merkezi</b>: termin aşımları, atamalar ve yorumlar SSE ile anında düşer.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%" align="center">
      <img alt="Bildirim formu, birinci adım" src="docs/screenshots/report-step1.jpg" width="260">
      <br><sub><b>1. Ne gördünüz?</b> Tür, fotoğraf ve video.</sub>
    </td>
    <td width="33%" align="center">
      <img alt="Bildirim formu, konum adımı" src="docs/screenshots/report-step2.jpg" width="260">
      <br><sub><b>2. Nerede?</b> GPS pini kampüse kilitli, düştüğü bina kendiliğinden yazılır.</sub>
    </td>
    <td width="33%" align="center">
      <img alt="Personelin görev ekranı" src="docs/screenshots/task-mobile.jpg" width="260">
      <br><sub><b>Görev</b>: geçici önlem, bekleme nedeni ve termin sahada, telefonda.</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>Giriş ve ana sayfa</b></summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/login-dark.jpg">
  <img alt="Giriş ekranı" src="docs/screenshots/login-light.jpg">
</picture>

<img alt="Birim sorumlusunun ana sayfası" src="docs/screenshots/home.jpg">

</details>

## 🔄 Nasıl çalışır

```mermaid
flowchart TD
    A(["👷 Çalışan<br/>fotoğraf · konum · QR"]) -->|bildirir| B{"🦺 İSG uzmanı<br/>triyaj"}
    B -->|geçersiz| R["❌ Gerekçeyle ret"]
    B -->|aynı konu| L["🔗 Açık işe bağlanır"]
    B -->|geçerli| W["📋 İş emri<br/>birim · öncelik · termin"]
    W --> M["🧑‍💼 Birim sorumlusu<br/>atar ya da iade eder"]
    M --> P["🔧 Personel<br/>başlatır · bekletir · tamamlar"]
    P -->|"sonra" fotoğrafı| V{"🦺 İSG<br/>doğrulama"}
    V -->|uygun değil| P
    V -->|uygun| C(["✅ Kapandı<br/>bildirene sonuç gider"])
    L -.-> C
    W -. termin yaklaşır / geçer .-> E[["⏰ 3 kademeli eskalasyon"]]

    classDef brand fill:#E31E24,stroke:#B3161B,color:#fff
    classDef warm fill:#F47230,stroke:#C9561C,color:#fff
    classDef done fill:#00A888,stroke:#007F66,color:#fff
    class A,C done
    class B,V brand
    class W,M,P warm
```

<details>
<summary><b>İş emri yaşam döngüsü</b></summary>

```mermaid
stateDiagram-v2
    state "Açık" as OPEN
    state "Atandı" as ASSIGNED
    state "Devam ediyor" as IN_PROGRESS
    state "Beklemede" as ON_HOLD
    state "Tamamlandı" as RESOLVED
    state "Kapandı" as CLOSED
    state "İade edildi" as RETURNED

    [*] --> OPEN : İSG iş emri açar
    OPEN --> ASSIGNED : Sorumlu atar
    OPEN --> RETURNED : Sorumlu iade eder
    ASSIGNED --> RETURNED : Sorumlu iade eder
    RETURNED --> OPEN : İSG yeniden yönlendirir
    ASSIGNED --> IN_PROGRESS : Personel başlatır
    IN_PROGRESS --> ON_HOLD : Beklemeye alınır
    ON_HOLD --> IN_PROGRESS : Devam edilir
    IN_PROGRESS --> RESOLVED : Kanıtla tamamlanır
    RESOLVED --> CLOSED : İSG doğrular
    RESOLVED --> IN_PROGRESS : İSG geri gönderir
    CLOSED --> [*]
```

İptal, kapanmamış her durumdan yalnızca İSG uzmanı tarafından yapılabilir. Her geçiş iyimser kilitlemeyle korunur ve zaman çizelgesine yazılır. Geçiş kuralları: [docs/erd/work-orders.md](docs/erd/work-orders.md)

</details>

<details>
<summary><b>Bildirim yaşam döngüsü</b></summary>

```mermaid
stateDiagram-v2
    state "Yeni" as SUBMITTED
    state "İncelemede" as UNDER_REVIEW
    state "İş emrine dönüştü" as CONVERTED
    state "Mükerrer" as DUPLICATE
    state "Reddedildi" as REJECTED
    state "Kapandı" as CLOSED

    [*] --> SUBMITTED : Çalışan bildirir
    SUBMITTED --> UNDER_REVIEW : İSG kaydı açar
    UNDER_REVIEW --> CONVERTED : İş emri açılır
    UNDER_REVIEW --> DUPLICATE : Açık işe bağlanır
    UNDER_REVIEW --> REJECTED : Gerekçeyle reddedilir
    CONVERTED --> UNDER_REVIEW : İş emri iptal edilir
    CONVERTED --> CLOSED : İş emri kapanır
    DUPLICATE --> CLOSED : İş emri kapanır
    CLOSED --> [*]
    REJECTED --> [*]
```

</details>

### Kim ne yapar

| İşlem                                                           | Çalışan | Birim personeli | Birim sorumlusu | İSG uzmanı | Üst yönetim | Sistem yöneticisi |
| --------------------------------------------------------------- | :-----: | :-------------: | :-------------: | :--------: | :---------: | :---------------: |
| Bildirim oluşturma ve kendi bildirimlerini izleme               |   ✅    |       ✅        |       ✅        |     ✅     |     ✅      |        ✅         |
| Atanan işi başlatma, bekletme, tamamlama                        |         |       ✅        |       ✅        |            |             |                   |
| Birime gelen işi atama, yeniden atama, İSG'ye iade              |         |                 |       ✅        |            |             |                   |
| Bildirim değerlendirme, iş emri açma, öncelik ve termin         |         |                 |                 |     ✅     |             |                   |
| Onarımı doğrulama, geri gönderme, iptal                         |         |                 |                 |     ✅     |             |                   |
| İş emirlerini görüntüleme                                       |         |      Kendi      |     Birimi      |    Tümü    |    Tümü     |                   |
| Dashboard, harita, Excel ve PDF raporlar                        |         |                 |     Birimi      |    Tümü    |    Tümü     |                   |
| Kullanıcı, rol, birim, alan, kategori, ekipman ve ayar yönetimi |         |                 |                 |            |             |        ✅         |
| Denetim kaydını görüntüleme                                     |         |                 |                 |            |             |        ✅         |

## 🏗️ Mimari

```mermaid
flowchart TB
    subgraph clients["İstemciler"]
        PWA["🌐 Web paneli ve PWA<br/>Next.js 16 · React 19 · Liquid Glass"]
        MOB["📱 iOS ve Android<br/>Expo · geliştiriliyor"]
    end

    PWA -->|"httpOnly çerez"| BFF["🔐 BFF katmanı<br/>/api/auth · /api/bff"]
    BFF -->|"JWT"| API
    MOB -->|"JWT"| API

    API["☕ Spring Boot 4 · Java 25 · Spring Modulith<br/><br/>identity · user · organization<br/>report · media · workorder · sla<br/>notification · activity · audit<br/>analytics · settings"]

    API --> PG[("🐘 PostgreSQL 18<br/>PostGIS")]
    API --> S3[("🗄️ SeaweedFS<br/>S3 uyumlu depo")]
    PWA -. "imzalı adresle doğrudan yükleme" .-> S3
    API --> OUT["📣 APNs · FCM · e-posta"]
    MON["📈 Prometheus · Grafana"] -. "metrikler" .-> API

    classDef brand fill:#E31E24,stroke:#B3161B,color:#fff
    classDef warm fill:#F47230,stroke:#C9561C,color:#fff
    classDef core fill:#FFF4EE,stroke:#F47230,color:#2B2A29
    class BFF brand
    class PWA,MOB warm
    class API core
```

| Katman   | Teknoloji                                                                                  | Neden                                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| API      | Java 25, Spring Boot 4, Spring Modulith, JPA, Flyway                                       | Modüller arası sınırlar testle korunur; olaylar aynı işlemde kaydedilir, kaybolmaz ([ADR-0001](docs/adr/0001-modular-monolith.md))  |
| Veri     | PostgreSQL 18, PostGIS, JTS                                                                | Konum, alan ve ısı haritası sorguları veritabanında, Türkçe tam metin arama                                                         |
| Dosya    | SeaweedFS (S3), imzalı yükleme adresleri                                                   | Fotoğraf ve video sunucudan geçmez; konum bilgisi silinir, SHA-256 özeti saklanır                                                   |
| Web      | Next.js 16 (Cache Components), React 19, TanStack Query, MapLibre GL, Terra Draw, Recharts | Anında açılan sayfalar, çevrimdışı bildirim kuyruğu, kampüse kilitli harita ([ADR-0002](docs/adr/0002-web-bff-and-liquid-glass.md)) |
| Sözleşme | OpenAPI 3, orval ile üretilen istemci                                                      | API değişince test kırılır, istemci yeniden üretilir                                                                                |
| İzleme   | Actuator, Prometheus, Grafana, alarm kuralları                                             | İstek hızı, hata oranı, p95, açık ve geciken iş sayıları                                                                            |

## 🗓️ Yol haritası

```mermaid
gantt
    title 30 günlük geliştirme planı
    dateFormat YYYY-MM-DD
    axisFormat %d.%m
    excludes weekends, 2027-01-01
    todayMarker off

    section API
    Altyapı, kimlik, yetki, ana veri          :done, a1, 2026-11-30, 5d
    Bildirim, iş emri, termin, raporlar       :done, a2, 2026-12-07, 3d
    section Web paneli
    PWA formu, İSG ve birim ekranları, harita :done, w1, 2026-12-10, 2d
    Yönetim ekranları, uçtan uca testler      :done, w2, 2026-12-14, 2d
    section Mobil
    Expo uygulaması, push, çevrimdışı kuyruk  :done, m1, 2026-12-16, 8d
    iOS ve Android derlemeleri                :done, m2, 2026-12-28, 2d
    section Sağlamlaştırma
    Yük testi ve hızlandırma                  :active, s1, 2026-12-31, 3d
    Birden çok kopya, yedekleme, uç durumlar  :s2, 2027-01-06, 3d
    section Sürüm
    Sürüm 1.0 ve final demo                   :milestone, v1, 2027-01-11, 0d
```

## 🚀 Hızlı başlangıç

Gereken: Docker Desktop, JDK 25, Node.js 24 ve pnpm 11.

```bash
cp .env.example .env
docker compose --env-file .env -f infra/docker-compose.yml up -d
cd backend && DEMO_PASSWORD='en-az-10-karakter' SPRING_PROFILES_ACTIVE=local,demo ./gradlew bootRun
```

Ayrı bir terminalde, kök dizinde:

```bash
pnpm install
cp web/.env.example web/.env.local
pnpm dev
```

<http://localhost:3000> adresini aç ve bir demo kullanıcısıyla gir. Tüm demo şifreleri `DEMO_PASSWORD` değeridir.

| Kullanıcı                      | Rol             | Ne görür                                                   |
| ------------------------------ | --------------- | ---------------------------------------------------------- |
| `calisan01` … `calisan08`      | Çalışan         | Bildirim formu, kendi bildirimleri                         |
| `isg1` … `isg3`                | İSG uzmanı      | Değerlendirme, doğrulama, tüm harita ve dashboard          |
| `sorumlu.elk`, `sorumlu.mek` … | Birim sorumlusu | Birim işleri, atama, birimiyle sınırlı harita ve dashboard |
| `personel.elk1` …              | Birim personeli | Görevlerim, başlat, beklet, tamamla                        |
| `yonetim1`, `yonetim2`         | Üst yönetim     | Tüm harita, dashboard ve çıktılar                          |

## 🛠️ Geliştirici rehberi

<details>
<summary><b>Klasörler ve gereksinimler</b></summary>

| Klasör              | İçerik                                                          |
| ------------------- | --------------------------------------------------------------- |
| `backend/`          | Spring Boot API (Java 25, Spring Modulith)                      |
| `web/`              | Next.js web paneli ve PWA                                       |
| `mobile/`           | React Native (Expo) uygulaması: iOS ve Android (geliştiriliyor) |
| `packages/`         | OpenAPI'den üretilen ortak API istemcisi                        |
| `infra/`            | Docker Compose, Caddy, Prometheus, Grafana, yedekleme betikleri |
| `docs/adr/`         | Mimari karar kayıtları                                          |
| `docs/api/`         | OpenAPI sözleşmesi ve Bruno istekleri                           |
| `docs/erd/`         | Veri modeli                                                     |
| `docs/screenshots/` | README ekran görüntüleri                                        |

- JDK 25
- Docker Desktop (Compose v2, en az 6 GB bellek)
- Node.js 24 LTS (`.nvmrc`; `nvm use`) ve pnpm 11 (`corepack enable pnpm`; sürüm `package.json`'da)

</details>

<details>
<summary><b>Yerel çalıştırma, adım adım</b></summary>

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

   | Adres                                         | Beklenen                                    |
   | --------------------------------------------- | ------------------------------------------- |
   | <http://localhost:8080/actuator/health>       | `{"status":"UP"}`                           |
   | <http://localhost:8080/v3/api-docs>           | OpenAPI sözleşmesi                          |
   | <http://localhost:8080/swagger-ui.html>       | API arayüzü                                 |
   | <http://localhost:8080/.well-known/jwks.json> | Token imza anahtarı (yalnızca açık anahtar) |

</details>

<details>
<summary><b>Web paneli, bildirim formu ve telefonda deneme</b></summary>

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
düzeltme ipucu çıkar. Bağlantı yoksa bildirim cihazda saklanır ve bağlantı gelince aynı
`Idempotency-Key` ile gönderilir; "Bildirimlerim" listesinde "Gönderilmeyi bekliyor" olarak görünür.
Telefonda "Ana ekrana ekle" ile uygulama gibi açılır. Basılı QR etiketleri için API'de
`QR_BASE_URL=<web adresi>/r` ayarla.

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

</details>

<details>
<summary><b>Giriş ve oturum</b></summary>

| Uç nokta                     | Açıklama                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `POST /api/v1/auth/login`    | Sicil no veya e-posta ile giriş; access token (15 dk) ve refresh token (14 gün) döner |
| `POST /api/v1/auth/refresh`  | Refresh token'ı yenisiyle değiştirir; kullanılmış token tekrar gelirse oturum kapanır |
| `POST /api/v1/auth/logout`   | O oturumu kapatır                                                                     |
| `POST /api/v1/auth/password` | Şifre değiştirir, tüm oturumları kapatıp yeni token çifti döner                       |
| `GET /api/v1/me`             | Profil, roller, izinler, birim üyelikleri (birim kodu ve adıyla)                      |

Beş hatalı şifre hesabı 15 dakika kilitler; bir adresten dakikada en fazla 10 giriş isteği kabul edilir.

`local` profilinde imza anahtarı verilmezse geçici bir anahtar üretilir ve her yeniden başlatmada
token'lar geçersiz olur. Kalıcı anahtar için:

```bash
mkdir -p infra/secrets
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out infra/secrets/jwt-private.pem
# .env: ISG_JWT_PRIVATE_KEY=/tam/yol/infra/secrets/jwt-private.pem
```

Diğer profillerde anahtar zorunludur; yoksa uygulama başlamaz.

</details>

<details>
<summary><b>Yönetim uçları</b></summary>

`/api/v1/admin/**` altındaki uçlar en az bir yönetim izni ister; her uç ayrıca kendi iznini kontrol eder
(`admin.organization`, `admin.users`, `admin.roles`, `admin.settings`, `audit.read`). Kayıt güncellerken
`GET` yanıtındaki `ETag` değeri `If-Match` başlığıyla gönderilir; başlık yoksa `428`, kayıt bu arada
değiştiyse `409` döner.

| Uç nokta                                                                               | Açıklama                                                                                                           |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `/api/v1/admin/sites`, `/locations`, `/units`, `/categories`, `/equipment`             | Tesis, alan ağacı (GeoJSON alan çizimi), birim, kategori, ekipman; pasife alma ve geri etkinleştirme               |
| `/api/v1/admin/users`                                                                  | Kullanıcı listeleme, oluşturma (geçici şifre), pasife alma, şifre sıfırlama, rol ve birim atama                    |
| `/api/v1/admin/users/bulk-assign`                                                      | Filtre veya id listesiyle toplu rol ve birim atama                                                                 |
| `/api/v1/admin/users/import`                                                           | Excel/CSV ile personel aktarma, önizleme, hata raporu, şablon                                                      |
| `/api/v1/admin/roles`, `/permissions`                                                  | Özel roller (izin setleri); sistem rolleri salt okunur                                                             |
| `/api/v1/admin/settings`                                                               | Sistem ayarları (firma adı, push, e-posta, saklama süresi); değişiklikler denetim kaydına yazılır                  |
| `GET /api/v1/company`, `/company/logo.png`, `PUT`, `DELETE /api/v1/admin/company/logo` | Firma adı ve logosu; menüde ve kapanış formunda görünür                                                            |
| `/api/v1/admin/sla-policies`                                                           | Önceliklerin müdahale ve çözüm süreleri; değişiklik açık işlerin terminini değiştirmez                             |
| `GET /api/v1/admin/audit-logs`                                                         | Denetim kaydı: yönetim işlemleri, başkasının kaydına erişim denemeleri, kişisel veri okumaları                     |
| `GET /api/v1/qr/{code}`                                                                | QR etiketinden alan, ekipman ve harita merkezi (tüm kullanıcılar)                                                  |

</details>

<details>
<summary><b>Bildirim ve medya</b></summary>

1. `POST /api/v1/attachments/upload-url`: 5 dakika geçerli imzalı yükleme adresi alınır.
2. Dosya bu adrese doğrudan nesne deposuna `PUT` ile gönderilir.
3. `POST /api/v1/attachments/{id}/complete`: sunucu dosyayı doğrular, konum bilgisini siler ve SHA-256
   özetini kaydeder. Küçük resim arka planda üretilir.
4. `POST /api/v1/reports`: `Idempotency-Key` başlığıyla bildirim gönderilir; alan konumdan bulunur.

`GET /api/v1/reports` (İSG uzmanı; filtre ve Türkçe tam metin arama), `GET /api/v1/reports/{id}` ve
`GET /api/v1/me/reports` ile listelenir. Kurallar: [docs/erd/reports.md](docs/erd/reports.md)

</details>

<details>
<summary><b>Triyaj ve iş emirleri</b></summary>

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

</details>

<details>
<summary><b>Termin takibi, zaman çizelgesi ve yorumlar</b></summary>

Dakikada bir çalışan görev terminleri izler ve üç kademeli eşikleri `sla_event` tablosuna bir kez yazar;
geciken işler `GET /api/v1/work-orders?overdue=true` ile listelenir. Her bildirim ve iş emrinin
`/timeline` (imleçle sayfalı) ve `/comments` uçları vardır. Ayrıntılar: [docs/erd/activity.md](docs/erd/activity.md)

</details>

<details>
<summary><b>Bildirim merkezi ve canlı akış</b></summary>

Olaylar (yeni bildirim, iş emri açıldı/atandı/iade/tamamlandı/geri gönderildi, termin uyarısı, yorum)
ilgili kişilere uygulama içi bildirim olarak düşer; atama gibi işlem gerektirenler push olarak da
gönderilir. `GET /api/v1/me/notifications` (imleçle sayfalı), `/unread-count`, `POST .../{id}/read`,
`.../read-all`; cihaz kaydı `POST /api/v1/me/devices`. Canlı akış (SSE):

```bash
curl -N -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/v1/me/notifications/stream
```

APNs ve FCM anahtarları `.env` içinde boşsa push teslimatları `SKIPPED` olarak kaydedilir, akış
etkilenmez. Kurallar, kanallar ve denetim kaydı: [docs/erd/notifications.md](docs/erd/notifications.md)

</details>

<details>
<summary><b>Dashboard, harita, Excel, kapanış formu ve QR etiketleri</b></summary>

İSG uzmanı ve üst yönetim tüm birimleri, birim sorumlusu kendi birimlerini görür:
`GET /api/v1/dashboard/summary` ve `/trends`, `GET /api/v1/map/work-orders` ve `/heatmap` (GeoJSON),
`GET /api/v1/exports/work-orders.xlsx`, `GET /api/v1/work-orders/{id}/closure-form.pdf`. Harita
tesis sınırını `GET /catalog/sites`, çizilmiş alanları `GET /catalog/areas` ucundan alır; tüm
birimleri gören kullanıcılar birim filtresi için `GET /catalog/units` ucunu da okur, birim sorumlusu
kendi birimlerini `/me` yanıtından alır. Web panelinde Excel dashboard'un dönem ve birim seçimiyle,
PDF kapanış formu doğrulama ve görev ekranlarından ve harita kartından iner. Yönetici
`GET /api/v1/admin/qr-labels.pdf?locationIds=…&equipmentIds=…` ile A4 etiket sayfası basar;
`QR_BASE_URL` tanımlıysa QR kodu bağlantı olarak basılır. Metrik tanımları ve sınırlar:
[docs/erd/analytics.md](docs/erd/analytics.md)

</details>

<details>
<summary><b>Demo verisi</b></summary>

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

</details>

<details>
<summary><b>İzleme ve Bruno</b></summary>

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

</details>

<details>
<summary><b>Docker imajlarıyla çalıştırma</b></summary>

API ([backend/Dockerfile](backend/Dockerfile)) ve web paneli ([web/Dockerfile](web/Dockerfile)) için
imajlar vardır. Compose dosyasının `app` profili ikisini veritabanı ve depolamayla birlikte başlatır;
JDK, Node.js ya da pnpm gerekmez. Kök dizinde:

```bash
docker compose --env-file .env -f infra/docker-compose.yml --profile app up -d --build --wait
```

Panel <http://localhost:3000> adresinde açılır. Demo verisi için `.env` içinde
`SPRING_PROFILES_ACTIVE=local,demo` ve `DEMO_PASSWORD` ver. `--build` imajları yerelde derler;
onu kaldırırsan `main` dalından GitHub Container Registry'ye gönderilen son imajlar
(`ghcr.io/emircancldr/truncgil-isg-api` ve `-web`) kullanılır. Bağlantı noktaları `API_PORT`,
`WEB_PORT`, `POSTGRES_PORT` ve `S3_PORT` ile değiştirilebilir; geliştirme sunucuları açıkken
`--profile app` çakışmasın diye bunları kullan.

</details>

<details>
<summary><b>Mobil uygulama</b></summary>

`mobile/` Expo SDK 58 ile yazılır ve API istemcisini web paneliyle paylaşır (`packages/api-client`).
Şu an hazır olanlar:

- giriş, ilk girişte şifre değiştirme, KVKK onayı ve role göre sekmeler
- üç adımlı bildirim formu: fotoğraf, video, haritada konum, Türkçe sesle yazma
- QR ile bildirim: alan veya ekipman etiketi okutulunca yer ve ekipman forma dolar
- Bildirimlerim: kaydırdıkça yüklenen liste, durum, zaman çizelgesi ve kapanış fotoğrafları
- bildirim merkezi: sekme çubuğunda okunmamış sayısı; iş emri bildirimleri birim personeline görevi,
  İSG uzmanına doğrulama ekranını açar
- Görevlerim: aktif ve tamamlanan işler; işe başlama, nedenle bekletme, devam etme, onarım sonrası
  fotoğraf ve notla tamamlama
- Birim işleri: birim sorumlusu için durum sekmeleri, personelin iş yüküne bakarak atama ve gerekçeyle
  İSG'ye iade
- Değerlendirme: İSG uzmanı için bekleyen bildirimler; incelemeye alma, birim ve öncelik önerisiyle
  iş emrine dönüştürme, açık bir işe bağlama ya da gerekçeyle reddetme
- Doğrulama: tamamlanan onarımda önce ve sonra fotoğrafları; doğrulayıp kapatma ya da gerekçeyle geri
  gönderme
- Harita: İSG uzmanı için açık işler tesis haritasında (renk durumu, büyüklük önceliği, kırmızı halka
  gecikmeyi gösterir); iğneye dokununca yüzen cam özet kartı
- yorumlar: bildirim ve görev geçmişinin altından yorum yazılır
- kayıt başkası tarafından değiştirildiyse (409) kullanıcı uyarılır ve güncel hâl yüklenir
- çevrimdışı kuyruk: bildirim önce telefonda (SQLite) ekleriyle saklanır; bağlantı dönünce ya da
  uygulama öne gelince aynı `Idempotency-Key` ile gönderilir, bekleyenler listede görünür
- push bildirimleri: giriş yapınca izin sorulur ve telefon sunucuya kaydedilir, çıkışta kayıt
  silinir; bildirime dokununca ilgili bildirim ya da görev açılır ve okundu sayılır

Kuyruk, bağlantı uygulama açıkken koparsa çalışır. Uygulama bağlantı yokken açılırsa "sunucuya
ulaşılamıyor" ekranı görünür.

Sesle yazma ve push bildirimleri Expo Go'da çalışmaz, geliştirme derlemesi ister. Haritalar anahtar
istemez: iOS'ta Apple Haritalar, Android'de web paneliyle aynı MapLibre ve OpenFreeMap kullanılır.
Android'de pin haritaya dokunarak yerleştirilir, sürükleme yoktur.

Görsel dil web ile aynıdır: kartlar, düğmeler ve alanlar ortak `Glass` bileşeniyle çizilir. iOS 26'da
sistemin kendi Liquid Glass'ı, Android'de yarı saydam yüzey görünür
([ADR-0003](docs/adr/0003-mobile-liquid-glass.md)).

API açıkken:

```bash
cp mobile/.env.example mobile/.env.local   # API adresi: simülatör, emülatör ve telefon için farklı
pnpm install
cd mobile && pnpm start --go               # i: iOS simülatörü, a: Android emülatörü
```

**Gerçek Android telefonda uçak modu denemesi:** telefon ve bilgisayar aynı Wi-Fi'da olmalıdır.
`mobile/.env.local` içinde `EXPO_PUBLIC_API_URL=http://<bilgisayarın ağ adresi>:8080`, API
başlatılırken de fotoğraf yüklemeleri için `S3_PUBLIC_ENDPOINT=http://<bilgisayarın ağ adresi>:8333`
verilir. API'ye USB yönlendirmesiyle (`adb reverse`) bağlanılırsa uçak modu bağlantıyı kesmez.
Xiaomi telefonlarda bilgisayardan kurulum için geliştirici seçeneklerinde "USB üzerinden yükle" de
açık olmalıdır.

**Push bildirimleri:** Android için Firebase projesine `com.truncgil.isg` uygulaması eklenir ve
`google-services.json` `mobile/` klasörüne konur (git'e girmez; EAS derlemelerinde
`GOOGLE_SERVICES_JSON` dosya değişkeni). API, hizmet hesabı anahtarının yoluyla
(`FCM_SERVICE_ACCOUNT`) başlatılır. iPhone'a gerçek bildirim için Apple Developer hesabı ve `APNS_*`
değişkenleri gerekir; hesap yokken iOS simülatöründe, API'nin gönderdiği biçimde bir dosyayla denenir:

```bash
# deneme.apns: {"aps":{"alert":{"title":"Deneme","body":"Görev atandı"}},
#               "body":{"notificationType":"WORK_ORDER_ASSIGNED","workOrderId":"<iş emri kimliği>"}}
xcrun simctl push booted com.truncgil.isg deneme.apns
```

Yenileme anahtarı telefonun güvenli deposunda (Keychain / Keystore) tutulur, erişim anahtarı yalnızca
bellektedir. `pnpm ios` ve `pnpm android` geliştirme derlemesi üretir.

</details>

<details>
<summary><b>Telefona test derlemesi kurma (Android APK, iPhone)</b></summary>

Test derlemesi mağazada değildir. Sürüm numarası uygulamada **Profil → Hakkında** ekranında görünür;
mobil, web ve API aynı numarayı taşır.

Canlı sunucu olana kadar test derlemeleri aynı Wi-Fi'daki bir bilgisayarda çalışan API'ye bağlanır.
API adresi derlenirken uygulamaya gömülür; bu yüzden bilgisayarın ağ adresi değişirse yeniden
derlemek gerekir (modemden sabit adres vermek bunu önler). API'yi telefona açık başlat:

```bash
cd backend && S3_PUBLIC_ENDPOINT=http://<bilgisayarın ağ adresi>:8333 DEMO_PASSWORD='en-az-10-karakter' SPRING_PROFILES_ACTIVE=local,demo ./gradlew bootRun
```

**Android: hazır APK'yı kurma**

1. Telefonda [GitHub Releases](https://github.com/emircancldr/truncgil-isg/releases) sayfasından
   `.apk` dosyasını indir ve aç.
2. Tarayıcı için "Bilinmeyen uygulamaları yükle" iznini ver; Play Protect uyarısında "Yine de yükle"
   seçilir (uygulama Play Store'da olmadığı için çıkar).
3. Uygulamayı aç, bir demo kullanıcısıyla gir.

**Android: APK üretme (EAS)**

Profiller [mobile/eas.json](mobile/eas.json) dosyasındadır: `development` (simülatör), `preview` (iç
dağıtım, Android'de APK) ve `production` (mağaza). Expo projesinin `preview` ortamında iki değişken
tanımlı olmalıdır: `EXPO_PUBLIC_API_URL` (API adresi) ve `GOOGLE_SERVICES_JSON` (Firebase dosyası,
gizli dosya değişkeni).

```bash
cd mobile
npx eas-cli@28.5.0 env:list --environment preview
npx eas-cli@28.5.0 build -p android --profile preview
```

Adres `http://` ile başlıyorsa [mobile/app.config.js](mobile/app.config.js) Android'de düz HTTP'ye izin
verir; `https://` adresinde izin kapalı kalır.

**iPhone: Xcode ile kurma**

Apple Developer hesabı ve Xcode gerekir; `ios/` klasörü depoda yoktur, Expo üretir. Önce
`mobile/.env.local` içinde `EXPO_PUBLIC_API_URL=http://<bilgisayarın ağ adresi>:8080` yazılır.

```bash
cd mobile && npx expo prebuild -p ios && xed ios
```

1. Xcode'da **Signing & Capabilities** altında kendi ekibini seç.
2. **Product → Scheme → Edit Scheme → Run → Build Configuration: Release** (Debug, Metro
   sunucusunu arar).
3. Telefonu kabloyla bağla, üstte cihaz olarak seç ve ▶︎ ile kur. Telefonda **Geliştirici Modu** açık
   olmalı; ilk açılışta "yerel ağ" izni verilmelidir, yoksa uygulama API'ye ulaşamaz.

Adres değişince `.env.local` güncellenip ▶︎ ile yeniden kurulur. Xcode'un "Update to recommended
settings" önerisi uygulanmaz: `ios/` bir sonraki `prebuild`'de yeniden üretilir.

</details>

<details>
<summary><b>Testler ve API sözleşmesi</b></summary>

```bash
cd backend
./gradlew test        # birim, mimari ve (Docker açıksa) Testcontainers testleri
./gradlew bootTestRun # API'yi geçici PostGIS ve SeaweedFS konteynerleriyle başlatır, compose gerekmez
```

Testcontainers testleri Docker çalışmıyorsa atlanır; CI'da her zaman çalışır. Web ve mobil için
kök dizinde `pnpm test`, `pnpm lint` ve `pnpm typecheck` çalışır.

Uçtan uca testler (Playwright, `web/e2e`) demo verisiyle çalışan API'ye ve web paneline bağlanır.
Bilgisayarda kurulu Chrome'u kullanır. API ve `pnpm dev` açıkken `web` klasöründe:

```bash
DEMO_PASSWORD='<demo şifresi>' pnpm e2e
```

Başka bir adresteki paneli denemek için `E2E_BASE_URL` ver. API aynı adresten dakikada en fazla 10
giriş kabul ettiği için her demo kullanıcısı bir kez giriş yapar; oturumlar `web/e2e/.auth`
klasöründe saklanır ve geçerli oldukları sürece sonraki çalıştırmalarda da kullanılır.

`accessibility.spec.ts` her rolün ana sayfalarını axe ile WCAG 2.2 AA kurallarına göre tarar:
önce bilgisayar genişliğinde açık temada, sonra telefon genişliğinde koyu temada. Telefonda yana
kaydırma olmamasını, ilk Tab'da "Ana içeriğe geç" bağlantısının gelmesini ve mobil menünün odağı
içinde tutup kapanınca açma düğmesine geri vermesini de denetler.

CI'da `e2e` iş akışı her PR'da API ve web imajlarını derler, onları compose `app` profiliyle demo
verisi yüklenmiş hâlde başlatır ve aynı testleri çalıştırır. Bir test düşerse Playwright raporu,
ekran görüntüleri ve servis kayıtları `e2e-report` adıyla iner. `main`'e birleşmede testlerden geçen
imajlar `latest` ve `sha-<commit>` etiketleriyle GitHub Container Registry'ye gönderilir.

Mobilde [Maestro](https://maestro.dev) ile iki akış vardır (`mobile/.maestro`): karekod
etiketinden bildirim ve teknisyenin görevi fotoğrafla tamamlaması. Demo verisiyle çalışan API,
Metro ve geliştirme derlemesi kurulu bir iOS simülatörü ister; uygulamanın verisini ve
simülatörün anahtar zincirini siler. Android'de henüz denenmedi.

```bash
maestro test -e PASSWORD='<demo şifresi>' \
  -e 'DEV_URL=truncgilisg://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081' \
  mobile/.maestro
```

Simülatörde kamera olmadığı için karekod akışı etiket kodunu bağlantıyla verir
(`truncgilisg://yeni-bildirim?etiket=E-DMEP223456`). Görev akışı her çalıştığında API üzerinden
kendine yeni bir görev açar.

`docs/api/openapi.yaml` dondurulmuş API sözleşmesidir; `OpenApiContractTest` çalışan API'nin
sözleşmesini bu dosyayla karşılaştırır ve fark varsa test kırılır. API'yi bilerek değiştirdiysen
dosyayı yeniden üret ve farkı commit'e ekle:

```bash
OPENAPI_UPDATE=true ./gradlew test --tests '*OpenApiContractTest'
```

</details>

<details>
<summary><b>Yük testi</b></summary>

`infra/load`, 5.000 kullanıcı ve 50.000 bildirimlik bir tesisi ayrı bir ortamda kurar ve k6 ile
çalışanların, birimlerin, İSG uzmanlarının ve yöneticilerin yaptığı istekleri gönderir. Geliştirme
verisine dokunmaz. k6 Docker imajından çalışır.

```bash
infra/load/load.sh up       # kur ve doldur (ilk seferde birkaç dakika)
infra/load/load.sh run      # 200 kişi, 3 dakika
infra/load/load.sh down     # verisiyle birlikte sil
```

`LOAD_VUS=20 LOAD_DURATION=30s infra/load/load.sh run` kısa bir deneme yapar. Sonuç ekrana ve
`infra/load/results` klasörüne yazılır; isteklerin %1'i veya fazlası hata verirse komut başarısız olur.

Karşılaştırılacak ölçümler GitHub'da alınır: **Actions → load test → Run workflow**. Sonuç tablosu
çalıştırmanın özetinde, ayrıntılar ve API logu ekindedir.

</details>

## 📚 Belgeler

- Uygulama planı: [implementation_plan.md](implementation_plan.md)
- Mimari kararlar: [ADR-0001 Modüler monolit](docs/adr/0001-modular-monolith.md) ·
  [ADR-0002 Web oturumu BFF ile, arayüz Liquid Glass ile](docs/adr/0002-web-bff-and-liquid-glass.md) ·
  [ADR-0003 Mobil arayüzde platformun kendi Liquid Glass'ı](docs/adr/0003-mobile-liquid-glass.md)
- Veri modeli: [Organizasyon](docs/erd/organization.md) · [Kullanıcı ve yetki](docs/erd/users.md) ·
  [Oturumlar](docs/erd/sessions.md) · [Bildirimler ve ekler](docs/erd/reports.md) ·
  [İş emirleri](docs/erd/work-orders.md) · [Termin, zaman çizelgesi ve yorumlar](docs/erd/activity.md) ·
  [Bildirim merkezi, denetim ve ayarlar](docs/erd/notifications.md) ·
  [Dashboard, harita ve çıktılar](docs/erd/analytics.md)
- Blog: [Proje fikri ve mimari](docs/blog/01-proje-fikri-ve-mimari.md)

<p align="center"><sub>Harita verisi © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanlar (ODbL) · Harita karoları <a href="https://openfreemap.org">OpenFreeMap</a></sub></p>
