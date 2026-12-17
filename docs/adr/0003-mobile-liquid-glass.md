# ADR-0003: Mobil arayüzde platformun kendi Liquid Glass'ı

- **Durum:** Kabul edildi
- **Tarih:** 17.12.2026
- **İlgili karar:** Uygulama Planı 11.3, [ADR-0002](0002-web-bff-and-liquid-glass.md)

## Bağlam

Web panelinin görsel dili "liquid glass"tır ve Liquid Glass UI bileşenleriyle çizilir. Mobil
uygulamanın aynı görünmesi istendi. Web kiti doğrudan kullanılamaz: cam efektini tarayıcının
sayfasından (DOM) ve WebGL2'den üretir, React Native'de ikisi de yoktur.

## Karar

- **Tek yüzey:** Kart, düğme, metin alanı ve alt panel gibi bütün cam yüzeyler
  `mobile/src/components/glass/glass.tsx` bileşeniyle çizilir. Ekranlar cam kütüphanesini doğrudan
  kullanmaz; malzeme tek yerde değişir.
- **Malzeme platforma göre seçilir:**

  | Ortam | Görünüm |
  | --- | --- |
  | iOS 26 ve üzeri | Apple'ın kendi Liquid Glass'ı (`expo-glass-effect`) |
  | Daha eski iOS | Sistem bulanıklığı (`expo-blur`) |
  | Android | Yarı saydam yüzey ve açık kenar çizgisi |
  | "Saydamlığı Azalt" açıkken | Düz, opak yüzey |

- **Sekme çubuğu** sistemin kendisidir (`expo-router/native-tabs`): iOS 26'da yüzen cam, Android'de
  Material.
- **Arka plan:** Web'deki marka renkleri (kırmızı, turuncu) camın arkasında durur. Pil tüketmemesi
  için mobilde hareket etmez.
- **Uzun listeler:** Satırlar canlı cam yerine aynı görünen yarı saydam yüzeyle çizilir (`still`).
- **Okunabilirlik:** Yazıların arka plan ve cam üzerindeki kontrastı testle denetlenir (en az 4,5:1).

## Değerlendirilen seçenekler

- **`react-native-liquid-glassmorphism`:** Android 13 ve üzerinde ışık kırılmasını da çizer. Tek
  geliştiricinin yürüttüğü yeni bir paket olduğu ve Android'de henüz deneme yapamadığımız için
  seçilmedi. İstenirse yalnızca `glass.tsx` değiştirilerek eklenebilir.
- **Skia ile kendi efektimiz:** Bakım yükü bu projenin süresine göre fazla.

## Sonuçlar

- iPhone'da cam, sistemin geri kalanıyla aynı görünür ve dokunmaya tepki verir.
- Android'de renkler, biçimler ve saydamlık aynıdır; kenarlardaki ışık kırılması yoktur.
- Liquid Glass soluklaştırılmış bir görünümün içinde kaybolur ve kendi kenar çizgisini göstermez. Bu
  yüzden pasif düğmeler düz çizilir, metin alanlarının çerçevesi camın dışındadır.
