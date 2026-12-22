/** The texts of the OHS specialist's screens, as the web panel words them; part of `tr`. */
export const isg = {
  queue: {
    reportedAgo: (ago: string) => `Bildirildi: ${ago}`,
  },
  review: {
    notFound: "Bildirim bulunamadı.",
    loadError: "Bildirim yüklenemedi.",
    facts: {
      type: "Tür",
      category: "Kategori",
      place: "Yer",
      equipment: "Ekipman",
      reporter: "Bildiren",
      source: "Gönderildiği yer",
      reportedAt: "Bildirim zamanı",
      none: "Belirtilmemiş",
    },
    source: { WEB: "Web", IOS: "iOS uygulaması", ANDROID: "Android uygulaması" } as Record<
      string,
      string
    >,
    newTitle: "Yeni bildirim",
    newBody:
      "Bildirim henüz kimse tarafından ele alınmadı. İncelemeye aldığınızda bildiren kişi bunu görür ve karar adımları açılır.",
    start: "İncelemeye al",
    reviewTitle: "İncelemede",
    reviewBody: (at: string) =>
      `${at} tarihinden beri incelemede. İş emri açabilir, bildirimi açık bir işe bağlayabilir ya da reddedebilirsiniz.`,
    convertedTitle: "İş emrine dönüştürüldü",
    convertedBody:
      "Onarım bu iş emri üzerinden takip ediliyor. İş tamamlandığında doğrulama listesine düşer.",
    linkedTitle: "Mevcut iş emrine bağlandı",
    linkedBody:
      "Aynı tehlike için açılmış iş emrine mükerrer olarak bağlandı; o iş kapanınca bu bildirim de kapanır.",
    rejectedTitle: "Reddedildi",
    closedTitle: "Giderildi",
  },
  triage: {
    decision: "Karar",
    tabs: { convert: "Dönüştür", link: "Bağla", reject: "Reddet" },
    convert: {
      title: "İş emri başlığı",
      titleRequired: "Başlık yazın.",
      category: "Kategori",
      noCategory: "Kategorisiz",
      unit: "Sorumlu birim",
      chooseUnit: "Birim seçin",
      unitSearch: "Birim ara",
      unitsLoading: "Birimler yükleniyor…",
      unitNone: "Aramaya uyan birim yok.",
      unitRequired: "İşin gideceği birimi seçin.",
      suggested: "Kategoriden önerildi",
      priority: "Öncelik",
      resolveIn: (time: string) => `Çözüm: ${time}`,
      interim: "Geçici önlem",
      interimRequiredLabel: "Geçici önlem (P1 için zorunlu)",
      interimHint: "Onarım yapılana kadar riski azaltmak için alınan önlem.",
      interimPlaceholder: "Örn. Alan şeritle kapatıldı, pano enerjisi kesildi.",
      interimRequired: "Kritik (P1) işte geçici önlemi yazmalısınız.",
      dueTitle: "Hesaplanan terminler",
      responseDue: (at: string, time: string) => `Müdahale: ${at} (${time})`,
      resolutionDue: (at: string, time: string) => `Çözüm: ${at} (${time})`,
      duration: {
        minutes: (count: number) => `${count} dakika`,
        hours: (count: number) => `${count} saat`,
        days: (count: number) => `${count} gün`,
      },
      submit: "İş emri aç",
    },
    reject: {
      reason: "Ret gerekçesi",
      hint: "Bildiren kişi bu gerekçeyi görür; açık ve kibar yazın.",
      required: "Gerekçe yazmadan reddedemezsiniz.",
      submit: "Bildirimi reddet",
    },
    link: {
      search: "İş emri ara",
      searchHint: "İş emri no veya başlık",
      choose: "Bağlanacak iş emri",
      loading: "İş emirleri yükleniyor…",
      error: "İş emirleri yüklenemedi.",
      none: "Aramaya uyan açık iş emri yok.",
      hint: "Aynı tehlike için zaten açık bir iş varsa bildirimi ona bağlayın; iş kapanınca bu bildirim de kapanır.",
      required: "Bağlamak için bir iş emri seçin.",
      submit: "Seçilen işe bağla",
    },
  },
};
