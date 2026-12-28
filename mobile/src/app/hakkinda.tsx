import { router } from "expo-router";

import { AboutScreen } from "@/features/about/about-screen";

const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function AboutRoute() {
  return <AboutScreen onBack={back} />;
}
