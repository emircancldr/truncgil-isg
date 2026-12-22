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
    reviewBody: (at: string) => `${at} tarihinden beri incelemede.`,
    convertedTitle: "İş emrine dönüştürüldü",
    convertedBody:
      "Onarım bu iş emri üzerinden takip ediliyor. İş tamamlandığında doğrulama listesine düşer.",
    linkedTitle: "Mevcut iş emrine bağlandı",
    linkedBody:
      "Aynı tehlike için açılmış iş emrine mükerrer olarak bağlandı; o iş kapanınca bu bildirim de kapanır.",
    rejectedTitle: "Reddedildi",
    closedTitle: "Giderildi",
  },
};
