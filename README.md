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
- Node.js 22 LTS ve pnpm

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

4. Kontrol et:

   | Adres | Beklenen |
   | --- | --- |
   | <http://localhost:8080/actuator/health> | `{"status":"UP"}` |
   | <http://localhost:8080/v3/api-docs> | OpenAPI sözleşmesi |
   | <http://localhost:8080/swagger-ui.html> | API arayüzü |

### Testler

```bash
cd backend
./gradlew test        # birim, mimari ve (Docker açıksa) Testcontainers testleri
./gradlew bootTestRun # API'yi geçici bir PostGIS konteyneriyle başlatır, compose gerekmez
```

Testcontainers testleri Docker çalışmıyorsa atlanır; CI'da her zaman çalışır.

## Mimari kararlar

- [ADR-0001: Modüler monolit](docs/adr/0001-modular-monolith.md)

## Veri modeli

- [Organizasyon](docs/erd/organization.md)
- [Kullanıcı ve yetki](docs/erd/users.md)
