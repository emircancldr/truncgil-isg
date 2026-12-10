import { NextResponse } from "next/server";

import { parseQrCode } from "@/features/report/qr/parse";

/**
 * Target of the printed QR labels (QR_BASE_URL = <web address>/r): a phone camera opens the
 * report form with the label's location and equipment filled in. Signed-out users go through
 * the login page first (proxy.ts) and come back here.
 */
export async function GET(request: Request, ctx: RouteContext<"/r/[code]">) {
  const { code } = await ctx.params;
  const parsed = parseQrCode(code);
  const target = parsed ? `/bildirimler/yeni?qr=${parsed}` : "/bildirimler/yeni";
  return NextResponse.redirect(new URL(target, request.url), 303);
}
