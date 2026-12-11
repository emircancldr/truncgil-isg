import type { Metadata } from "next";
import { Suspense } from "react";

import { VerificationScreen } from "@/features/isg/verify/verification-screen";

export const metadata: Metadata = { title: "İş doğrulama" };

export default function VerificationScreenPage({ params }: PageProps<"/isg/dogrulama/[id]">) {
  return (
    <Suspense>
      <VerificationScreen params={params} />
    </Suspense>
  );
}
