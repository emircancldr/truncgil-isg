import {
  BadgeCheck,
  Bell,
  Building2,
  ClipboardList,
  House,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Map,
  MapPinned,
  QrCode,
  ScrollText,
  Settings,
  ShieldAlert,
  SquarePen,
  Users,
  Wrench,
  type LucideProps,
} from "lucide-react";

import type { IconName } from "../menu";

const ICONS = {
  home: House,
  "report-new": SquarePen,
  reports: ClipboardList,
  inbox: Bell,
  review: ShieldAlert,
  verify: BadgeCheck,
  unit: Wrench,
  tasks: ListChecks,
  dashboard: LayoutDashboard,
  map: Map,
  users: Users,
  roles: KeyRound,
  organization: Building2,
  site: MapPinned,
  qr: QrCode,
  settings: Settings,
  audit: ScrollText,
} satisfies Record<IconName, unknown>;

export function NavIcon({ name, ...props }: { name: IconName } & LucideProps) {
  const Icon = ICONS[name];
  return <Icon aria-hidden {...props} />;
}
