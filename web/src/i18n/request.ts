import { getRequestConfig } from "next-intl/server";

/**
 * The app speaks Turkish only for now, so there is no locale in the URL; adding a language later
 * means a second messages file and a locale from the user's settings here.
 */
export const LOCALE = "tr";
export const TIME_ZONE = "Europe/Istanbul";

export default getRequestConfig(async () => ({
  locale: LOCALE,
  timeZone: TIME_ZONE,
  messages: (await import("../../messages/tr.json")).default,
}));
