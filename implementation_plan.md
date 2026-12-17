# Trunçgil İSG Raporlama Sistemi – Uygulama Planı

| Doküman No | Revizyon | Tarih | Hazırlayan | Durum |
|---|---|---|---|---|
| TRG-ISG-UP-001 | 1.3 | 14.12.2026 | Emircan Çaldır | İnceleme için yayınlandı |

**Revizyon geçmişi**

| Rev. | Tarih | Açıklama | Hazırlayan |
|---|---|---|---|
| 1.0 | 30.11.2026 | İlk yayın | Emircan Çaldır |
| 1.1 | 30.11.2026 | Staj sorumlusu geri bildirimleri: mobil istemci React Native ile tek kod tabanına alındı, QR ile alan ve ekipman tanıma eklendi, web için çevrimdışı kuyruk eklendi, sürüm uyumluluğu Gün 2 kabul ölçütüne bağlandı, dosya uzunluğu kuralı uyarıya çevrildi, yarım kalan medya dosyaları için temizlik eklendi, denetim kaydı bölümlemesi kaldırıldı, gelişmiş izleme ve güvenlik testleri sürüm 1.0 sonrasına alındı | Emircan Çaldır |
| 1.2 | 14.12.2026 | Faz ve kilometre taşı tarihleri gerçekleşen ilerlemeye göre güncellendi: M0 ve M1 gerçekleşen tarihleriyle yazıldı, kalan işler 11–25. günlere çekildi, 26–30. günler ek işlere ayrıldı | Emircan Çaldır |
| 1.3 | 14.12.2026 | Canlıya alma proje sonundaki teslim aşamasına bırakıldı; o zamana kadar gösterimler yerel kurulumda yapılır | Emircan Çaldır |

**Onay**

| Görev | Ad Soyad | Tarih | İmza |
|---|---|---|---|
| Hazırlayan | Emircan Çaldır | 30.11.2026 | |
| İnceleyen | Teknik mentor | | |
| Onaylayan | Proje sorumlusu | | |

## 1. Yönetici özeti

Üretim tesislerinde sahada fark edilen tehlikeler, ramak kala olaylar ve arızalar çoğunlukla sözlü olarak, telefonla ya da mesajlaşma uygulamaları üzerinden iletilmektedir. Bu yöntemde bildirimin kime ulaştığı, hangi birimin sorumlu olduğu, ne zaman müdahale edildiği ve sorunun gerçekten giderilip giderilmediği kayıt altına alınamamaktadır. İSG uzmanları takibi kişisel notlar ve tablolarla yürütmekte, denetimlerde geçmişe dönük kanıt sunmakta zorlanmaktadır.

Trunçgil İSG Raporlama Sistemi bu süreci uçtan uca dijital ortama taşır. Çalışan, sahada gördüğü riski fotoğraf ve harita konumuyla birkaç adımda bildirir. İSG uzmanı bildirimi değerlendirir ve ilgili teknik birim için iş emrine dönüştürür. Birim sorumlusu işi personeline atar; personel onarımı yapıp işi kanıt fotoğrafıyla tamamlar; İSG uzmanı sonucu doğrulayarak kaydı kapatır. Her adım zaman damgalı ve sorumlusu belli şekilde saklanır, termin aşımları otomatik olarak üst kademeye bildirilir.

Ürün, 6331 sayılı İş Sağlığı ve Güvenliği Kanunu kapsamında İSG organizasyonu bulunan orta ve büyük ölçekli üretim tesislerine, firma başına ayrı kurulum modeliyle sunulmak üzere tasarlanmıştır.

| Başlık | Özet |
|---|---|
| Kullanıcılar | Çalışan, birim personeli, birim sorumlusu, İSG uzmanı, üst yönetim, sistem yöneticisi |
| Platformlar | Web paneli ve PWA (Next.js); iOS ve Android tek kod tabanıyla (React Native, Expo) |
| Sunucu | Java 25, Spring Boot 4, modüler monolit, REST API (OpenAPI 3.1) |
| Veri | PostgreSQL 18 (PostGIS, ltree, pgvector), S3 uyumlu nesne deposu |
| Yapay zekâ | Dördüncü fazda eklenen, ayarlardan kapatılabilen öneri modülü (yerel model veya bulut) |
| Kurulum modeli | Firma başına ayrı kurulum; müşteri sunucusunda (on-premise) veya bulutta |
| Süre | 30 iş günü (30.11.2026 – 11.01.2027); hazırlık dahil beş faz ve kapanış |
| Ara teslimler | API v1 (11.12), web MVP (22.12), mobil ara sürüm (30.12), mobil sürüm (05.01), yapay zekâ (08.01), sürüm 1.0 (11.01) |

## 2. Kapsam

### 2.1 Kapsam dahilindekiler

- Web, iOS ve Android üzerinden fotoğraflı, videolu ve konumlu tehlike bildirimi
- Alan ve ekipman üzerindeki QR kodun okutulmasıyla konum ve ekipmanın otomatik doldurulması
- Web ve mobilde bağlantı yokken bildirimin saklanıp bağlantı gelince gönderilmesi
- İSG değerlendirmesi, iş emri oluşturma, birim içi atama, bekleme, tamamlama ve doğrulama süreçleri
- Önceliğe bağlı termin takibi ve kademeli eskalasyon
- Uygulama içi ve mobil anlık bildirimler
- Dashboard, harita görünümü, Excel ve PDF raporlar
- Kullanıcı, rol, birim, alan, kategori, ekipman ve termin politikası yönetimi; personelin toplu içe aktarılması
- Denetim kaydı, KVKK gereksinimleri, izleme ve yedekleme altyapısı
- Yapay zekâ destekli sınıflandırma ve öneri modülü (Faz 4)

### 2.2 Kapsam dışındakiler

- OSGB'ler için çok firmalı yönetim paneli
- Anonim bildirim (tüm bildirimler kimlikli yapılır)
- Planlı denetim, kontrol listesi ve risk değerlendirmesi modülleri
- İş izni (sıcak çalışma, yüksekte çalışma) ve LOTO süreçleri; sonraki sürüm adayıdır
- Kurumsal dizin (LDAP, Azure AD) ile tek oturum açma; sonraki sürüm adayıdır
- Mesai takvimine göre termin hesabı (sistem 7/24 çalışan tesisleri esas alır)
- Kapalı alanlar için kat planı (kroki) katmanı; sonraki sürüm adayıdır

### 2.3 Varsayımlar ve kısıtlar

- Geliştirme süresi 30 iş günüdür ve tek geliştirici tarafından yürütülür.
- Kaynak kod herkese açık GitHub deposunda tutulur; depoya gerçek müşteri verisi ve gizli anahtar girmez.
- Tesisin büyük bölümünde mobil veri veya Wi-Fi erişimi vardır; kapsama dışındaki alanlar web ve mobil uygulamanın çevrimdışı kuyruğu ile karşılanır.
- Personel listesi (sicil no, ad soyad, birim, unvan) firmadan Excel veya CSV olarak alınabilir.
- Tesis sınırları ve alanlar uydu görüntüsü üzerinde çizilerek tanımlanır. Demo tesisi, stajın yapıldığı Gaziantep Teknopark'ı da içine alan Gaziantep Üniversitesi Merkez Yerleşkesi'dir; sınırlar ve bina dış hatları OpenStreetMap'ten (ODbL lisansı, kaynak gösterilerek) alınır.
- Lisans maliyeti olmayan açık kaynak bileşenler tercih edilir.

## 3. Terimler

| Terim | Açıklama |
|---|---|
| Bildirim | Çalışanın sahada gördüğü tehlike, ramak kala olay veya arıza için oluşturduğu kayıt |
| İş emri | İSG uzmanının bir veya birden fazla bildirim için açtığı, sorumlu birimi ve termini belli iş kaydı |
| Triyaj | İSG uzmanının bildirimi inceleyip reddetme, mükerrer olarak bağlama veya iş emrine dönüştürme kararı |
| Birim | Arızayı gideren teknik veya destek birimi (Elektrik Bakım, Mekanik Bakım, Bilgi Teknolojileri vb.) |
| Alan | Tesis içindeki fiziksel konum (bina, kat, üretim hattı, açık alan); hiyerarşik tanımlanır |
| Müdahale süresi | İş emrinin açılmasından personelin işi başlatmasına kadar geçebilecek azami süre |
| Çözüm süresi | İş emrinin açılmasından işin tamamlanmasına kadar geçebilecek azami süre |
| Termin | İş emri için hesaplanan müdahale ve çözüm son tarihleri |
| Eskalasyon | Termin yaklaştığında veya aşıldığında üst kademeye otomatik uyarı gönderilmesi |
| Geçici önlem | Kalıcı onarım yapılana kadar riski azaltmak için alınan tedbir (alanın şeritle kapatılması vb.) |
| Kanıt fotoğrafı | Onarım sonrasında yüklenen ve kapanış için zorunlu olan fotoğraf |

## 4. Roller ve yetkilendirme

### 4.1 Roller

| Rol | Bu roldeki kişiler | Temel sorumluluk |
|---|---|---|
| Çalışan | Tesiste görevli tüm personel: operatör, usta, mühendis, idari personel | Bildirim oluşturur; kendi bildirimlerinin durumunu ve sonucunu izler |
| Birim personeli | Teknik birimlerin saha ekibi: elektrik teknisyeni, mekanik bakım ustası, otomasyon teknisyeni, BT destek uzmanı, tesis bakım personeli, itfaiye eri | Kendisine atanan iş emrini başlatır, gerektiğinde beklemeye alır, onarımı kanıt fotoğrafıyla tamamlar |
| Birim sorumlusu | Birim amirleri: Elektrik Bakım Şefi, Mekanik Bakım Şefi, BT Sorumlusu, İtfaiye Amiri, Depo Şefi | Birime gelen iş emirlerini personele atar, iş yükünü dengeler, yanlış yönlendirilen işi gerekçesiyle İSG'ye iade eder |
| İSG uzmanı | İş güvenliği uzmanları (A, B veya C sınıfı) | Bildirimleri değerlendirir, iş emri açar, öncelik ve termini belirler, onarımı doğrulayıp kaydı kapatır |
| Üst yönetim | Fabrika müdürü, bakım müdürü, İSG müdürü | Dashboard ve raporları izler, üçüncü kademe eskalasyonları alır; kayıtlar üzerinde işlem yapmaz |
| Sistem yöneticisi | Firma BT sorumlusu veya yetkilendirilmiş İSG yöneticisi | Kullanıcı, rol, birim, alan, kategori, ekipman, termin politikası ve sistem ayarlarını yönetir |

Bir kullanıcı birden fazla role sahip olabilir. Örneğin bir İSG müdürü hem İSG uzmanı hem üst yönetim rolünü taşıyabilir; bir vardiya amiri birden fazla birimde sorumlu olarak tanımlanabilir.

### 4.2 Birimler

Sistem aşağıdaki birim şablonuyla kurulur. Sistem yöneticisi firmanın organizasyonuna göre birim ekler, kaldırır veya yeniden adlandırır. Birimler alt birimlere ayrılabilir; örneğin Bakım Müdürlüğü altında Elektrik Bakım ve Mekanik Bakım tanımlanabilir.

| Birim | Birim sorumlusu (örnek) | Birim personeli (örnek) | Tipik işler |
|---|---|---|---|
| Elektrik Bakım | Elektrik Bakım Şefi | Elektrik teknisyeni | Kablo, pano, priz, aydınlatma, elektrik motoru |
| Mekanik Bakım | Mekanik Bakım Şefi | Mekanik bakım ustası, bakım teknisyeni | Makine, konveyör, pompa, rulman, hidrolik ve pnömatik kaçak |
| Otomasyon ve Enstrümantasyon | Otomasyon Şefi | Otomasyon teknisyeni, enstrüman teknisyeni | PLC, sensör, ölçüm cihazı, kontrol paneli |
| Bilgi Teknolojileri | BT Sorumlusu | BT destek uzmanı, ağ teknisyeni | Ağ ve fiber kablo, bilgisayar, kamera, kartlı geçiş |
| Yapı ve Tesis Bakım | Tesis Bakım Şefi | Tesis bakım personeli, inşaat ustası | Zemin, parke taşı, çatı, kapı, merdiven, korkuluk |
| Yangın ve Acil Durum | İtfaiye Amiri | İtfaiye eri, acil durum ekip üyesi | Yangın söndürücü, hidrant, sprinkler, acil çıkış, alarm |
| Yardımcı Tesisler | Yardımcı Tesisler Şefi | Kazan operatörü, kompresör teknisyeni | Buhar, basınçlı hava, su, doğal gaz, kazan |
| Depo ve Lojistik | Depo Şefi | Depo personeli, forklift operatörü | Raf, istif, yükleme alanı, forklift |
| Çevre ve Temizlik | Çevre Sorumlusu | Çevre teknisyeni, temizlik personeli | Kimyasal dökülme, yağ kaçağı, atık, kaygan zemin |

### 4.3 Yetki matrisi

| İşlem | Çalışan | Birim personeli | Birim sorumlusu | İSG uzmanı | Üst yönetim | Sistem yöneticisi |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Bildirim oluşturma, kendi bildirimlerini izleme | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Atanan iş emrini başlatma, bekletme, tamamlama | | ✓ | ✓ | | | |
| Birime gelen iş emrini atama, yeniden atama, İSG'ye iade | | | ✓ | | | |
| Bildirim değerlendirme, iş emri açma, öncelik ve termin belirleme | | | | ✓ | | |
| Onarımı doğrulama, geri gönderme, iş emrini iptal etme | | | | ✓ | | |
| İş emirlerini görüntüleme | | Kendi | Birimi | Tümü | Tümü | |
| Dashboard, harita, Excel ve PDF raporlar | | | Birimi | Tümü | Tümü | |
| Kullanıcı, rol, birim, alan, kategori, ekipman ve ayar yönetimi | | | | | | ✓ |
| Denetim kaydını görüntüleme | | | | | | ✓ |

### 4.4 Yetkilendirme modeli

- Yetkiler izin (permission) düzeyinde tanımlanır; roller izin setleridir. Yeni bir rol tanımlamak kod değişikliği gerektirmez.
- Sistem rolleri (çalışan, İSG uzmanı, üst yönetim, sistem yöneticisi) kullanıcıya doğrudan atanır. Birim rolleri (birim sorumlusu, birim personeli) birim üyeliği üzerinden verilir ve yalnızca ilgili birimin kayıtlarını kapsar.
- Kayıt düzeyindeki erişim kuralları servis katmanında uygulanır: çalışan yalnızca kendi bildirimlerini, birim kullanıcıları yalnızca birimlerine ait iş emirlerini görür. Her uç nokta için yetkisiz erişim testi yazılır.
- Sistem yöneticisi rolü operasyonel kayıtlara erişim vermez. Aynı kişinin İSG işlemi yapması gerekiyorsa ayrıca İSG uzmanı rolü atanır.

## 5. İş süreçleri

### 5.1 Uçtan uca akış

1. Çalışan, web (PWA) veya mobil uygulamadan bildirim oluşturur: bildirim türü, fotoğraf veya video, açıklama (sesle yazdırma desteklenir) ve tesis haritası üzerinde konum. Alan veya ekipman üzerindeki QR kod okutulursa konum ve ekipman otomatik dolar. Kategori ve ekipman seçimi isteğe bağlıdır.
2. Bildirim, İSG uzmanlarının iş listesine bekleme süresine göre sıralı olarak düşer. İSG uzmanı kaydı açtığında bildirim "İncelemede" durumuna geçer.
3. İSG uzmanı bildirimi değerlendirir. Geçersizse gerekçesiyle reddeder; açık bir iş emriyle aynı konuyu içeriyorsa mükerrer olarak o iş emrine bağlar; geçerliyse iş emri oluşturur.
4. İş emrinde sorumlu birim, öncelik ve gerekiyorsa geçici önlem belirtilir. Müdahale ve çözüm terminleri önceliğe göre otomatik hesaplanır.
5. İş emri birim sorumlusuna düşer. Sorumlu işi bir personele atar. İş birimin görev alanında değilse gerekçesiyle İSG'ye iade eder; İSG işi başka birime yönlendirir.
6. Personel sahada işi başlatır. Malzeme, onay, dış firma veya üretim duruşu bekleniyorsa işi nedenini belirterek beklemeye alır.
7. Onarım bitince personel en az bir "sonra" fotoğrafı ve çözüm notuyla işi tamamlar.
8. İSG uzmanı sonucu kontrol eder. Uygunsa iş emrini kapatır; değilse gerekçesiyle aynı personele geri gönderir.
9. Kapanışla birlikte bağlı tüm bildirimler kapanır, bildirimi yapan çalışanlara sonuç iletilir ve kayıt raporlara yansır.

### 5.2 Bildirim yaşam döngüsü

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

*Şekil 1. Bildirim yaşam döngüsü*

| Durum | Açıklama | Çalışanın gördüğü |
|---|---|---|
| Yeni | İSG incelemesi bekleniyor | Beklemede |
| İncelemede | İSG uzmanı değerlendiriyor | İnceleniyor |
| İş emrine dönüştü | İş emri açıldı, sorumlu birim çalışıyor | İşleme alındı (iş emrinin güncel durumuyla) |
| Mükerrer | Aynı konu için açılmış iş emrine bağlandı | İşleme alındı |
| Reddedildi | Geçersiz bildirim; gerekçe çalışana iletilir | Reddedildi |
| Kapandı | Bağlı iş emri doğrulandı ve kapandı | Tamamlandı |

### 5.3 İş emri yaşam döngüsü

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

*Şekil 2. İş emri yaşam döngüsü*

İptal, kapanmamış her durumdan yalnızca İSG uzmanı tarafından yapılabilir; sadelik için diyagramda gösterilmemiştir.

### 5.4 Durum geçiş kuralları

| Komut | Mevcut durum | Yeni durum | Yetkili | Koşul |
|---|---|---|---|---|
| Oluştur | – | Açık | İSG uzmanı | Bildirim incelemede olmalı; birim ve öncelik zorunlu |
| Ata | Açık | Atandı | Birim sorumlusu | Atanan kişi birimin personeli olmalı |
| Yeniden ata | Atandı | Atandı | Birim sorumlusu | – |
| İade et | Açık, Atandı | İade edildi | Birim sorumlusu | Gerekçe zorunlu |
| Yönlendir | İade edildi | Açık | İSG uzmanı | Farklı bir birim seçilmeli |
| Başlat | Atandı | Devam ediyor | Atanan personel | – |
| Beklet | Devam ediyor | Beklemede | Atanan personel, birim sorumlusu | Neden zorunlu: malzeme, onay, dış firma, üretim duruşu, diğer |
| Devam et | Beklemede | Devam ediyor | Atanan personel, birim sorumlusu | – |
| Tamamla | Devam ediyor | Tamamlandı | Atanan personel | En az bir "sonra" fotoğrafı ve çözüm notu |
| Doğrula | Tamamlandı | Kapandı | İSG uzmanı | – |
| Geri gönder | Tamamlandı | Devam ediyor | İSG uzmanı | Gerekçe zorunlu; iş aynı personele döner |
| İptal et | Kapanmamış her durum | İptal | İSG uzmanı | Gerekçe zorunlu; bağlı bildirimler incelemeye döner |

Her geçiş iyimser kilitleme ile korunur, zaman çizelgesine yazılır ve ilgili olayı yayınlar.

### 5.5 Öncelik, termin ve eskalasyon

Termin sayacı iş emrinin açıldığı anda başlar. Risk sahada devam ettiği için sayaç beklemede durmaz; bekleme süreleri raporlarda ayrıca gösterilir. Aşağıdaki değerler başlangıç önerisidir ve sistem yöneticisi tarafından değiştirilebilir.

| Öncelik | Örnek durumlar | Müdahale süresi | Çözüm süresi |
|---|---|---|---|
| P1 Kritik | Açıkta enerjili kablo, kimyasal sızıntı, devre dışı yangın ekipmanı | 1 saat | 8 saat |
| P2 Yüksek | Eksik korkuluk, makine koruyucusu hasarı, kaygan zemin | 4 saat | 2 gün |
| P3 Orta | Aydınlatma arızası, hasarlı zemin, eksik uyarı levhası | 1 gün | 7 gün |
| P4 Düşük | İyileştirme önerisi, kozmetik hasar | 3 gün | 30 gün |

P1 iş emirlerinde geçici önlem bilgisinin girilmesi zorunludur.

| Kademe | Tetikleyici | Bildirim gönderilen |
|---|---|---|
| 1 | Müdahale süresinin %75'i doldu ve iş başlatılmadı | Birim sorumlusu |
| 2 | Müdahale veya çözüm süresi aşıldı | Birim sorumlusu, İSG uzmanı |
| 3 | Çözüm süresi iki katına ulaştı | Üst yönetim |

### 5.6 Bildirim kuralları

| Olay | Alıcı | Kanal |
|---|---|---|
| Yeni bildirim | İSG uzmanları | Uygulama içi, push |
| İş emri açıldı veya yönlendirildi | Birim sorumluları | Uygulama içi, push |
| İş emri atandı | Atanan personel | Uygulama içi, push |
| İş emri iade edildi | İSG uzmanları | Uygulama içi |
| İş tamamlandı | İSG uzmanları | Uygulama içi |
| İş geri gönderildi | Atanan personel, birim sorumlusu | Uygulama içi, push |
| Bildirim kapandı veya reddedildi | Bildirimi yapan çalışan | Uygulama içi, push |
| Termin uyarısı | Eskalasyon kademesine göre | Uygulama içi, push |
| Yeni yorum | Kaydın ilgilileri | Uygulama içi |

E-posta kanalı altyapıda hazır tutulur ve firma ayarına göre açılır.

## 6. Fonksiyonel gereksinimler

FR-AI ile başlayanlar dışındaki tüm gereksinimler Faz 1–3 kapsamındadır.

### 6.1 Bildirim

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-BLD-01 | Çalışan; bildirim türü (tehlikeli durum, tehlikeli davranış, ramak kala, arıza), açıklama ve medya ile bildirim oluşturabilmelidir. En fazla 5 fotoğraf ve 30 saniyeye kadar 1 video eklenebilir; tehlikeli durum ve arıza türlerinde en az bir fotoğraf zorunludur. | Zorunlu |
| FR-BLD-02 | Açıklama alanında sesle yazdırma desteklenmelidir (cihazın veya tarayıcının Türkçe konuşma tanıma servisi). | Önemli |
| FR-BLD-03 | Konum tesis haritası üzerinde seçilmeli, GPS ile başlangıç konumu önerilmeli ve pin taşınarak düzeltilebilmelidir. Konum tesis içindeyse pin oraya düşer; dışındaysa pin tesis merkezine konur ve kullanıcıdan pini arızanın yerine taşıması istenir. Pin tesis sınırının dışına bırakılamaz, harita tesis sınırına kilitlidir. GPS doğruluğu 50 metreden kötüyse kullanıcıya konumu pinle düzeltmesi önerilir. Sistem pinin düştüğü alanı (örneğin "Teknopark") otomatik belirler ve gösterir. | Zorunlu |
| FR-BLD-04 | Kategori ve ekipman seçimi isteğe bağlı olmalıdır. | Önemli |
| FR-BLD-05 | Web ve mobil uygulamada bağlantı yokken oluşturulan bildirim cihazda saklanmalı ve bağlantı geldiğinde otomatik gönderilmelidir; aynı bildirim sunucuda iki kez oluşmamalıdır. | Zorunlu |
| FR-BLD-06 | Çalışan kendi bildirimlerinin durumunu, sonucunu ve kapanış fotoğrafını görebilmelidir. | Zorunlu |
| FR-BLD-07 | Alan veya ekipman üzerindeki QR kod okutulduğunda konum, alan ve ekipman bilgisi otomatik doldurulmalıdır. | Zorunlu |

### 6.2 İSG değerlendirmesi

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-ISG-01 | İSG uzmanı yeni bildirimleri bekleme süresine göre sıralı iş listesinde görmeli; tür, alan, kategori ve tarihe göre filtreleyebilmelidir. | Zorunlu |
| FR-ISG-02 | Bildirim gerekçeyle reddedilebilmeli, açık bir iş emrine mükerrer olarak bağlanabilmeli veya iş emrine dönüştürülebilmelidir. | Zorunlu |
| FR-ISG-03 | İş emri açılırken birim, öncelik ve geçici önlem bilgisi girilebilmeli; P1 önceliğinde geçici önlem zorunlu olmalıdır. | Zorunlu |
| FR-ISG-04 | Terminler önceliğe göre otomatik hesaplanmalı, gerekçe girilerek değiştirilebilmelidir. | Zorunlu |
| FR-ISG-05 | Seçilen kategoriye göre varsayılan birim önerilmelidir. | Önemli |
| FR-ISG-06 | İSG uzmanı tamamlanan işi doğrulayıp kapatabilmeli, gerekçeyle geri gönderebilmeli veya iptal edebilmelidir. | Zorunlu |

### 6.3 İş emri ve birim işlemleri

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-IE-01 | Birim sorumlusu birimine gelen iş emirlerini ve personelin üzerindeki açık iş sayısını görebilmelidir. | Zorunlu |
| FR-IE-02 | Birim sorumlusu iş emrini birim personeline atayabilmeli, yeniden atayabilmeli veya gerekçeyle İSG'ye iade edebilmelidir. | Zorunlu |
| FR-IE-03 | Aynı iş emri üzerinde eşzamanlı yapılan çakışan işlemlerden yalnızca biri kabul edilmeli, diğer kullanıcıya güncel kayıt gösterilmelidir. | Zorunlu |
| FR-IE-04 | Personel iş emrini başlatabilmeli, nedenini seçerek beklemeye alabilmeli ve "sonra" fotoğrafı ile çözüm notu girerek tamamlayabilmelidir. | Zorunlu |
| FR-IE-05 | Personel aktif görevlerini, tamamladığı işleri ve kendi bildirimlerini ayrı listelerde görebilmelidir. | Zorunlu |

### 6.4 Ortak işlevler

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-ORT-01 | Bildirim ve iş emirleri için zaman çizelgesi tutulmalı; durum değişiklikleri, atamalar, beklemeler ve yorumlar kişi ve zaman bilgisiyle listelenmelidir. | Zorunlu |
| FR-ORT-02 | Kaydın ilgilileri kayıt üzerinde yorumlaşabilmelidir. | Zorunlu |
| FR-ORT-03 | Olaylar uygulama içi bildirim merkezine anlık düşmeli, mobil cihazlara push bildirimi gönderilmelidir. | Zorunlu |
| FR-ORT-04 | Termini yaklaşan ve aşan iş emirleri için eskalasyon tablosuna göre uyarı üretilmelidir. | Zorunlu |

### 6.5 Raporlama

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-RPR-01 | Dashboard; açık ve geciken iş sayısını, ortalama müdahale ve çözüm süresini, termine uyum oranını, birim, alan ve kategori dağılımını ve dönemsel eğilimi göstermelidir. | Zorunlu |
| FR-RPR-02 | Harita görünümünde açık iş emirleri durum ve önceliğe göre renklendirilmeli; seçilen dönem için yoğunluk (ısı haritası) katmanı açılabilmelidir. | Zorunlu |
| FR-RPR-03 | Filtrelenmiş listeler Excel olarak dışa aktarılabilmelidir. | Zorunlu |
| FR-RPR-04 | Her iş emri için önce ve sonra fotoğraflarını, zaman çizelgesini ve onay bilgilerini içeren PDF kapanış formu üretilebilmelidir. | Zorunlu |
| FR-RPR-05 | Aylık İSG özet raporu PDF olarak üretilebilmelidir. | Önemli |

### 6.6 Yönetim

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-YNT-01 | Personel Excel veya CSV ile toplu içe aktarılabilmeli; hatalı satırlar için doğrulama raporu üretilmelidir. | Zorunlu |
| FR-YNT-02 | Kullanıcılar filtrelenerek toplu rol ve birim ataması yapılabilmelidir. | Zorunlu |
| FR-YNT-03 | Birimler, kategoriler, ekipmanlar ve termin politikaları yönetilebilmelidir. | Zorunlu |
| FR-YNT-04 | Tesis sınırı ve alanlar harita üzerinde çizilerek tanımlanabilmeli; alanlar hiyerarşik olmalıdır. | Zorunlu |
| FR-YNT-05 | Firma adı, logo, bildirim kanalları ve yapay zekâ modu ayarlardan yönetilebilmelidir. | Zorunlu |
| FR-YNT-06 | Kullanıcı, yetki ve ayar değişiklikleri denetim kaydına yazılmalıdır. | Zorunlu |
| FR-YNT-07 | Alanlar ve ekipmanlar için QR etiketleri toplu olarak PDF formatında basılabilmelidir. | Zorunlu |

### 6.7 Yapay zekâ (Faz 4)

| No | Gereksinim | Öncelik |
|---|---|---|
| FR-AI-01 | Fotoğraftan kategori ve kısa tehlike açıklaması önerilmelidir. | Önemli |
| FR-AI-02 | İSG uzmanına birim ve öncelik önerilmeli; öneri tek adımda kabul edilebilmeli veya düzeltilebilmelidir. | Önemli |
| FR-AI-03 | Fine-Kinney yöntemine göre risk skoru önerilmelidir. | Önemli |
| FR-AI-04 | Olası mükerrer bildirimler İSG uzmanına gösterilmelidir. | Önemli |
| FR-AI-05 | Yapay zekâ özellikleri tek ayarla kapatılabilmeli; kapalıyken sistem eksiksiz çalışmalıdır. | Zorunlu |

## 7. Fonksiyonel olmayan gereksinimler

| No | Konu | Gereksinim |
|---|---|---|
| NFR-01 | Performans | Liste ve detay uçlarında p95 yanıt süresi 300 ms altında (medya yükleme hariç); dashboard sorguları 1 saniyenin altında |
| NFR-02 | Ölçek | Tek kurulumda 5.000 kullanıcı, yılda 50.000 bildirim, 200 eşzamanlı kullanıcı |
| NFR-03 | Saha kullanımı | Bildirim en fazla üç ekranda tamamlanır; en az 48 pt dokunma alanı, tek elle ve eldivenle kullanılabilir arayüz |
| NFR-04 | Erişilebilirlik | Web panelinde WCAG 2.1 AA; mobilde Dynamic Type ve ekran okuyucu desteği |
| NFR-05 | Uyumluluk | iOS 16 ve üzeri, Android 8.0 (API 26) ve üzeri; Chrome, Safari ve Edge'in son iki sürümü |
| NFR-06 | Güvenlik | OWASP Top 10 kontrol listesi uygulanır; kritik veya yüksek seviyeli açık varken sürüm çıkılmaz |
| NFR-07 | KVKK | Aydınlatma metni, veri minimizasyonu, ayarlanabilir saklama süresi, kişisel veriye erişimin kaydı |
| NFR-08 | Denetlenebilirlik | Durum değişiklikleri ve yönetim işlemleri silinemez ve değiştirilemez şekilde kayıt altına alınır |
| NFR-09 | Süreklilik | Üretim profilinde RPO 15 dakika, RTO 4 saat |
| NFR-10 | Bakım yapılabilirlik | Dosya başına hedef 150 satır, 200 satırı aşan dosyalar için uyarı (test dosyaları hariç); modül sınırları otomatik testlerle korunur; domain katmanında test kapsamı en az %85 |
| NFR-11 | Yerelleştirme | Arayüz Türkçedir; metinler kaynak dosyalarından yönetilir, yeni dil eklemek kod değişikliği gerektirmez |

## 8. Mimari

### 8.1 Genel yapı

Sistem; iki istemci uygulaması (web ve iOS ile Android için tek kod tabanlı mobil uygulama), tek bir API uygulaması, ilişkisel veritabanı ve nesne deposundan oluşur. Sunucu bileşenlerinin tamamı tek bir Docker Compose tanımıyla ayağa kalkar; bu sayede ürün müşterinin kendi sunucusuna da bulut ortamına da aynı şekilde kurulur. Push bildirimleri Apple ve Google servisleri üzerinden gönderilir. Yapay zekâ analizleri yapılandırmaya göre müşteri sunucusundaki yerel modelle veya bulut servisiyle yapılır.

```mermaid
flowchart LR
    subgraph C["İstemciler"]
        W["Web + PWA<br/>Next.js"]
        I["iOS + Android<br/>React Native"]
    end
    subgraph S["Sunucu · Docker Compose"]
        P["Caddy<br/>HTTPS"]
        M["Prometheus<br/>Grafana"]
        B["İSG API<br/>Spring Boot"]
        D[("PostgreSQL<br/>PostGIS")]
        O[("S3 medya<br/>deposu")]
    end
    N["APNs / FCM<br/>push"]
    X["Yapay zekâ<br/>Faz 4 · opsiyonel"]
    W --> P
    I --> P
    P --> B
    M -.-> B
    B --> D
    B --> O
    B --> N
    B -.-> X
    N ~~~ X
```

*Şekil 3. Sistem mimarisi*

### 8.2 Mimari kararlar

| No | Karar | Gerekçe |
|---|---|---|
| MK-01 | Modüler monolit (Spring Modulith) | Ekip büyüklüğü ve süre için mikroservislerin operasyon yükü gereksizdir. Modül sınırları testlerle korunduğu için ileride servislere ayırmak mümkündür. |
| MK-02 | Bildirim ve iş emri ayrı kayıtlardır | Bir iş emrine birden fazla bildirim bağlanabilir; mükerrer bildirimler tek işte toplanır ve raporlama doğru yapılır. |
| MK-03 | Monorepo (pnpm workspace) | Tek API sözleşmesi ve tek CI hattı; web ve mobil, sözleşmeden üretilen ortak API istemcisini (`packages/api-client`) birlikte kullanır. |
| MK-04 | OpenAPI 3.1 sözleşmesi tek kaynak; istemci kodu sözleşmeden üretilir | Web, iOS ve Android aynı tipleri kullanır; uyumsuz bir değişiklik derleme aşamasında yakalanır. |
| MK-05 | Firma başına ayrı kurulum | Üretim tesislerinin veri gizliliği beklentisi karşılanır; on-premise kurulum mümkündür. |
| MK-06 | Konum için PostGIS, alan hiyerarşisi için ltree | Pin ile alan eşleştirmesi ve alt alan sorguları veritabanında, indeksli ve doğru yapılır. |
| MK-07 | Durum değişiklikleri komut uçlarıyla yapılır (`/assign`, `/resolve` vb.) | İş kuralları tek noktada uygulanır; her geçiş yetki kontrollü ve izlenebilirdir. |
| MK-08 | Modüller arası iletişim olaylarla; olaylar veritabanında kalıcı | Bildirim gönderimi gibi yan işlemler ana işlemi yavaşlatmaz; hata durumunda olay kaybolmaz, yeniden işlenir. |
| MK-09 | Medya doğrudan nesne deposuna, süreli imzalı adresle yüklenir | Büyük dosyalar API sunucusunu meşgul etmez; dosyalar herkese açık olmaz. |
| MK-10 | Nesne deposu olarak SeaweedFS (S3 API) | Sağlayıcıdan bağımsız S3 arayüzü sunar. MinIO topluluk sürümünün geliştirilmesi durdurulduğu için tercih edilmedi. |
| MK-11 | Yapay zekâ takılabilir modüldür ve varsayılan olarak kapalıdır | Sistem yapay zekâ olmadan tam çalışır; yapay zekâ yalnızca öneri üretir, karar İSG uzmanındadır. |
| MK-12 | Mobil istemci React Native (Expo) ile tek kod tabanıdır | iOS ve Android aynı sürede birlikte çıkar. Web ile aynı dil (TypeScript) ve aynı kütüphaneler (TanStack Query, Zod) kullanıldığı için API istemcisi ve doğrulama şemaları paylaşılır. Flutter ekibe yeni bir dil getireceği, yerel SwiftUI ve Compose ise iki ayrı kod tabanı gerektireceği için tercih edilmedi. |
| MK-13 | Sunucu sürümlerinin uyumluluğu ilk iki günde doğrulanır | Java 25 ve Spring Boot 4 yeni sürümlerdir. Spring Modulith, Hibernate Spatial, springdoc ve Testcontainers ile birlikte çalıştığı tek bir uçtan uca testle gösterilir; uyumsuzluk çıkarsa Spring Boot 3.5 ve Java 21 kullanılır. |

### 8.3 Teknoloji yığını

| Katman | Bileşenler |
|---|---|
| Sunucu | Java 25 (LTS), Spring Boot 4, Spring Modulith, Spring Security (OAuth2 Resource Server, JWT), Spring Data JPA, Hibernate Spatial, Flyway, MapStruct, springdoc-openapi, ShedLock, Bucket4j |
| Dosya ve rapor | AWS SDK (S3), Apache Tika, Apache Commons Imaging, Thumbnailator, Apache POI, OpenPDF |
| Bildirim | Server-Sent Events, APNs (Pushy), Firebase Cloud Messaging |
| Veri | PostgreSQL 18, PostGIS, ltree, pgvector (Faz 4), SeaweedFS |
| Web | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Liquid Glass UI, TanStack Query ve Table, React Hook Form, Zod, orval, MapLibre GL, Terra Draw, Recharts, next-intl, Dexie (IndexedDB), ZXing (QR okuma) |
| Mobil | React Native, Expo, TypeScript, Expo Router, Liquid Glass (expo-glass-effect, expo-blur), TanStack Query, Zod, ortak API istemcisi, expo-camera (QR okuma dahil), expo-image-manipulator, expo-location, react-native-maps, expo-sqlite, NetInfo, expo-notifications, expo-secure-store, expo-speech-recognition, EAS Build |
| Yapay zekâ | Spring AI; Ollama (yerel); Claude, GPT veya Gemini (bulut) |
| Altyapı | Docker, Docker Compose, Caddy, GitHub Actions, GitHub Container Registry |
| İzleme | Spring Boot Actuator, Micrometer, Prometheus, Grafana; Loki ve OpenTelemetry sürüm 1.0 sonrasında |
| Kalite | JUnit 5, Mockito, AssertJ, Testcontainers, ArchUnit, Vitest, Testing Library, Playwright, Jest, React Native Testing Library, Maestro, SonarQube Cloud, gitleaks, Trivy; k6 ve OWASP ZAP sürüm 1.0 sonrasında |

### 8.4 Depo yapısı

```text
truncgil-isg/
├── backend/              Spring Boot API
├── web/                  Next.js web paneli ve PWA
├── mobile/               React Native (Expo) uygulaması: iOS ve Android
├── packages/
│   └── api-client/       OpenAPI'den üretilen ortak istemci, tipler ve Zod şemaları
├── infra/                Docker Compose, Caddy, Prometheus, Grafana, yedekleme betikleri
├── docs/
│   ├── adr/              mimari karar kayıtları
│   ├── api/              OpenAPI sözleşmesi
│   ├── erd/              veri modeli
│   └── runbook.md        kurulum, yedekleme ve geri yükleme adımları
├── .github/workflows/    uygulama başına CI hattı
├── pnpm-workspace.yaml
└── implementation_plan.md
```

## 9. Sunucu tasarımı

### 9.1 Modüller

| Modül | Sorumluluk |
|---|---|
| identity | Giriş, token üretimi ve yenileme, şifre politikası, hesap kilitleme |
| user | Kullanıcı, rol ve izinler, birim üyelikleri, toplu içe aktarma |
| organization | Tesis, alan hiyerarşisi, birim, kategori, ekipman, QR kod çözümleme ve etiket basımı |
| report | Bildirim yaşam döngüsü, mükerrer bağlama |
| workorder | İş emri yaşam döngüsü, atama, bekleme, doğrulama |
| sla | Termin politikaları, termin takibi, eskalasyon |
| media | Yükleme, doğrulama, küçük resim üretimi, bütünlük özeti, yarım kalan dosyaların temizliği |
| activity | Yorumlar ve zaman çizelgesi |
| notification | Bildirim merkezi, SSE, APNs ve FCM, e-posta |
| analytics | Dashboard sorguları, harita katmanları, Excel ve PDF çıktıları |
| audit | Denetim kaydı |
| settings | Sistem ayarları |
| ai | Faz 4: sağlayıcı soyutlama, analiz, geri bildirim |
| shared | Ortak tipler, hata modeli, güvenlik altyapısı |

### 9.2 Katmanlar

Her modül aynı katman yapısını izler:

```text
com.truncgil.isg.workorder
├── api/              REST controller'lar, istek ve yanıt modelleri
├── application/      use case servisleri, komutlar, olay yayınlama
├── domain/           WorkOrder aggregate'i, durum makinesi, iş kuralları, port arayüzleri
└── infrastructure/   JPA repository'leri, dış servis adaptörleri
```

- Bağımlılıklar içe doğrudur: api katmanı application'a, application katmanı domain'e bağımlıdır; tersi yasaktır ve ArchUnit testleriyle denetlenir. Domain katmanında JPA anotasyonlarına izin verilir, Spring bağımlılığına izin verilmez.
- Modüller birbirinin yalnızca açık arayüzlerine ve yayınladığı olaylara erişir. İç paketlere erişim Spring Modulith doğrulama testiyle engellenir.
- Durum makineleri domain katmanında geçiş tablosu olarak tanımlanır. Her komut geçişin geçerliliğini, kullanıcının yetkisini ve koşulları kontrol eder. Geçiş tablosunun tamamı parametrik birim testleriyle doğrulanır.

### 9.3 Olaylar ve tutarlılık

| Olay | Yayınlayan | Dinleyenler | Sonuç |
|---|---|---|---|
| ReportSubmitted | report | notification, ai | İSG'ye bildirim; yapay zekâ analizi (Faz 4) |
| ReportRejected | report | notification | Çalışana gerekçe iletilir |
| WorkOrderCreated | workorder | sla, notification | Termin takibi başlar; birim sorumlusuna bildirim gider |
| WorkOrderAssigned | workorder | notification | Personele bildirim gider |
| WorkOrderReturned | workorder | notification | İSG'ye bildirim gider |
| WorkOrderResolved | workorder | notification | İSG'den doğrulama istenir |
| WorkOrderClosed | workorder | report, sla, notification | Bağlı bildirimler kapanır, termin takibi durur, çalışana sonuç bildirilir |
| WorkOrderCancelled | workorder | report, sla | Bağlı bildirimler incelemeye döner |
| SlaThresholdReached | sla | notification | Eskalasyon kademesine göre uyarı gönderilir |

- Olaylar, işlemle aynı veritabanı transaction'ında kalıcı hale getirilir (Spring Modulith olay yayın kaydı) ve işlem tamamlandıktan sonra dinleyicilere iletilir. Başarısız dinleyiciler yeniden denenir; olay kaybı yaşanmaz.
- Güncellenen tüm kayıtlarda `version` alanıyla iyimser kilitleme uygulanır. İstemci kaydı ETag ile alır, komutları `If-Match` başlığıyla gönderir; çakışmada `409 Conflict` döner.
- Bildirim oluşturma isteği istemcinin ürettiği `Idempotency-Key` ile gelir. Aynı anahtarla tekrar gelen istek yeni kayıt oluşturmaz, ilk yanıtı döndürür.
- Her use case tek bir transaction içinde çalışır. Başka bir modülün verisini değiştirmek gerektiğinde bu işlem doğrudan değil, olay üzerinden yapılır.

### 9.4 Termin motoru

- Terminler iş emri açılırken politikaya göre hesaplanıp kayda yazılır (`response_due_at`, `resolution_due_at`).
- Zamanlanmış görev dakikada bir çalışır, eşiği geçen iş emirlerini kısmi indeksler üzerinden sorgular ve `sla_event` tablosuna kayıt atar. Tablodaki benzersizlik kısıtı aynı uyarının iki kez üretilmesini engeller.
- Birden fazla sunucu örneği çalıştığında görev yalnızca birinde yürütülür (ShedLock).

### 9.5 Medya işleme

1. İstemci yükleme izni ister; sunucu dosya türünü ve boyutunu kontrol edip 5 dakika geçerli imzalı bir yükleme adresi döner.
2. İstemci dosyayı doğrudan nesne deposuna yükler ve yüklemenin tamamlandığını bildirir.
3. Sunucu dosyanın gerçek türünü içeriğinden doğrular (Apache Tika), SHA-256 özetini hesaplar, fotoğraflardaki EXIF verisini temizler ve küçük resmi arka planda üretir.
4. Dosyalara yalnızca yetkili kullanıcılar, kısa süreli imzalı adreslerle erişir.
5. Ek kaydı "bekliyor" durumunda açılır ve bildirime veya iş emrine bağlandığında "bağlı" durumuna geçer. 24 saat içinde bağlanmayan kayıtlar ve dosyalar saatlik zamanlanmış görevle silinir.

Fotoğraflar istemcide en uzun kenarı 2048 piksel olacak şekilde küçültülür; video en fazla 30 saniye ve 50 MB olabilir. SHA-256 özeti, kapanış formundaki fotoğrafların sonradan değiştirilmediğini kanıtlamak için saklanır.

### 9.6 Sorgulama ve arama

- Listeler sayfalı döner (sayfa başına en fazla 100 kayıt); zaman çizelgesi ve bildirim merkezi imleç tabanlı sayfalama kullanır.
- Filtreler (durum, birim, öncelik, alan, kategori, tarih, termin durumu) tip güvenli sorgu tanımlarıyla oluşturulur.
- Açıklamalarda PostgreSQL tam metin araması Türkçe sözlükle yapılır.
- Referans veriler (birim, kategori, termin politikası) önbellekte tutulur ve değişiklik olayıyla temizlenir.
- Liste uçları DTO projeksiyonları kullanır; N+1 sorgu sorunu entegrasyon testlerinde sorgu sayısı ölçülerek engellenir.

### 9.7 API tasarımı

- REST, `/api/v1` ön ekiyle sürümlüdür; geriye uyumsuz değişiklikler yeni sürümle yapılır.
- Hatalar RFC 9457 (Problem Details) formatında döner. Yanıtta loglarla eşleşen `traceId` bulunur; iç hata ayrıntısı dışarı verilmez.
- İstek gövdeleri sunucu tarafında doğrulanır; istek boyutu ve hız sınırları uygulanır.
- Tarih ve saatler ISO 8601 formatında ve UTC olarak taşınır.

| Kaynak | Uç noktalar | Açıklama |
|---|---|---|
| Oturum | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/password` | Giriş, token yenileme, çıkış, şifre değişimi |
| QR | `GET /qr/{code}`; `GET /admin/qr-labels.pdf` | QR koddan alan ve ekipman bilgisi; toplu etiket basımı |
| Kişisel | `GET /me`, `/me/reports`, `/me/work-orders`, `/me/notifications`, `/me/notifications/stream`; `POST /me/devices` | Profil, kişisel listeler, anlık bildirim akışı, cihaz kaydı |
| Ekler | `POST /attachments/upload-url`, `POST /attachments/{id}/complete`, `GET /attachments/{id}` | İmzalı yükleme ve erişim |
| Bildirim | `POST /reports`, `GET /reports`, `GET /reports/{id}`; `POST /reports/{id}/review`, `/reject`, `/link`, `/convert` | Oluşturma, listeleme ve triyaj komutları |
| İş emri | `GET /work-orders`, `GET /work-orders/{id}`; `POST /work-orders/{id}/assign`, `/return`, `/reroute`, `/start`, `/hold`, `/resume`, `/resolve`, `/verify`, `/reopen`, `/cancel` | Listeleme ve durum komutları |
| Etkileşim | `GET`, `POST /work-orders/{id}/comments`; `GET /work-orders/{id}/timeline` | Yorum ve zaman çizelgesi (bildirimler için aynı yapı) |
| Rapor | `GET /dashboard/summary`, `/dashboard/trends`, `/map/work-orders`, `/map/heatmap`; `GET /exports/work-orders.xlsx`, `/work-orders/{id}/closure-form.pdf` | Dashboard, harita katmanları, çıktılar |
| Yönetim | `/admin/users` (`/import`, `/bulk-assign`), `/admin/roles`, `/admin/units`, `/admin/categories`, `/admin/equipment`, `/admin/sites`, `/admin/locations`, `/admin/sla-policies`, `/admin/settings`, `/admin/audit-logs` | Yönetim işlemleri |

## 10. Veri modeli

### 10.1 Tasarım ilkeleri

- Birincil anahtarlar UUIDv7'dir (zamana göre sıralı, indeks dostu) ve PostgreSQL 18'in `uuidv7()` fonksiyonuyla üretilir. Kullanıcıya gösterilen numaralar yıllık sayaçla ayrıca üretilir: BLD-2026-000123, IE-2026-000045.
- Durum ve tür alanları `varchar` ve CHECK kısıtıyla tutulur; migration esnekliği için PostgreSQL enum tipi kullanılmaz.
- Güncellenebilen tablolarda `created_at`, `created_by`, `updated_at`, `updated_by` ve `version` alanları bulunur; bu ortak alanlar diyagramlarda gösterilmemiştir. Zamanlar UTC (`timestamptz`) saklanır, arayüzde Europe/Istanbul saatiyle gösterilir.
- Ana veriler (kullanıcı, birim, kategori, ekipman) silinmez, pasife alınır. Bildirim, iş emri, zaman çizelgesi ve denetim kayıtları hiçbir koşulda silinmez.
- Konumlar PostGIS ile WGS 84 (SRID 4326) olarak saklanır. Alan hiyerarşisi `ltree` yoluyla tutulur; bir alanın altındaki tüm kayıtlar tek sorguyla bulunur.
- Birden fazla kayıt türüne bağlanabilen tablolarda (ek, yorum, zaman çizelgesi) polimorfik ilişki yerine iki ayrı yabancı anahtar ve "yalnızca biri dolu" CHECK kısıtı kullanılır. Böylece referans bütünlüğü veritabanı tarafından korunur.
- `audit_log` tablosu başlangıçta bölümlenmez; `occurred_at` indeksi yeterlidir, hacim gerektirirse bölümlemeye geçilir. `notification` tablosunda 90 günden eski okunmuş kayıtlar zamanlanmış görevle temizlenir.
- Şema yalnızca Flyway migration'larıyla değişir; uygulanmış bir migration düzenlenmez.

### 10.2 Organizasyon

Tesis, alan, birim, kategori ve ekipman ana verileri bu grupta yer alır. Alanlar ve birimler kendi içinde hiyerarşiktir; her kategori için varsayılan bir birim tanımlanabilir.

```mermaid
erDiagram
    %% rank: site unit
    %% rank: location category
    %% rank: equipment
    site ||--o{ location : "içerir"
    location |o--o{ location : "alt alan"
    location ||--o{ equipment : "bulunur"
    unit |o--o{ unit : "alt birim"
    unit ||--o{ equipment : "bakımından sorumlu"
    unit |o--o{ category : "varsayılan birim"
    category |o--o{ category : "alt kategori"

    site {
        uuid id PK
        varchar code UK
        varchar name
        text address
        geometry boundary
        boolean is_active
    }
    location {
        uuid id PK
        uuid site_id FK
        uuid parent_id FK
        ltree path
        varchar code
        varchar qr_code UK
        varchar name
        varchar type
        geometry area
        boolean is_active
    }
    unit {
        uuid id PK
        uuid parent_id FK
        varchar code UK
        varchar name
        varchar type
        boolean is_active
    }
    category {
        uuid id PK
        uuid parent_id FK
        varchar code UK
        varchar name
        uuid default_unit_id FK
        varchar default_priority
        boolean is_active
    }
    equipment {
        uuid id PK
        uuid location_id FK
        uuid unit_id FK
        varchar code UK
        varchar qr_code UK
        varchar name
        varchar type
        varchar criticality
        boolean is_active
    }
```

*Şekil 4. Organizasyon verileri*

### 10.3 Kullanıcı ve yetki

Kullanıcı ile birim arasındaki ilişki `unit_member` tablosuyla kurulur; birim sorumlusu ve birim personeli rolleri bu tablodaki `member_role` alanından gelir. Sistem rolleri `user_role`, rollere bağlı izinler `role_permission` üzerinden tanımlanır.

```mermaid
erDiagram
    %% rank: unit app_user role permission
    %% rank: unit_member user_role role_permission
    unit ||--o{ unit_member : "üyeler"
    app_user ||--o{ unit_member : "üyelikler"
    app_user ||--o{ user_role : "roller"
    role ||--o{ user_role : "atamalar"
    role ||--o{ role_permission : "izinler"
    permission ||--o{ role_permission : "roller"

    unit_member {
        uuid unit_id PK, FK
        uuid user_id PK, FK
        varchar member_role
        varchar title
        timestamptz created_at
    }
    app_user {
        uuid id PK
        varchar employee_no UK
        varchar full_name
        varchar email UK
        varchar phone
        varchar job_title
        varchar password_hash
        varchar status
        boolean must_change_password
        smallint failed_login_count
        timestamptz last_login_at
        timestamptz kvkk_consent_at
        int version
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
```

*Şekil 5. Kullanıcı ve yetki*

### 10.4 Bildirim ve iş emri

Bir bildirim aynı anda yalnızca bir iş emrine bağlı olabilir; bir iş emrine birden fazla bildirim bağlanabilir. Bağlantının türü (`ORIGIN`, `DUPLICATE`) `work_order_report` tablosunda tutulur. Kategori ve ekipman ilişkileri sadelik için gösterilmemiştir.

```mermaid
erDiagram
    %% rank: app_user location unit sla_policy
    %% rank: hazard_report work_order
    %% rank: work_order_report
    app_user ||--o{ hazard_report : "bildirir"
    location |o--o{ hazard_report : "konum"
    unit ||--o{ work_order : "sorumlu birim"
    app_user |o--o{ work_order : "üstlenir"
    sla_policy ||--o{ work_order : "termin politikası"
    hazard_report ||--o{ work_order_report : "bağlantı"
    work_order ||--o{ work_order_report : "bağlı bildirimler"

    hazard_report {
        uuid id PK
        varchar report_no UK
        varchar type
        varchar status
        text description
        tsvector search_vector
        uuid category_id FK
        uuid equipment_id FK
        uuid site_id FK
        uuid location_id FK
        geometry position
        varchar location_note
        uuid reporter_id FK
        varchar source
        uuid client_request_id UK
        uuid reviewed_by FK
        timestamptz reviewed_at
        text rejection_reason
        timestamptz created_at
        int version
    }
    work_order {
        uuid id PK
        varchar wo_no UK
        varchar title
        text description
        varchar status
        varchar priority
        uuid unit_id FK
        uuid assignee_id FK
        uuid category_id FK
        uuid location_id FK
        uuid equipment_id FK
        uuid sla_policy_id FK
        timestamptz response_due_at
        timestamptz resolution_due_at
        text interim_measure
        text resolution_note
        uuid created_by FK
        timestamptz started_at
        timestamptz resolved_at
        timestamptz closed_at
        uuid closed_by FK
        smallint reopen_count
        int version
    }
    work_order_report {
        uuid work_order_id PK, FK
        uuid report_id PK, FK
        varchar link_type
        uuid linked_by FK
        timestamptz linked_at
        timestamptz unlinked_at
    }
    sla_policy {
        uuid id PK
        varchar priority UK
        varchar name
        int response_minutes
        int resolution_minutes
        boolean is_active
    }
```

*Şekil 6. Bildirim ve iş emri*

### 10.5 İş emri ayrıntıları

Atama geçmişi, bekleme kayıtları ve termin olayları ayrı tablolarda saklandığı için birim ve personel performansı geriye dönük raporlanabilir. Ek, yorum ve zaman çizelgesi kayıtları bildirime veya iş emrine bağlanır.

```mermaid
erDiagram
    %% rank: attachment comment timeline_event
    %% rank: work_order_assignment work_order_hold sla_event
    %% reverse: work_order attachment comment timeline_event
    hazard_report |o--o{ attachment : "ekler"
    work_order |o--o{ attachment : "kanıtlar"
    hazard_report |o--o{ comment : "yorumlar"
    work_order |o--o{ comment : "yorumlar"
    hazard_report |o--o{ timeline_event : "olaylar"
    work_order |o--o{ timeline_event : "olaylar"
    work_order ||--o{ work_order_assignment : "atama geçmişi"
    work_order ||--o{ work_order_hold : "beklemeler"
    work_order ||--o{ sla_event : "termin olayları"

    work_order_assignment {
        uuid id PK
        uuid work_order_id FK
        uuid unit_id FK
        uuid assignee_id FK
        uuid assigned_by FK
        timestamptz assigned_at
        timestamptz ended_at
        varchar end_reason
    }
    work_order_hold {
        uuid id PK
        uuid work_order_id FK
        varchar reason
        text note
        timestamptz started_at
        timestamptz ended_at
        uuid created_by FK
    }
    sla_event {
        uuid id PK
        uuid work_order_id FK
        varchar type
        smallint level
        timestamptz occurred_at
    }
    attachment {
        uuid id PK
        uuid report_id FK
        uuid work_order_id FK
        varchar purpose
        varchar status
        varchar storage_key
        varchar thumbnail_key
        varchar mime_type
        bigint size_bytes
        smallint duration_sec
        char sha256
        uuid uploaded_by FK
        timestamptz created_at
    }
    comment {
        uuid id PK
        uuid report_id FK
        uuid work_order_id FK
        uuid author_id FK
        text body
        timestamptz created_at
        timestamptz edited_at
        timestamptz deleted_at
    }
    timeline_event {
        bigint id PK
        uuid report_id FK
        uuid work_order_id FK
        uuid actor_id FK
        varchar event_type
        varchar from_status
        varchar to_status
        jsonb payload
        timestamptz occurred_at
    }
```

*Şekil 7. İş emri ayrıntıları*

### 10.6 Bildirim merkezi, güvenlik ve sistem

Refresh token'lar aile (`family_id`) yapısıyla tutulur. Kullanılmış bir token tekrar gelirse aileye ait tüm token'lar iptal edilir; böylece ele geçirilmiş bir token kullanılamaz. `notification` tablosu iş kayıtlarına da bağlanır; bu ilişkiler diyagramda gösterilmemiştir.

```mermaid
erDiagram
    %% rank: audit_log import_job system_setting
    %% rank: notification user_device
    %% reverse: app_user audit_log import_job system_setting
    app_user ||--o{ notification : "alıcı"
    notification ||--o{ notification_delivery : "gönderimler"
    app_user ||--o{ user_device : "cihazlar"
    user_device |o--o{ notification_delivery : "push hedefi"
    app_user ||--o{ refresh_token : "oturumlar"
    user_device |o--o{ refresh_token : "cihaz"
    app_user |o--o{ audit_log : "eylemler"
    app_user ||--o{ import_job : "başlatır"
    app_user |o--o{ system_setting : "günceller"

    notification {
        uuid id PK
        uuid recipient_id FK
        varchar type
        varchar title
        varchar body
        uuid report_id FK
        uuid work_order_id FK
        timestamptz read_at
        timestamptz created_at
    }
    notification_delivery {
        uuid id PK
        uuid notification_id FK
        varchar channel
        uuid device_id FK
        varchar status
        smallint attempt_count
        varchar last_error
        timestamptz sent_at
    }
    user_device {
        uuid id PK
        uuid user_id FK
        varchar platform
        varchar push_token UK
        varchar app_version
        timestamptz last_seen_at
    }
    refresh_token {
        uuid id PK
        uuid user_id FK
        uuid family_id
        char token_hash UK
        uuid device_id FK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
    audit_log {
        bigint id PK
        uuid actor_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb before_data
        jsonb after_data
        inet ip_address
        varchar user_agent
        timestamptz occurred_at
    }
    system_setting {
        varchar key PK
        jsonb value
        uuid updated_by FK
        timestamptz updated_at
    }
    import_job {
        uuid id PK
        varchar type
        varchar status
        varchar file_key
        int total_rows
        int success_rows
        int error_rows
        varchar error_report_key
        uuid created_by FK
        timestamptz created_at
        timestamptz completed_at
    }
```

*Şekil 8. Bildirim merkezi, güvenlik ve sistem*

### 10.7 Yapay zekâ (Faz 4)

Her analiz; sağlayıcı, model ve prompt sürümüyle birlikte saklanır. İSG uzmanının öneriyi kabul veya reddetmesi `ai_feedback` tablosuna yazılır ve doğruluk ölçümünde kullanılır.

```mermaid
erDiagram
    %% rank: hazard_report category unit
    %% rank: ai_analysis report_embedding app_user
    hazard_report ||--o{ ai_analysis : "analizler"
    hazard_report ||--o| report_embedding : "vektör"
    category |o--o{ ai_analysis : "önerilen"
    unit |o--o{ ai_analysis : "önerilen"
    ai_analysis ||--o{ ai_feedback : "geri bildirim"
    app_user ||--o{ ai_feedback : "karar veren"

    ai_analysis {
        uuid id PK
        uuid report_id FK
        varchar provider
        varchar model
        varchar prompt_version
        varchar status
        uuid suggested_category_id FK
        uuid suggested_unit_id FK
        varchar suggested_priority
        numeric fk_probability
        numeric fk_frequency
        numeric fk_severity
        numeric risk_score
        text summary
        numeric confidence
        int latency_ms
        timestamptz created_at
    }
    ai_feedback {
        uuid id PK
        uuid analysis_id FK
        varchar field
        boolean accepted
        varchar final_value
        uuid decided_by FK
        timestamptz decided_at
    }
    report_embedding {
        uuid report_id PK, FK
        varchar model
        vector embedding
        timestamptz created_at
    }
```

*Şekil 9. Yapay zekâ tabloları*

### 10.8 Kısıtlar ve indeksler

- `work_order(unit_id, status)` ve `work_order(assignee_id, status)` bileşik indeksleri.
- Açık iş emirleri için kısmi indeksler: `work_order(response_due_at)` ve `work_order(resolution_due_at)`; koşul `status NOT IN ('CLOSED', 'CANCELLED')`.
- `hazard_report(status, created_at)` ve `hazard_report(reporter_id, created_at)` indeksleri.
- GiST indeksleri: `site.boundary`, `location.area`, `location.path`, `hazard_report.position`. GIN indeksi: `hazard_report.search_vector`.
- Benzersizlik: `app_user.employee_no`, `location.qr_code`, `equipment.qr_code`, `hazard_report.client_request_id`, `sla_event(work_order_id, type)`; `work_order_report(report_id)` için `unlinked_at IS NULL` koşullu benzersiz indeks.
- CHECK kısıtları: durum, tür ve öncelik değerleri; ek, yorum ve zaman çizelgesi için sahiplik kuralı.
- `attachment(status, created_at)` kısmi indeksi; koşul `status = 'PENDING'` (yarım kalan dosya temizliği için).
- Uygulama kullanıcısının `audit_log` tablosunda yalnızca INSERT yetkisi vardır.

## 11. İstemci uygulamaları

### 11.1 Ekran envanteri

| Ekran | Roller | Web | iOS | Android |
|---|---|:-:|:-:|:-:|
| Giriş, şifre değişikliği, KVKK onayı | Tümü | ✓ | ✓ | ✓ |
| Yeni bildirim (fotoğraf, video, ses, harita, QR) | Tümü | ✓ | ✓ | ✓ |
| Bildirimlerim ve bildirim detayı | Tümü | ✓ | ✓ | ✓ |
| Bildirim merkezi | Tümü | ✓ | ✓ | ✓ |
| İSG iş listesi ve bildirim değerlendirme | İSG uzmanı | ✓ | ✓ | ✓ |
| İş emri doğrulama ve kapatma | İSG uzmanı | ✓ | ✓ | ✓ |
| Birim iş listesi ve atama | Birim sorumlusu | ✓ | ✓ | ✓ |
| Görevlerim (başlat, beklet, tamamla) | Birim personeli, birim sorumlusu | ✓ | ✓ | ✓ |
| Harita: açık iş emirleri | İSG uzmanı, birim sorumlusu, üst yönetim | ✓ | ✓ | ✓ |
| Harita: yoğunluk katmanı | İSG uzmanı, üst yönetim | ✓ | – | – |
| Dashboard ve raporlar (Excel, PDF) | İSG uzmanı, birim sorumlusu, üst yönetim | ✓ | – | – |
| Kullanıcı ve rol yönetimi, toplu içe aktarma | Sistem yöneticisi | ✓ | – | – |
| Birim, kategori, ekipman ve termin politikaları | Sistem yöneticisi | ✓ | – | – |
| Tesis haritası ve alan çizimi | Sistem yöneticisi | ✓ | – | – |
| QR etiket basımı | Sistem yöneticisi | ✓ | – | – |
| Sistem ayarları ve denetim kaydı | Sistem yöneticisi | ✓ | – | – |

### 11.2 Web (Next.js)

- App Router ile rol bazlı rota grupları kullanılır. Sayfalar yalnızca ekran bileşiminden sorumludur; iş mantığı `features/<özellik>/` altında bileşenler, hook'lar, API çağrıları ve şemalar olarak tutulur. Ortak arayüz bileşenleri shadcn/ui tabanlı tasarım sisteminde toplanır.
- Sunucu verisi TanStack Query ile yönetilir. API istemcisi, tipler ve Zod şemaları OpenAPI sözleşmesinden orval ile üretilir.
- Görsel dil "liquid glass" (sıvı cam) temasıdır: düğme, sekme, kart, menü ve diyalog gibi öne çıkan
  yüzeyler [Liquid Glass UI](https://liquidglass.onemorethink.dev/tr/docs) bileşenleriyle çizilir
  (MIT; shadcn kayıt defterinden `components/liquid-glass/` altına kopyalanır, cam efekti WebGL2 ile
  çizilir, WebGL2 yoksa düz CSS görünümü kalır). Formlar, tablolar ve diğer bileşenler shadcn/ui ile
  aynı renk belirteçlerini kullanır.
- Marka: Trunçgil Teknoloji karanfil amblemi ve "Trunçgil İSG" yazısı. Renkler amblemden gelir:
  kırmızı `#E31E24` (birincil), turuncu `#E84F28` (vurgu), antrasit `#2B2A29` ve gri `#434242`
  (metin ve koyu tema yüzeyleri). Logo yaprakları açılan kısa bir animasyonla görünür; hareket
  azaltma tercihinde animasyon kapanır.
- Oturum BFF deseniyle yönetilir: token'lar httpOnly ve Secure cookie'lerde tutulur, tarayıcıdaki JavaScript'e açılmaz.
- Harita MapLibre GL ile çizilir. Alan tanımlama Terra Draw ile yapılır; yoğunluk katmanı MapLibre'nin yerleşik heatmap katmanıyla üretilir.
- Bildirim formu PWA olarak çalışır: ana ekrana eklenebilir; kamera, konum ve mikrofon tarayıcı izinleriyle kullanılır. Çalışanın bildirim yapmak için uygulama yüklemesi gerekmez.
- Bağlantı yokken oluşturulan bildirim ve medyası IndexedDB'de (Dexie) saklanır; bağlantı geri geldiğinde aynı `Idempotency-Key` ile otomatik gönderilir.
- QR kod tarayıcı kamerasıyla okunur (ZXing); çözümlenen alan ve ekipman forma doldurulur.

### 11.3 Mobil (React Native)

- iOS ve Android tek kod tabanından Expo ile üretilir. Yönlendirme Expo Router ile dosya tabanlıdır; rol bazlı sekme grupları web ile aynı yapıyı izler.
- Özellik klasörleri (`features/<özellik>/`) ekranlar, hook'lar ve bileşenlerden oluşur. Sunucu verisi TanStack Query ile yönetilir; API istemcisi ve Zod şemaları web ile ortak olan `packages/api-client` paketinden gelir.
- Görsel dil web ile aynıdır: marka renklerinin üzerinde "liquid glass" yüzeyler. Bütün cam yüzeyler ortak `Glass` bileşeniyle çizilir; iOS 26'da Apple'ın kendi Liquid Glass'ı, eski iOS sürümlerinde sistem bulanıklığı, Android'de yarı saydam yüzey kullanılır. Sistemde saydamlık azaltıldığında yüzeyler opak olur (ADR-0003).
- Token'lar expo-secure-store ile cihazın güvenli deposunda (iOS Keychain, Android Keystore) tutulur.
- Fotoğraf ve video sistemin kendi kamerası ve galerisiyle (expo-image-picker) alınır, QR okuma expo-camera ile yapılır; fotoğraflar cihazda en uzun kenarı 2048 piksel olacak şekilde küçültülür. Harita react-native-maps üzerinde tesis sınırı ve alanlarla çizilir; sesle yazdırma cihazın Türkçe konuşma tanıma servisiyle yapılır.
- Çevrimdışı kuyruk expo-sqlite üzerindedir; bağlantı NetInfo ile izlenir ve gönderim artan bekleme süreleriyle yeniden denenir.
- Push bildirimleri expo-notifications ile alınır; cihazın APNs veya FCM token'ı sunucuya kaydedilir ve sunucu doğrudan APNs ve FCM'e gönderir.
- Derleme ve dağıtım EAS Build ile yapılır: Android için APK, iOS için TestFlight veya simülatör derlemesi. Hedef sürümler iOS 16 ve Android 8.0 (API 26) ve üzeridir.

## 12. Yapay zekâ modülü

### 12.1 Amaç ve sınırlar

Modülün amacı İSG uzmanının değerlendirme süresini kısaltmak ve sınıflandırmada tutarlılığı artırmaktır. Modül hiçbir kayıtta otomatik değişiklik yapmaz; ürettiği her çıktı İSG uzmanının onayına sunulan bir öneridir.

### 12.2 Çalışma modları

| Mod | Veri akışı | Kullanım |
|---|---|---|
| Kapalı | Analiz yapılmaz | Varsayılan mod; yapay zekâ kullanmak istemeyen firmalar |
| Yerel | Analiz müşteri sunucusundaki Ollama modeliyle yapılır; veri tesis dışına çıkmaz | Veri gizliliği hassasiyeti yüksek firmalar |
| Bulut | Fotoğraf ve açıklama seçilen sağlayıcıya (Claude, GPT veya Gemini) gönderilir | En yüksek doğruluk |

Ürün ticari olarak Standart ve Yapay Zekâ paketleri halinde sunulabilir.

### 12.3 İşleyiş

- Analiz, `ReportSubmitted` olayını dinleyen bir arka plan görevi olarak çalışır; bildirim gönderimi analizi beklemez.
- Modele yalnızca fotoğraf, açıklama, bildirim türü ve alan adı gönderilir. Ad, sicil numarası gibi kişisel veriler gönderilmez.
- Çıktı tipli JSON olarak alınır (Spring AI structured output); şemaya uymayan yanıtlar reddedilir.
- Zaman aşımı 15 saniyedir. Hata veya zaman aşımında öneri gösterilmez ve akış manuel olarak devam eder.
- Sağlayıcı, model ve prompt sürümü her analizle birlikte saklanır.

### 12.4 Ölçüm

- Öneriler ile İSG kararları alan bazında karşılaştırılır; kabul oranı dashboard'da izlenir.
- 100 etiketli fotoğraftan oluşan değerlendirme setiyle kategori doğruluğu ölçülür. Model veya prompt değişikliği bu ölçümden geçmeden devreye alınmaz.
- Hedefler: kategori önerisinde en az %80 kabul oranı; ortalama analiz süresi 10 saniyenin altında.

## 13. Güvenlik ve KVKK

### 13.1 Kimlik doğrulama ve oturum

- Giriş sicil numarası veya e-posta ile yapılır. Access token 15 dakika geçerlidir ve RS256 ile imzalanır; imza anahtarları JWKS üzerinden yenilenebilir.
- Refresh token 14 gün geçerlidir ve her kullanımda yenilenir. Kullanılmış bir token tekrar gelirse token ailesinin tamamı iptal edilir.
- Şifreler BCrypt (maliyet 12) ile saklanır ve en az 10 karakter olmalıdır. Toplu aktarılan kullanıcılar ilk girişte şifre değiştirmek zorundadır. Beş hatalı denemeden sonra hesap 15 dakika kilitlenir.

### 13.2 Yetkilendirme

- Uç nokta düzeyinde izin kontrolü (`@PreAuthorize`) ve kayıt düzeyinde kapsam kontrolü (kendi kaydı, birimi, tümü) birlikte uygulanır.
- Başka bir kullanıcının kaydına erişim denemesi 404 ile yanıtlanır ve denetim kaydına yazılır.

### 13.3 Uygulama ve altyapı güvenliği

- Tüm trafik HTTPS üzerindendir (HSTS). CORS yalnızca tanımlı adreslere açıktır; web panelinde içerik güvenlik politikası (CSP) uygulanır.
- Hız sınırları: girişte IP başına dakikada 10, genel kullanımda kullanıcı başına dakikada 300 istek.
- Medya deposu özeldir; dosyalara 5 dakika geçerli imzalı adreslerle erişilir.
- Gizli anahtarlar ortam değişkeni veya Docker secrets ile verilir; depoda yalnızca `.env.example` bulunur.
- CI hattında bağımlılık (Dependabot), imaj (Trivy) ve gizli bilgi (gitleaks) taramaları çalışır. OWASP ZAP ile dinamik tarama sürüm 1.0 sonrasında eklenir.

### 13.4 KVKK

- İlk girişte aydınlatma metni gösterilir ve onay zamanı kaydedilir.
- Bildirimlerde yalnızca süreç için gerekli kişisel veri tutulur; fotoğraflardaki EXIF verisi temizlenir.
- Saklama süresi ayarlanabilir. Süresi dolan kişisel veriler zamanlanmış görevle anonimleştirilir; İSG kaydının kendisi korunur.
- Kişisel veriye erişim ve kişisel verideki değişiklikler denetim kaydında tutulur.
- Bulut yapay zekâ modu yalnızca firma onayıyla açılır ve bu modda kişisel veri gönderilmez.

## 14. Operasyon

### 14.1 Ortamlar

| Ortam | Amaç | Altyapı | Veri |
|---|---|---|---|
| Yerel | Geliştirme | Docker Compose | Gaziantep Üniversitesi yerleşkesi haritası üzerinde kurgusal başlangıç verisi |
| CI | Otomatik testler | GitHub Actions, Testcontainers | Test verisi |
| Demo | Haftalık demo ve mentor incelemesi | Tek sunucu, Docker Compose, HTTPS | Gaziantep Üniversitesi yerleşkesi (OpenStreetMap) üzerinde kurgusal kişi ve kayıtlar |
| Üretim | Müşteri kullanımı | Müşteri sunucusu veya bulut | Gerçek veri |

### 14.2 Kurulum ve dağıtım

- Sunucu bileşenleri (API, web, PostgreSQL, SeaweedFS, Caddy, Prometheus, Grafana) tek Docker Compose tanımıyla kurulur. Caddy sertifikayı otomatik alır veya müşterinin sertifikasını kullanır.
- İmajlar CI'da üretilir ve sürüm etiketiyle GitHub Container Registry'ye gönderilir. Güncelleme, yeni imajın çekilip servisin yeniden başlatılmasıyla yapılır; veritabanı migration'ları uygulama açılışında Flyway ile çalışır.
- Önerilen üretim sunucusu (3.000 kullanıcıya kadar): 4 vCPU, 8 GB RAM, 200 GB SSD, Ubuntu 24.04 LTS. Bildirim başına ortalama 2 MB medya varsayımıyla depolama ihtiyacı günde 50 bildirimlik bir tesiste yılda yaklaşık 35–40 GB, NFR-02'deki üst sınırda (yılda 50.000 bildirim) yaklaşık 100 GB artar.

### 14.3 İzleme ve alarm

- Metrikler: istek sayısı, hata oranı ve yanıt süreleri (p50, p95), JVM ve veritabanı bağlantı havuzu. İş metrikleri olarak günlük bildirim sayısı, açık ve geciken iş sayısı ile ortalama çözüm süresi izlenir.
- Loglar JSON formatındadır ve her istekte `traceId` taşır. Merkezi log toplama (Loki) ve dağıtık izleme (OpenTelemetry) sürüm 1.0 sonrasında devreye alınır.

| Alarm | Koşul |
|---|---|
| Servis erişilemiyor | Sağlık kontrolü 2 dakika boyunca başarısız |
| Hata oranı | 5xx oranı 5 dakika boyunca %2'nin üzerinde |
| Yavaşlama | p95 yanıt süresi 10 dakika boyunca 1 saniyenin üzerinde |
| Disk | Doluluk %80'in üzerinde |
| Yedekleme | Son başarılı yedek 26 saatten eski |
| Bildirim gönderimi | Gönderilemeyen bildirim sayısı 100'ün üzerinde |

### 14.4 Yedekleme ve geri dönüş

- PostgreSQL için günlük tam yedek ve sürekli WAL arşivleme (pgBackRest) yapılır; yedekler 30 gün saklanır.
- Medya dosyaları günlük artımlı olarak ikinci bir depoya yedeklenir.
- Üretim profilinde hedef RPO 15 dakika, RTO 4 saattir. Demo ortamında günlük yedek yeterlidir.
- Geri yükleme her sürüm öncesinde demo ortamında denenir; adımlar runbook'ta tutulur.

### 14.5 Sürüm yönetimi

Anlamsal sürümleme (SemVer) kullanılır. Her sürüm Git etiketiyle işaretlenir; değişiklik günlüğü Conventional Commits mesajlarından üretilir.

## 15. Kalite güvencesi

### 15.1 Kod standartları

- Dosya başına hedef 150 satırdır. 200 satırı aşan dosyalar Checkstyle ve ESLint ile CI'da uyarı olarak raporlanır; derlemeyi durdurmaz. Test dosyaları bu kuraldan muaftır.
- Biçimlendirme Spotless ve Prettier ile otomatik yapılır.
- Kod, commit mesajları ve API alan adları İngilizce; arayüz metinleri Türkçedir.
- Trunk-based geliştirme uygulanır: kısa ömürlü dallar pull request ile birleşir, CI'dan geçmeyen değişiklik main'e giremez. Commit mesajları Conventional Commits formatındadır ve otomatik denetlenir.

### 15.2 Test stratejisi

| Seviye | Kapsam | Araç | Hedef |
|---|---|---|---|
| Birim | Domain kuralları, durum makineleri, termin hesapları | JUnit 5, Mockito, AssertJ | Domain katmanında en az %85 kapsam; geçiş tablosunun tamamı |
| Entegrasyon | Repository, REST uçları, yetki kapsamı | Spring Boot Test, Testcontainers (PostgreSQL, PostGIS) | Her uç nokta için en az bir başarılı ve bir yetkisiz erişim testi |
| Mimari | Katman ve modül sınırları | ArchUnit, Spring Modulith | İhlal sıfır |
| Sözleşme | OpenAPI uyumu | springdoc, istemci kod üretimi | Uyumsuz değişiklik istemci derlemesini kırar |
| Web | Bileşen ve uçtan uca akış | Vitest, Testing Library, Playwright | Kritik beş senaryo |
| Mobil | Hook, bileşen ve akış testleri | Jest, React Native Testing Library, Maestro | Bildirim, QR ve görev akışları |
| Performans | Liste ve dashboard uçları | k6 (sürüm 1.0 sonrası) | 200 eşzamanlı kullanıcıda NFR-01 değerleri sağlanır |
| Güvenlik | Bağımlılık, imaj ve gizli bilgi taraması | Dependabot, Trivy, gitleaks; OWASP ZAP sürüm 1.0 sonrası | Kritik bulgu sıfır |

### 15.3 CI/CD hattı

| Aşama | İçerik | Kural |
|---|---|---|
| Doğrulama | Biçim, lint, commit mesajı; dosya uzunluğu uyarısı | Biçim, lint veya commit hatası varsa hat durur |
| Test | Birim, entegrasyon, mimari ve sözleşme testleri | Tümü geçmeli; kapsam raporu üretilir |
| Kalite | SonarQube Cloud analizi | Kalite kapısı geçilmeli |
| Güvenlik | gitleaks, bağımlılık ve imaj taraması | Kritik bulgu olmamalı |
| Paketleme | Docker imajları, GitHub Container Registry | Yalnızca main dalında |
| Dağıtım | Demo ortamına dağıtım ve duman testi | Yalnızca main dalında; teslim aşamasında eklenir |

### 15.4 Kabul senaryoları

| No | Senaryo | Beklenen sonuç |
|---|---|---|
| UAT-01 | Çalışan mobil uygulamadan (iOS ve Android) fotoğraflı bildirim oluşturur; cihaz çevrimdışıyken kaydedilen bildirim bağlantı gelince gönderilir. | Bildirim tek kayıt olarak İSG listesine düşer, alan otomatik atanır. |
| UAT-02 | İSG uzmanı bildirimi P1 öncelikle Elektrik Bakım'a iş emri olarak açar. | Terminler 1 saat ve 8 saat olarak hesaplanır, birim sorumlusuna push bildirimi gider. |
| UAT-03 | İki birim sorumlusu aynı iş emrini aynı anda atamaya çalışır. | İşlemlerden biri kabul edilir; diğer kullanıcı güncel kaydı görür. |
| UAT-04 | Personel "sonra" fotoğrafı eklemeden işi tamamlamaya çalışır. | İşlem reddedilir. |
| UAT-05 | Müdahale süresi aşılır. | Eskalasyon tablosuna göre bildirimler gider, iş geciken olarak görünür. |
| UAT-06 | İSG uzmanı işi doğrulayıp kapatır. | Bağlı bildirimler kapanır, çalışana sonuç bildirimi gider, PDF kapanış formu üretilir. |
| UAT-07 | Çalışan başka bir çalışanın bildirimine erişmeye çalışır. | 404 döner, deneme denetim kaydına yazılır. |
| UAT-08 | Yapay zekâ ayarlardan kapatılır. | Tüm akış eksiksiz çalışır, öneri alanları görünmez. |
| UAT-09 | Çalışan bir makinenin üzerindeki QR kodu okutarak bildirim açar. | Alan ve ekipman otomatik dolar, konum alanın merkezine yerleşir. |
| UAT-10 | Çalışan bağlantı yokken web PWA'dan bildirim oluşturur. | Bildirim tarayıcıda saklanır, bağlantı gelince tek kayıt olarak gönderilir. |

## 16. Proje planı

### 16.1 Fazlar

| Faz | Gün | Tarih | Kapsam |
|---|---|---|---|
| 0. Hazırlık | 1–3 | 30.11 – 02.12 | Uygulama planı, depo yapısı, CI iskeleti, Docker Compose ortamı, sunucu iskeleti ve sürüm uyumluluğu testi |
| 1. Sunucu | 3–8 | 02.12 – 09.12 | Kimlik ve yetki; organizasyon verileri ve toplu içe aktarma; bildirim ve medya; iş emri durum makinesi, atama ve bekleme; termin motoru ve eskalasyon; bildirim merkezi; dashboard, harita katmanları, Excel ve PDF; QR çözümleme ve etiketler; denetim kaydı, temel izleme, demo verisi |
| 2. Web | 9–12 | 10.12 – 15.12 | Tasarım sistemi ve oturum; PWA bildirim formu, QR okuma ve çevrimdışı kuyruk; İSG değerlendirme; birim ve görev ekranları; harita ve dashboard; yönetim ekranları |
| 3. Mobil | 13–21 | 16.12 – 28.12 | Ortak API istemcisi paketi ve Expo iskeleti; bildirim (kamera, video, harita, ses, QR); bildirimlerim ve bildirim merkezi; görevler ve atama; İSG işlemleri ve harita; çevrimdışı kuyruk; push; testler; iOS ve Android sürüm derlemeleri |
| 4. Yapay zekâ | 22–24 | 29.12 – 31.12 | Yapay zekâ modülü ve sağlayıcı soyutlama; fotoğraf analizi; birim, öncelik ve risk önerisi; mükerrer tespiti; değerlendirme seti |
| Kapanış | 25 | 04.01 | Hata düzeltme, dokümantasyon, sürüm 1.0 etiketi, final demo |
| Ek işler | 26–30 | 05.01 – 11.01 | Kapsamı sonradan belirlenecek |

### 16.2 Kilometre taşları

| Kod | Tarih | Kilometre taşı | Kabul ölçütü |
|---|---|---|---|
| M0 | 02.12.2026 | Altyapı hazır | Servisler Docker Compose ile ayağa kalkıyor; sürüm uyumluluğu testi ve CI hattı yeşil |
| M1 | 09.12.2026 | API v1 | UAT-02, 03, 04, 05 ve 06 API düzeyinde geçiyor; OpenAPI sözleşmesi donduruldu |
| M2 | 15.12.2026 | Web MVP | Web paneli ve PWA Docker imajlarıyla yerelde çalışıyor; Playwright kritik senaryoları yeşil |
| M3 | 23.12.2026 | Mobil ara sürüm | UAT-01 ve UAT-09 iOS ve Android'de geçiyor |
| M4 | 28.12.2026 | Mobil sürüm | Tüm roller mobilde çalışıyor; APK ve iOS derlemesi hazır |
| M5 | 31.12.2026 | Yapay zekâ modülü | UAT-08 geçiyor; kabul oranı dashboard'da izleniyor |
| M6 | 04.01.2027 | Sürüm 1.0 | Tüm kabul senaryoları yerel kurulumda gösterildi |

### 16.3 Çalışma düzeni

- Günlük durum toplantısında bir önceki günün çıktısı, günün planı ve engeller paylaşılır.
- Her cuma çalışan sürüm yerel kurulumda mentora gösterilir; canlı ortam teslim aşamasında kurulur.
- Kapsam değişiklikleri bu dokümanın revizyon geçmişine işlenir. Günlük iş kırılımı `docs/daily_plan.md` dosyasında tutulur.
- Öncelik sırası: Faz 0–2 (web MVP) ürünün satılabilir çekirdeğidir, ardından mobil gelir. Süre yetmezse önce Faz 4 (yapay zekâ), ardından mobildeki İSG ekranları ikinci iterasyona taşınır; çekirdek kapsamdan ödün verilmez.

## 17. Riskler, bağımlılıklar ve açık konular

### 17.1 Riskler

| No | Risk | Olasılık | Etki | Önlem |
|---|---|---|---|---|
| R-01 | Kapsamın 30 iş gününe sığmaması | Orta | Yüksek | MVP önceliği, haftalık demo, kapsam değişikliklerinin backlog'a alınması |
| R-02 | Saha çalışanlarının sistemi benimsememesi | Orta | Yüksek | Üç adımda bildirim, sesle yazdırma, "bildiriminiz çözüldü" geri dönüşü, kısa tanıtım videosu |
| R-03 | Tesis içinde zayıf mobil kapsama | Orta | Orta | Çevrimdışı kuyruk ve otomatik yeniden gönderim |
| R-04 | Kapalı alanlarda GPS sapması | Yüksek | Orta | QR kod ile alan ve ekipman seçimi, pin ile konum düzeltme; kat planı katmanı sonraki sürümde |
| R-05 | İşlerin yanlış birime yönlendirilmesi | Orta | Orta | Kategoriye göre birim önerisi, birim iadesi akışı, iade oranının raporlanması |
| R-06 | Medya depolamasının hızlı büyümesi | Orta | Orta | İstemcide sıkıştırma, boyut ve süre sınırı, yarım kalan dosyaların temizliği, saklama politikası |
| R-07 | Bulut yapay zekâ kullanımında veri gizliliği kaygısı | Orta | Yüksek | Yerel model seçeneği, varsayılan kapalı mod, kişisel verinin modele gönderilmemesi |
| R-08 | Açık depoda gizli bilgi sızıntısı | Düşük | Yüksek | gitleaks taraması, ortam değişkenleri; demo verisinde yalnızca harita gerçektir (OpenStreetMap), kişi, bildirim ve ekipmanlar kurgusaldır |
| R-09 | Yeni sunucu sürümlerinde kütüphane uyumsuzluğu | Orta | Yüksek | Hazırlık fazında uyumluluk testi; gerekirse Spring Boot 3.5 ve Java 21 (MK-13) |

### 17.2 Bağımlılıklar

| Bağımlılık | Gerektiği iş | Gerekli tarih |
|---|---|---|
| Demo sunucusu ve alan adı | HTTPS, canlı ortam | Teslim aşaması |
| Uydu görüntülü harita altlığı | Tesis ve alan çizimi | 14.12.2026 |
| Expo hesabı (EAS Build) | Mobil derlemeler | 16.12.2026 |
| Apple Developer Program hesabı | APNs push, TestFlight dağıtımı | 24.12.2026 |
| Firebase projesi | Android push (FCM) | 24.12.2026 |
| Yapay zekâ sağlayıcı anahtarı veya yerel model sunucusu | Faz 4 | 29.12.2026 |

### 17.3 Açık konular

| No | Konu | Karar verecek |
|---|---|---|
| AK-01 | Push ve TestFlight için şirketin Apple Developer hesabı kullanılabilir mi? | Trunçgil |
| AK-02 | Demo ortamı şirket sunucusunda mı, bulutta mı barındırılacak? | Trunçgil |
| AK-03 | Uydu altlık harita sağlayıcısı ve lisans modeli | Teknik mentor |
| AK-04 | Ürün adı ve marka kullanımının onayı | Trunçgil |
| AK-05 | Pilot uygulama için örnek tesis verisi sağlanabilir mi? | Trunçgil |

## Ek A. Veri sözlüğü

### A.1 hazard_report (bildirim)

| Alan | Tip | Boş olabilir | Açıklama |
|---|---|---|---|
| id | uuid | Hayır | Birincil anahtar (UUIDv7) |
| report_no | varchar(20) | Hayır | Gösterim numarası (BLD-YYYY-NNNNNN), benzersiz |
| type | varchar(30) | Hayır | UNSAFE_CONDITION, UNSAFE_ACT, NEAR_MISS, FAULT |
| status | varchar(20) | Hayır | SUBMITTED, UNDER_REVIEW, CONVERTED, DUPLICATE, REJECTED, CLOSED |
| description | text | Hayır | Çalışanın açıklaması (en fazla 2.000 karakter) |
| search_vector | tsvector | Hayır | Açıklamadan üretilen tam metin arama alanı |
| category_id | uuid | Evet | Kategori |
| equipment_id | uuid | Evet | Ekipman |
| site_id | uuid | Hayır | Tesis |
| location_id | uuid | Evet | Konumdan otomatik belirlenen alan |
| position | geometry(Point, 4326) | Hayır | Haritada seçilen nokta |
| location_note | varchar(200) | Evet | Serbest konum notu |
| reporter_id | uuid | Hayır | Bildirimi yapan kullanıcı |
| source | varchar(10) | Hayır | WEB, IOS, ANDROID |
| client_request_id | uuid | Hayır | Tekrar gönderimde mükerrer kaydı önleyen anahtar, benzersiz |
| reviewed_by | uuid | Evet | Değerlendiren İSG uzmanı |
| reviewed_at | timestamptz | Evet | Değerlendirme zamanı |
| rejection_reason | text | Evet | Ret gerekçesi; ret durumunda zorunlu |
| created_at, updated_at | timestamptz | Hayır | Oluşturma ve güncelleme zamanı |
| version | integer | Hayır | İyimser kilitleme sayacı |

### A.2 work_order (iş emri)

| Alan | Tip | Boş olabilir | Açıklama |
|---|---|---|---|
| id | uuid | Hayır | Birincil anahtar (UUIDv7) |
| wo_no | varchar(20) | Hayır | Gösterim numarası (IE-YYYY-NNNNNN), benzersiz |
| title | varchar(150) | Hayır | İSG uzmanının girdiği kısa başlık |
| description | text | Evet | Ek açıklama |
| status | varchar(20) | Hayır | OPEN, ASSIGNED, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED, RETURNED, CANCELLED |
| priority | varchar(2) | Hayır | P1, P2, P3, P4 |
| unit_id | uuid | Hayır | Sorumlu birim |
| assignee_id | uuid | Evet | Atanan birim personeli |
| category_id | uuid | Evet | Kategori |
| location_id | uuid | Evet | Alan |
| equipment_id | uuid | Evet | Ekipman |
| sla_policy_id | uuid | Hayır | Uygulanan termin politikası |
| response_due_at | timestamptz | Hayır | Müdahale termini |
| resolution_due_at | timestamptz | Hayır | Çözüm termini |
| interim_measure | text | Evet | Geçici önlem; P1'de zorunlu |
| resolution_note | text | Evet | Personelin çözüm notu; tamamlamada zorunlu |
| created_by | uuid | Hayır | İş emrini açan İSG uzmanı |
| started_at | timestamptz | Evet | İşin başlatıldığı zaman |
| resolved_at | timestamptz | Evet | İşin tamamlandığı zaman |
| closed_at | timestamptz | Evet | Kapanış zamanı |
| closed_by | uuid | Evet | Kapatan İSG uzmanı |
| reopen_count | smallint | Hayır | Geri gönderilme sayısı |
| created_at, updated_at | timestamptz | Hayır | Oluşturma ve güncelleme zamanı |
| version | integer | Hayır | İyimser kilitleme sayacı |
