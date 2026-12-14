import type { Metadata } from "next";
import { Suspense } from "react";

import { UserList } from "@/features/admin/users/user-list";

export const metadata: Metadata = { title: "Kullanıcılar" };

export default function UsersPage() {
  return (
    <Suspense>
      <UserList />
    </Suspense>
  );
}
