import { router, useLocalSearchParams } from "expo-router";

import { Verification } from "@/features/isg/verification";

const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function VerificationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Verification id={id} onBack={back} />;
}
