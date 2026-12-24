import { router } from "expo-router";

import type { Target } from "./target";

const SCREENS = {
  report: "/bildirim/[id]",
  review: "/inceleme/[id]",
  task: "/gorev/[id]",
  verify: "/dogrulama/[id]",
} as const satisfies Record<Target["kind"], string>;

/** Shows the report or work order a notification is about. */
export const openTarget = ({ kind, id }: Target) =>
  router.navigate({ pathname: SCREENS[kind], params: { id } });
