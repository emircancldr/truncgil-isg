/**
 * Every screen of the web app with the permissions that open it (implementation plan, section
 * 11.1). One list drives the sidebar and the route check in proxy.ts, so a menu entry and its
 * guard cannot drift apart. Permissions come from the access token's `perms` claim; the API
 * checks them again on every call.
 */
export type IconName =
  | "home"
  | "report-new"
  | "reports"
  | "inbox"
  | "review"
  | "verify"
  | "unit"
  | "tasks"
  | "dashboard"
  | "map"
  | "users"
  | "roles"
  | "organization"
  | "site"
  | "qr"
  | "settings"
  | "audit";

export type MenuItem = {
  href: string;
  /** Key under `nav.items` in messages/tr.json. */
  label: string;
  icon: IconName;
  /** Any one of these opens the screen; empty means every signed-in user. */
  anyOf: readonly string[];
  /** Plan day that builds the screen; until then it shows a placeholder. */
  day: number;
};

export type MenuSection = {
  /** Key under `nav.sections`. */
  id: "general" | "ohs" | "unit" | "analytics" | "admin";
  items: readonly MenuItem[];
};

export const MENU: readonly MenuSection[] = [
  {
    id: "general",
    items: [
      { href: "/", label: "home", icon: "home", anyOf: [], day: 11 },
      {
        href: "/bildirimler/yeni",
        label: "newReport",
        icon: "report-new",
        anyOf: ["report.create"],
        day: 12,
      },
      {
        href: "/bildirimlerim",
        label: "myReports",
        icon: "reports",
        anyOf: ["report.read.own"],
        day: 12,
      },
      { href: "/bildirim-merkezi", label: "inbox", icon: "inbox", anyOf: [], day: 13 },
    ],
  },
  {
    id: "ohs",
    items: [
      {
        href: "/isg/degerlendirme",
        label: "review",
        icon: "review",
        anyOf: ["report.review"],
        day: 13,
      },
      {
        href: "/isg/dogrulama",
        label: "verify",
        icon: "verify",
        anyOf: ["workorder.verify"],
        day: 13,
      },
    ],
  },
  {
    id: "unit",
    items: [
      {
        href: "/birim/isler",
        label: "unitWork",
        icon: "unit",
        anyOf: ["workorder.assign"],
        day: 14,
      },
      { href: "/gorevlerim", label: "myTasks", icon: "tasks", anyOf: ["workorder.work"], day: 14 },
    ],
  },
  {
    id: "analytics",
    items: [
      {
        href: "/dashboard",
        label: "dashboard",
        icon: "dashboard",
        anyOf: ["analytics.read.all", "analytics.read.unit"],
        day: 15,
      },
      {
        href: "/harita",
        label: "map",
        icon: "map",
        anyOf: ["analytics.read.all", "analytics.read.unit"],
        day: 15,
      },
    ],
  },
  {
    id: "admin",
    items: [
      {
        href: "/yonetim/kullanicilar",
        label: "users",
        icon: "users",
        anyOf: ["admin.users"],
        day: 16,
      },
      { href: "/yonetim/roller", label: "roles", icon: "roles", anyOf: ["admin.roles"], day: 16 },
      {
        href: "/yonetim/organizasyon",
        label: "organization",
        icon: "organization",
        anyOf: ["admin.organization"],
        day: 16,
      },
      {
        href: "/yonetim/tesis",
        label: "site",
        icon: "site",
        anyOf: ["admin.organization"],
        day: 17,
      },
      {
        href: "/yonetim/qr-etiketleri",
        label: "qrLabels",
        icon: "qr",
        anyOf: ["admin.organization"],
        day: 17,
      },
      {
        href: "/yonetim/ayarlar",
        label: "settings",
        icon: "settings",
        anyOf: ["admin.settings"],
        day: 17,
      },
      {
        href: "/yonetim/denetim-kaydi",
        label: "audit",
        icon: "audit",
        anyOf: ["audit.read"],
        day: 17,
      },
    ],
  },
];

export const ALL_ITEMS: readonly MenuItem[] = MENU.flatMap((section) => section.items);

/** The last plan day whose screens are built; raise it as each day's screens land. */
export const LAST_BUILT_DAY = 15;

/** Whether the screen is still a placeholder that a later plan day builds. */
export function isPlanned(item: Pick<MenuItem, "day">): boolean {
  return item.day > LAST_BUILT_DAY;
}

export function canOpen(item: Pick<MenuItem, "anyOf">, perms: readonly string[]): boolean {
  return item.anyOf.length === 0 || item.anyOf.some((p) => perms.includes(p));
}

/** The sections and items this user may open; empty sections are left out. */
export function menuFor(perms: readonly string[]): MenuSection[] {
  return MENU.map((section) => ({
    ...section,
    items: section.items.filter((item) => canOpen(item, perms)),
  })).filter((section) => section.items.length > 0);
}

const isUnder = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

/** The screen a path belongs to: the longest matching entry, or undefined for other pages. */
export function itemFor(path: string): MenuItem | undefined {
  return ALL_ITEMS.filter((item) => isUnder(path, item.href)).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
}

/** Whether these permissions open the path. Paths outside the menu are not restricted here. */
export function mayVisit(path: string, perms: readonly string[]): boolean {
  const item = itemFor(path);
  return item === undefined || canOpen(item, perms);
}
