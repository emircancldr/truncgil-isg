# ADR-0001: Modüler monolit (Spring Modulith)

- **Durum:** Kabul edildi
- **Tarih:** 30.11.2026
- **İlgili karar:** Uygulama Planı MK-01

## Bağlam

Sistem; bildirim, iş emri, termin takibi, medya, bildirim merkezi, raporlama, denetim kaydı ve
(Faz 4'te) yapay zekâ gibi birbirinden ayrışan iş alanlarına sahiptir. Proje tek geliştirici ve
30 iş günü ile sınırlıdır. Ürün firma başına ayrı kurulur (MK-05) ve müşterinin kendi sunucusunda
tek bir Docker Compose tanımıyla çalışabilmelidir.

Mikroservis mimarisi; servis başına ayrı dağıtım, servisler arası ağ iletişimi, dağıtık işlem
yönetimi ve izleme gibi operasyon yükleri getirir. Bu yük, ekip büyüklüğü ve süre düşünüldüğünde
karşılığı olmayan bir maliyettir. Öte yandan modül sınırları korunmayan klasik bir monolit, zamanla
iç bağımlılıkların karışmasına ve ileride ayrıştırmanın zorlaşmasına yol açar.

## Karar

Sunucu, **Spring Modulith** ile yapılandırılmış tek bir Spring Boot uygulaması (modüler monolit)
olarak geliştirilir.

- Her iş alanı `com.truncgil.isg.<modül>` altında ayrı bir modüldür: `identity`, `user`,
  `organization`, `report`, `workorder`, `sla`, `media`, `activity`, `notification`, `analytics`,
  `audit`, `settings`, `ai`, `shared`.
- Modüller birbirinin yalnızca açıkça dışa açtığı API'sini kullanır; iç paketlere erişim yasaktır.
- Modüller arası yan etkiler (ör. bildirim gönderimi) uygulama olaylarıyla iletilir ve olaylar
  veritabanında kalıcı tutulur (MK-08).
- Modül sınırları `ApplicationModules.of(...).verify()` testiyle CI'da doğrulanır; ihlal derlemeyi
  kırar.

## Sonuçlar

**Olumlu**

- Tek dağıtım birimi: kurulum, güncelleme ve izleme basit kalır; on-premise kurulum kolaylaşır.
- İşlemler tek veritabanında yürür; dağıtık işlem karmaşıklığı yoktur.
- Modül sınırları testle korunduğu için gerekirse bir modül ileride ayrı servise taşınabilir.
- Spring Modulith modül dokümantasyonu ve bağımlılık diyagramlarını otomatik üretebilir.

**Olumsuz**

- Modüller bağımsız ölçeklenemez; uygulama bütün olarak ölçeklenir.
- Tek bir modüldeki ciddi hata tüm uygulamayı etkileyebilir.
- Sınır disiplini geliştiriciye ve doğrulama testine bağlıdır.

## Değerlendirilen seçenekler

| Seçenek | Neden seçilmedi |
| --- | --- |
| Mikroservisler | Ekip ve süre için operasyon yükü orantısız; firma başına kurulumu zorlaştırır. |
| Klasik katmanlı monolit | Modül sınırları korunmaz; ileride ayrıştırma maliyetli olur. |
