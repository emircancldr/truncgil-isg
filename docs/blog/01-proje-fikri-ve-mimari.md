# Sahadaki Tehlikeyi Kapanışa Kadar İzlemek: Bir İSG Raporlama Sisteminin Mimarisi

> Taslak · 1. yazı (proje fikri ve mimari) · Yayın planı: 11.12.2026

## Sorun

Bir üretim tesisinde açıkta kalan bir kablo, eksik bir korkuluk ya da kaygan bir zemin çoğu zaman
birinin gözüne çarpar ama kayda geçmez. Kayda geçse bile bir e-posta zincirinde ya da bir Excel
dosyasında kaybolur. Kimin üstlendiği, ne zamana kadar düzeltileceği ve gerçekten düzeltilip
düzeltilmediği belirsiz kalır.

Stajımda geliştirdiğim İSG raporlama sistemi bu boşluğu kapatmayı hedefliyor. Çalışan tehlikeyi
fotoğrafla ve haritadaki konumuyla birkaç adımda bildiriyor. İSG uzmanı bildirimi değerlendirip ilgili
bakım birimine iş emri açıyor. Birim işi bir personele atıyor, personel onarımı "sonra" fotoğrafıyla
tamamlıyor ve İSG uzmanı doğrulayıp kaydı kapatıyor. Süreç boyunca terminler izleniyor, geciken işler
kademeli olarak üst kademeye bildiriliyor.

## Neden modüler monolit?

İlk karar mimari oldu. Tek geliştiricinin 30 günde web, iOS ve Android istemcileriyle birlikte
bitireceği bir sistem için mikroservisler gereksiz bir yük getirirdi: ayrı dağıtımlar, ağ üzerinden
tutarlılık, dağıtık izleme. Öte yandan tek parça ve sınırları belirsiz bir uygulama da birkaç hafta
içinde içinden çıkılmaz hale gelebilirdi.

Arada bir yol seçtim: **modüler monolit**. Uygulama tek bir Spring Boot süreci olarak çalışıyor ama
içinde sınırları belli modüller var: `identity`, `user`, `organization`, `report`, `media`,
`workorder`, `sla`, `activity` ve diğerleri. Spring Modulith bu sınırları testle denetliyor: bir modül
başka bir modülün iç paketine erişirse ya da iki modül birbirine döngüsel olarak bağlanırsa derleme
kırılıyor.

Bu kuralın ne kadar işe yaradığını termin motorunu yazarken gördüm. İş emri modülü, açılışta
terminleri hesaplamak için SLA modülünü çağırıyordu. SLA modülünün ise geciken işleri bulmak için iş
emri olaylarını dinlemesi gerekiyordu. Bu iki bağımlılık bir döngü oluşturuyordu ve test bunu hemen
yakaladı. Çözüm bağımlılığı tersine çevirmek oldu: termin hesabı için gereken arayüzü iş emri
modülü tanımlıyor, SLA modülü bu arayüzü uyguluyor. Artık bağımlılık tek yönlü.

## Katmanlar ve olaylar

Her modülün içinde dört katman var: `api` (HTTP uçları), `application` (kullanım senaryoları),
`domain` (iş kuralları) ve `infrastructure` (veritabanı ve dış servisler). Domain katmanı Spring'e
bağımlı değil; bu kuralı da ArchUnit testleri denetliyor.

Modüller birbirinin verisini doğrudan değiştirmiyor, olaylarla haberleşiyor. Bir iş emri
kapandığında `WorkOrderClosed` olayı yayınlanıyor; bildirim modülü bağlı bildirimleri kapatıyor,
zaman çizelgesi modülü kaydı düşüyor. Olaylar, işlemle aynı veritabanı transaction'ında kalıcı hale
getiriliyor ve işlem tamamlandıktan sonra dinleyicilere iletiliyor. Bir dinleyici hata verirse olay
kaybolmuyor, yeniden deneniyor.

## İş emri: bir durum makinesi

İş emrinin yaşam döngüsü sistemin kalbi. Açık, atandı, devam ediyor, beklemede, tamamlandı, kapandı,
iade edildi ve iptal olmak üzere sekiz durumu, atama, başlatma, bekletme, tamamlama, doğrulama gibi
on iki komutu var. Her komutun hangi durumlardan başlayabileceğini, hangi duruma götürdüğünü ve kimin
verebileceğini domain katmanında tek bir tabloda tanımladım. Bu tablonun tamamı parametrik testlerle
doğrulanıyor: her komut, her duruma ve her role karşı deneniyor.

Aynı kaydı iki kişinin aynı anda değiştirmesi gerçek bir risk. İki birim sorumlusu aynı işi aynı anda
farklı kişilere atamaya çalışabilir. Bunu iyimser kilitlemeyle çözdüm: istemci kaydı okurken bir sürüm
numarası (ETag) alıyor ve her komutta bu numarayı `If-Match` başlığıyla geri gönderiyor. Kayıt bu
arada değiştiyse istek 409 ile reddediliyor ve kullanıcı güncel hali görüyor.

## Teknolojiler

- **Sunucu:** Java 25, Spring Boot 4, Spring Modulith, Spring Security (RS256 imzalı JWT)
- **Veri:** PostgreSQL 18, konum sorguları için PostGIS, alan hiyerarşisi için ltree, Türkçe tam metin
  arama, şema yönetimi için Flyway
- **Medya:** SeaweedFS (S3 uyumlu nesne deposu); dosyalar imzalı adreslerle doğrudan depoya yükleniyor
- **Test ve kalite:** JUnit 5, Testcontainers ile gerçek PostgreSQL ve SeaweedFS, ArchUnit,
  SonarQube Cloud, GitHub Actions
- **İstemciler (sonraki haftalar):** Next.js ile web paneli, React Native (Expo) ile iOS ve Android

## Sırada ne var?

Sunucu tarafında bildirim merkezi, push bildirimleri, denetim kaydı ve raporlar kaldı. Ardından web
paneline ve mobil uygulamaya geçeceğim. Bir sonraki yazıda sunucu ve web tarafında öğrendiklerimi,
özellikle Testcontainers ile gerçek altyapıya karşı test yazmanın bulduğu hataları anlatacağım.
