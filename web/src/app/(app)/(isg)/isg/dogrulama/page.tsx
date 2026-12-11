import type { Metadata } from "next";

import { VerificationList } from "@/features/isg/verify/verification-list";

export const metadata: Metadata = { title: "Doğrulama" };

export default function VerificationPage() {
  return <VerificationList />;
}
