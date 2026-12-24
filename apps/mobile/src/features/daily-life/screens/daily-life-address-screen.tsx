import type { DailyLifeState } from "@openbot/contracts/daily-life";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { SettingsContent } from "@/features/settings/components/settings-content";
import { SaveError } from "@/shared/components/save-error";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { useText } from "@/shared/lib/text";
import { dailyLife } from "../../../../modules/daily-life";
import { DailyServerContent } from "../components/daily-server-content";
import { contactServer, usePhoneStatus } from "../model/phone-status";
import { useDailyLifeChange } from "../model/use-daily-life";
import { useFormExit } from "../model/use-form-exit";
import { isThisPhone } from "../model/use-phone-connection";

export function DailyLifeAddressScreen() {
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  return (
    <DailyServerContent serverId={serverId}>
      {(state, online) => <AddressForm serverId={serverId} state={state} online={online} />}
    </DailyServerContent>
  );
}

function AddressForm({ serverId, state, online }: { serverId: string; state: DailyLifeState; online: boolean }) {
  const { t } = useText();
  const status = usePhoneStatus();
  const { pending, failure, run, apply } = useDailyLifeChange(serverId);
  const [draft, setDraft] = useState<string | null>(null);
  const address = draft ?? state.address ?? "";
  const dirty = address.trim() !== (state.address ?? "");
  const { finished, finish } = useFormExit(dirty, pending);
  const save = async () => {
    const saved = await run(async () => {
      const changed = await apply((calls) => calls.changeSettings({ address: address.trim() || null }));
      if (!isThisPhone(changed, status, serverId)) return;
      await dailyLife.changeAddress(changed.address);
      await contactServer();
    });
    if (saved) finish();
  };
  return (
    <SettingsContent>
      <SheetSaveAction dirty={dirty} canSave={online && !finished} pending={pending} onSave={() => void save()} />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.address.title")}
        hint={`${t("mobile.dailyLife.address.use")} ${t("mobile.dailyLife.address.empty")}`}
        placeholder={t("mobile.dailyLife.address.placeholder")}
        value={address}
        editable={!pending}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        onChangeText={setDraft}
      />
      <SaveError failure={failure} />
    </SettingsContent>
  );
}
