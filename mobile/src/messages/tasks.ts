/** The texts of the unit's work and the person's tasks, as the web panel words them; part of `tr`. */
export const tasks = {
  list: {
    status: "Görev durumu",
    tabs: { active: "Aktif", done: "Tamamlanan" },
    empty: {
      active: "Üzerinizde açık görev yok. Size bir iş atandığında burada görünecek.",
      done: "Henüz tamamladığınız bir görev yok.",
    },
  },
  due: {
    response: (at: string) => `Müdahale termini: ${at}`,
    resolution: (at: string) => `Çözüm termini: ${at}`,
    overdue: (at: string) => `Termin geçti: ${at}`,
  },
  task: {
    back: "Geri",
    notFound: "Görev bulunamadı; size atanmamış ya da kaldırılmış olabilir.",
    loadError: "Görev yüklenemedi.",
    interim: "Geçici önlem",
    onHold: (reason: string) => `Beklemede: ${reason}`,
    reportedText: "Bildirimde yazılan",
    place: "Yer",
    reportPhotos: "Bildirilen durum",
    location: "Konum",
    locationNote: "Konum notu",
    repair: "Onarım",
  },
  holdReasons: {
    MATERIAL: "Malzeme bekleniyor",
    APPROVAL: "Onay bekleniyor",
    CONTRACTOR: "Yüklenici bekleniyor",
    PRODUCTION_STOP: "Üretimin durması bekleniyor",
    OTHER: "Diğer",
  } as Record<string, string>,
  priority: { P1: "Kritik", P2: "Yüksek", P3: "Orta", P4: "Düşük" } as Record<string, string>,
};
