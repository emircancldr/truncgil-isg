# Dashboard, harita, dışa aktarım ve kapanış formu

Migration: yok (yalnızca okuma) · Modül: `analytics`

`analytics` modülü kendi tablosu olmayan bir okuma modelidir. Toplamları `hazard_report`,
`work_order`, `work_order_report`, `work_order_assignment`, `work_order_hold`, `location`, `unit`
ve `category` tablolarından doğrudan SQL ile okur; hiçbir tabloya yazmaz. Diğer modüllerin yalnızca
API'lerini kullanır: `user.UnitMemberships` (kapsam), `workorder.WorkOrderVisibility` (tek iş emri
erişimi), `media.Attachments` (fotoğraf küçük resimleri) ve `report.ReportSubmitted` olayı (metrik).
Bu karar raporlama sorgularını tek yerde toplar; ayrı bir özet tablosu, veri hacmi büyüdüğünde
(materialized view) değerlendirilecek.

## Erişim ve kapsam

| İzin | Rol | Gördüğü |
| --- | --- | --- |
| `analytics.read.all` | `OHS_SPECIALIST`, `EXECUTIVE` | Tüm birimler |
| `analytics.read.unit` | `UNIT_MANAGER` | Sorumlusu olduğu birimler |

- İki izinden hiçbiri olmayan kullanıcı `403` alır. `unitId` parametresi sonucu tek birime
  daraltır; kapsam dışındaki bir birim için sonuç boştur. Birimi olmayan birim sorumlusu da boş
  sonuç görür.
- Bildirimler (`hazard_report`) bağlı oldukları iş emrinin birimiyle kapsama girer. Tümünü gören
  kullanıcılar birim filtresi yoksa iş emrine dönüşmemiş (bekleyen, reddedilen) bildirimleri de
  görür; birim filtresinde ve birim sorumlusunda yalnızca iş emrine bağlı bildirimler sayılır.
- Kapanış formunu analitik izni olan ve iş emrinin kendisini görebilen kullanıcı basar
  (`WorkOrderVisibility`); kapsam dışı iş emri `404` döner ve `ACCESS_DENIED` olarak denetim kaydına yazılır.

## Metrik tanımları

Dönem `from` (dahil) ile `to` (hariç) arasıdır; verilmezse son 30 gün, en fazla 366 gün
(`INVALID_PERIOD`).

| Alan | Tanım |
| --- | --- |
| `open` | Şu an açık iş emirleri (`CLOSED`, `CANCELLED` dışı); döneme bağlı değil |
| `overdue` | Açık ve terminini aşmış: başlamamış ve `response_due_at` geçmiş, ya da çözülmemiş ve `resolution_due_at` geçmiş |
| `opened`, `resolved`, `closed` | Dönemde açılan, çözülen (`resolved_at`), kapanan (`closed_at`) iş emri sayısı |
| `avgResponseMinutes` | Dönemde işe başlanan iş emirlerinde açılıştan başlamaya ortalama dakika |
| `avgResolutionMinutes` | Dönemde çözülenlerde açılıştan çözüme ortalama dakika |
| `onTimeRate` | Dönemde çözülenlerin `resolution_due_at` öncesinde çözülme oranı (0–1); hiç çözülen yoksa `null` |
| `distributions` | Dönemde açılan iş emirleri birim, alan, kategori, öncelik ve duruma göre; en çok 20 dilim |

**Trend** (`interval` = `DAY`, `WEEK`, `MONTH`): her nokta, aralığın başından sonraki noktaya
kadar gelen bildirim (`reported`), açılan, çözülen, zamanında çözülen ve kapanan iş emri sayısıdır.
Aralıklar iş saat diliminde (`ISG_BUSINESS_ZONE`, varsayılan `Europe/Istanbul`) kesilir; boş
aralıklar sıfır olarak döner.

## Uç noktalar

| Uç nokta | Açıklama | Sınır |
| --- | --- | --- |
| `GET /api/v1/dashboard/summary` | Özet ve dağılımlar | — |
| `GET /api/v1/dashboard/trends` | Zaman serisi | 366 gün |
| `GET /api/v1/map/work-orders` | GeoJSON iş emri noktaları (`status` yoksa açık olanlar) | 2000 nokta |
| `GET /api/v1/map/heatmap` | GeoJSON bildirim yoğunluğu, ~10 m ızgara, `weight` ile; reddedilenler hariç | 5000 nokta |
| `GET /api/v1/exports/work-orders.xlsx` | Excel; `status`, `priority`, `overdue`, `from`, `to` filtreleri | 10000 satır (`EXPORT_TOO_LARGE`) |
| `GET /api/v1/work-orders/{id}/closure-form.pdf` | Kapanış formu (UAT-06) | 6 + 6 fotoğraf, 150 olay |

- Harita noktası iş emrini açan bildirimin konumudur; yoksa alanın çiziminin içinde bir nokta
  (`ST_PointOnSurface`). Konumu olmayan iş emri haritada görünmez. Sınır aşılırsa
  `truncated: true` döner.
- Excel dosyası akışla (`SXSSF`) üretilir, bellekte en çok 100 satır tutulur; tarihler iş saat
  diliminde yazılır. Başlık satırı sabit ve filtrelidir.
- Kapanış formu: genel bilgiler, süre ve terminler (zamanında/gecikmeli), bekleme süresi, onaylar
  (imza kutuları), öncesi ve sonrası fotoğraflar (küçük resimler), zaman çizelgesi. İş emri
  kapanmadan basılırsa üstte "kesinleşmemiştir" uyarısı çıkar. Türkçe karakterler için PDF'e
  Liberation Sans gömülür.

## Operasyon metrikleri (Prometheus)

`/actuator/prometheus`, `METRICS_TOKEN` ile `Authorization: Bearer` başlığı ister (32+ karakter;
boşsa uç kapalıdır). Uygulamaya özel metrikler:

| Metrik | Tür | Açıklama |
| --- | --- | --- |
| `isg_work_orders_open` | gauge | Açık iş emri; dakikada bir yenilenir |
| `isg_work_orders_overdue` | gauge | Geciken iş emri; dakikada bir yenilenir |
| `isg_reports_submitted_total` | counter | Gönderilen bildirim |
| `isg_notification_deliveries_total{channel, outcome}` | counter | `sent`, `skipped`, `rejected`, `retry`, `failed` |

Bunlara ek olarak HTTP (histogramlı, p50/p95), JVM ve HikariCP metrikleri yayımlanır. Pano ve
alarmlar: `infra/grafana/dashboards/isg-api.json`, `infra/prometheus/alerts.yml`.
