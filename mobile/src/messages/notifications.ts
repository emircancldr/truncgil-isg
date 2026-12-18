/** The texts of the notification center; part of `tr`. */
export const notifications = {
  title: "Bildirimler",
  unreadCount: (count: number) =>
    count === 0 ? "Okunmamış bildirim yok" : `${count} okunmamış bildirim`,
  readAll: "Tümünü okundu işaretle",
  filter: "Bildirimler",
  tabs: { all: "Tümü", unread: "Okunmamış" },
  empty: {
    all: "Henüz bildiriminiz yok. Bir kayıtta sizi ilgilendiren bir şey olduğunda burada görünecek.",
    unread: "Okunmamış bildiriminiz yok.",
  },
  loadError: "Bildirimler yüklenemedi.",
  unread: "Okunmadı",
  fallbackTitle: "Yeni bildirim",
  ago: {
    now: "Az önce",
    minutes: (n: number) => `${n} dk önce`,
    hours: (n: number) => `${n} sa önce`,
    days: (n: number) => `${n} gün önce`,
  },
};
