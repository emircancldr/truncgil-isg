import { router, useLocalSearchParams } from "expo-router";

import { TaskDetail } from "@/features/tasks/task-detail";

const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TaskDetail id={id} onBack={back} />;
}
