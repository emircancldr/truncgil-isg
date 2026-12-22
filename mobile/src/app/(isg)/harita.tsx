import { router } from "expo-router";

import { WorkMap } from "@/features/isg/work-map";

const open = (id: string) => router.navigate({ pathname: "/dogrulama/[id]", params: { id } });

export default function MapScreen() {
  return <WorkMap onOpen={open} />;
}
