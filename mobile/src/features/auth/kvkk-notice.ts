/**
 * Privacy notice (KVKK aydınlatma metni) shown at first login (implementation plan, section
 * 13.4). This is a template in line with Law No. 6698, article 10: the company's legal team
 * must review it and fill in the data controller's details before going live. The same text as in
 * the web panel (web/src/features/auth/kvkk-notice.ts); a test keeps the two equal.
 */
export const KVKK_NOTICE = {
  title: "Trunçgil İSG Raporlama Sistemi Aydınlatma Metni",
  sections: [
    {
      heading: "Veri sorumlusu",
      body: "6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında kişisel verileriniz, işvereniniz tarafından veri sorumlusu sıfatıyla, iş sağlığı ve güvenliği süreçlerinin yürütülmesi amacıyla işlenir.",
    },
    {
      heading: "İşlenen kişisel veriler",
      body: "Kimlik ve iletişim bilgileriniz (ad soyad, sicil numarası, e-posta, telefon, unvan, birim), sisteme giriş kayıtlarınız, oluşturduğunuz tehlike bildirimleri ve bunlara eklediğiniz fotoğraf, video ve ses kayıtları, bildirim sırasında paylaştığınız konum bilgisi ve iş emirleri üzerindeki işlemleriniz.",
    },
    {
      heading: "İşleme amaçları",
      body: "Sahadaki tehlikelerin bildirilmesi, değerlendirilmesi ve giderilmesi; iş emirlerinin atanması, izlenmesi ve terminlerinin takibi; ilgili kişilere bildirim gönderilmesi; iş sağlığı ve güvenliği mevzuatından doğan kayıt ve raporlama yükümlülüklerinin yerine getirilmesi; sistem güvenliğinin sağlanması ve yetkisiz erişimin önlenmesi.",
    },
    {
      heading: "Hukuki sebepler",
      body: "Kişisel verileriniz KVKK'nın 5. maddesinde yer alan hukuki yükümlülüğün yerine getirilmesi (6331 sayılı İş Sağlığı ve Güvenliği Kanunu), iş sözleşmesinin ifası ve veri sorumlusunun meşru menfaati sebeplerine dayanılarak işlenir.",
    },
    {
      heading: "Aktarım",
      body: "Kişisel verileriniz yalnızca yukarıdaki amaçlar için ve gerektiği ölçüde; işvereninizin yetkili birimleriyle, mevzuatın gerektirdiği hallerde yetkili kamu kurumlarıyla ve sistemin barındırıldığı hizmet sağlayıcılarla paylaşılabilir. Bulut tabanlı yapay zekâ özellikleri yalnızca firma onayıyla açılır ve bu özelliklerde kişisel veri gönderilmez.",
    },
    {
      heading: "Saklama süresi",
      body: "Kişisel verileriniz sistem ayarlarında belirlenen saklama süresi boyunca tutulur; süresi dolan kişisel veriler anonimleştirilir, iş sağlığı ve güvenliği kaydının kendisi korunur. Kişisel verilere erişim ve kişisel verilerde yapılan değişiklikler denetim kaydında tutulur.",
    },
    {
      heading: "Haklarınız",
      body: "KVKK'nın 11. maddesi uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, eksik veya yanlış işlenmişse düzeltilmesini, şartları oluştuğunda silinmesini veya yok edilmesini isteme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz. Başvurularınızı işvereninizin insan kaynakları veya kişisel veri başvuru kanalı üzerinden iletebilirsiniz.",
    },
  ],
} as const;
