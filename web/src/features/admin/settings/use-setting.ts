import {
  getGetCompanyQueryKey,
  getListSettingsQueryKey,
  updateSetting,
  type SettingView,
} from "@isg/api-client";

import { ifMatch } from "@/features/isg/command-error";
import { useCommand } from "@/features/isg/use-command";

/** The company's name is a setting too, so what shows it is reloaded with the settings. */
const REFRESH = [getListSettingsQueryKey(), getGetCompanyQueryKey()];

/** Changes one setting; a conflict reloads the value the other person saved. */
export function useSetting(setting: SettingView, onSaved?: () => void) {
  return useCommand({
    send: (value: string | number | boolean) =>
      updateSetting(setting.key ?? "", { value }, { headers: ifMatch(setting.version) }),
    refresh: REFRESH,
    onDone: onSaved,
  });
}
