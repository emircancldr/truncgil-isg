# ADR-0002: Web oturumu BFF ile, arayüz Liquid Glass ile

- **Durum:** Kabul edildi
- **Tarih:** 10.12.2026
- **İlgili karar:** Uygulama Planı 11.2, 13

## Bağlam

API, 15 dakikalık erişim token'ı ve tek kullanımlık yenileme token'ı verir; kullanılmış bir
yenileme token'ı tekrar gelirse bütün oturum kapatılır (yeniden kullanım tespiti). Plan, web
tarafında token'ların tarayıcıdaki JavaScript'e açılmamasını ister. Next.js 16 bir sayfa geçişinde
aynı anda birden fazla istek gönderir (sayfa, önceden yükleme, API çağrıları); süresi dolmuş aynı
token'la bu istekler ayrı ayrı yenileme yaparsa ikincisi kullanıcıyı oturumdan atar.

Görsel tarafta kullanıcı, öne çıkan yüzeyler için "liquid glass" görünümünü ve Trunçgil
markasının renklerini istedi.

## Karar

- **BFF:** Tarayıcı yalnızca web uygulamasıyla konuşur. `/api/auth/login|logout|password` API'ye
  gider ve token'ları httpOnly, SameSite=Lax (üretimde Secure) cookie'lere yazar; diğer tüm
  çağrılar `/api/bff/<yol>` üzerinden `/api/v1/<yol>`'a token eklenerek iletilir. Hedef her zaman
  yapılandırılmış API'dir; durum değiştiren başka site istekleri `Sec-Fetch-Site`/`Origin` ile
  reddedilir.
- **Tek seferlik yenileme:** Yenileme, sunucu sürecinde token başına bir kez yapılır; aynı anda
  gelen istekler sonucu paylaşır ve sonuç 30 saniye saklanır (`refresh.ts`).
- **Yönlendirme:** `proxy.ts` her sayfadan önce token'ı yeniler, oturumsuz kullanıcıyı girişe,
  ilk girişte şifre ekranına yönlendirir ve izinsiz ekranlarda "erişim yok" sayfasını gösterir.
  Menü ve bu kontrol aynı listeden (`menu.ts`) gelir ve JWT'deki `perms` iddiasını kullanır;
  asıl yetki kontrolü her çağrıda API'dedir.
- **İstemci:** Fonksiyonlar, TanStack Query hook'ları ve Zod şemaları sözleşmeden orval ile
  `packages/api-client`'ta üretilir; mobil (Gün 18) aynı paketi kullanır. Bunun için her uç açık
  bir `operationId` taşır.
- **Arayüz:** Liquid Glass UI (MIT) shadcn kayıt defterinden `components/liquid-glass`'a kopyalanır
  ve düzenlenmez; shadcn/ui aynı UI SDK tabanıyla kurulur. Renkler karanfil amblemidir (kırmızı
  `#E31E24`, turuncu `#E84F28`, antrasit `#2B2A29`); logo animasyonu hareket azaltma tercihinde
  kapanır.

## Sonuçlar

- Token çalınmasına karşı XSS yüzeyi küçülür; buna karşılık her API çağrısı web sunucusundan
  geçer.
- Birden fazla web sunucusu çalıştırılırsa yük dengeleyicide yapışkan oturum (sticky session)
  gerekir; aksi halde paralel istekler farklı sunucularda yenileme yapabilir.
- API, istemci IP'sini `X-Forwarded-For`'dan yalnızca özel ağdaki vekillerden kabul eder
  (`server.forward-headers-strategy: native`); giriş hız sınırı ve denetim kaydı gerçek istemciyi
  görür.
- Liquid Glass WebGL2 ister; yoksa bileşenler düz CSS görünümünde kalır. Kit güncellemesi kayıt
  defteri komutu yeniden çalıştırılarak yapılır.
