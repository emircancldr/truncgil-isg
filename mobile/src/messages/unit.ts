/** The texts of the unit manager's desk, as the web panel words them; part of `tr`. */
export const unit = {
  work: {
    status: "İş durumu",
    unit: "Birim",
    allUnits: "Tüm birimler",
    noTeam:
      "Yönettiğiniz aktif bir birim yok. Birim sorumlusu olarak tanımlandığınızda işler burada görünecek.",
    tabs: {
      waiting: "Atama bekliyor",
      assigned: "Atandı",
      active: "Çalışılıyor",
      review: "Doğrulamada",
      returned: "İade edildi",
    },
    empty: {
      waiting: "Atama bekleyen iş yok.",
      assigned: "Atanmış ama başlanmamış iş yok.",
      active: "Şu an üzerinde çalışılan iş yok.",
      review: "İSG doğrulaması bekleyen iş yok.",
      returned: "İSG'ye iade edilmiş iş yok.",
    },
    assignee: (name: string) => `Sorumlu: ${name}`,
    unassigned: "Henüz atanmadı",
  },
  manage: {
    step: "Birim işlemi",
    assign: "Ata",
    reassign: "Yeniden ata",
    return: "İade et",
  },
  assign: {
    members: "Kime atansın?",
    current: "Şu an bu kişide",
    active: (count: number) => (count === 0 ? "Boşta" : `${count} aktif iş`),
    noMembers: "Bu birimde atanabilecek aktif personel yok.",
    teamLoading: "Ekip yükleniyor…",
    teamError: "Ekip bilgisi yüklenemedi. Sayfayı yenileyip yeniden deneyin.",
    choose: "Atanacak kişiyi seçin.",
  },
  return: {
    reason: "İade gerekçesi",
    hint: "İş emri İSG uzmanına döner; uzman doğru birime yönlendirir ya da iptal eder. İşin neden biriminize ait olmadığını yazın.",
    reasonRequired: "Gerekçe yazın.",
    submit: "İSG'ye iade et",
  },
};
