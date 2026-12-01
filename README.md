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

> Yer tutucu: adımlar sunucu iskeleti ve Docker ortamı eklendikçe güncellenecek.

```bash
cp .env.example .env
# docker compose -f infra/docker-compose.yml up -d
# cd backend && ./gradlew bootRun
```

## Mimari kararlar

- [ADR-0001: Modüler monolit](docs/adr/0001-modular-monolith.md)
