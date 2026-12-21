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
  actions: {
    title: "Sıradaki adım",
    start: "İşe başla",
    startBody: "Sahaya gidip işe başladığınızda işaretleyin; müdahale süresi burada durur.",
    notYours: "Bu iş başka bir personele atanmış. İşe başlamak ve tamamlamak atanan kişiye ait.",
    step: "İşlem",
    tabs: { resolve: "Tamamla", hold: "Beklet" },
    holdReason: "Bekleme nedeni",
    holdNote: "Not",
    holdNoteHint: "Neyin beklendiğini ve ne zaman devam edilebileceğini yazın.",
    holdNoteRequired: '"Diğer" seçildiğinde bir not yazın.',
    hold: "Beklemeye al",
    resume: "İşe devam et",
    resumeBody: "Beklenen şey geldiyse işe devam edin; çözüm süresi kaldığı yerden işler.",
    photos: "Onarım sonrası fotoğraflar",
    photosHint:
      "En az 1, en fazla 5 fotoğraf. İSG uzmanı bunları bildirilen durumla karşılaştırır.",
    photosRequired: "En az bir onarım fotoğrafı ekleyin.",
    resolveNote: "Yapılan iş",
    resolveNoteHint: "Neyin onarıldığını ya da değiştirildiğini kısaca yazın.",
    noteRequired: "Yapılan işi yazın.",
    resolve: "İşi tamamla",
    resolved: "İş tamamlandı. İSG uzmanının doğrulaması bekleniyor.",
    closed: "İş doğrulandı ve kapatıldı.",
    nothing: "Bu iş üzerinde yapabileceğiniz bir işlem yok.",
  },
  /** Why a command was refused, by the API's answer. */
  errors: {
    conflict:
      "Bu kayıt siz bakarken başka biri tarafından değiştirildi. Güncel hâli yüklendi; kontrol edip yeniden deneyin.",
    transition: "Kaydın durumu değişmiş, bu işlem artık yapılamıyor. Güncel hâli yüklendi.",
    rule: "İşlem kurallara uymadığı için yapılamadı.",
    validation: "Formdaki bilgileri kontrol edin.",
    forbidden: "Bu işlem için yetkiniz yok.",
    notFound: "Kayıt bulunamadı; silinmiş ya da erişiminiz kaldırılmış olabilir.",
    rules: {
      EVIDENCE_REQUIRED: "Onarım fotoğrafı olmadan iş kapatılamaz.",
      NOTE_REQUIRED: "Bir not yazın.",
      SAME_ASSIGNEE: "İş zaten bu kişiye atanmış. Başka bir personel seçin.",
      INVALID_ASSIGNEE:
        "İş yalnızca birimin aktif bir üyesine atanabilir. Listeyi yenileyip yeniden seçin.",
      RESOLUTION_NOTE_REQUIRED: "Yapılan işi yazın.",
      INVALID_ATTACHMENT:
        "Fotoğraflardan biri kullanılamıyor (süresi dolmuş ya da başka bir işe ait). Kaldırıp yeniden ekleyin.",
      REASON_REQUIRED: "Gerekçe yazın.",
    } as Record<string, string>,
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
