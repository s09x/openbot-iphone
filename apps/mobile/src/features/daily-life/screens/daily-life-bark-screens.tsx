import { DAILY_LIMITS, type DailyBarkTarget, type DailyLifeState } from "@openbot/contracts/daily-life";
import { router, useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { useState } from "react";
import { SettingsContent, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { SaveError } from "@/shared/components/save-error";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { copyWithHaptic } from "@/shared/lib/clipboard";
import { showConfirmSheet } from "@/shared/lib/state-feedback";
import { useText } from "@/shared/lib/text";
import { DailyActionRow, DailyNoteRow, DailySwitchRow } from "../components/daily-rows";
import { DailyServerContent } from "../components/daily-server-content";
import { useDailyLifeChange } from "../model/use-daily-life";
import { useFormExit } from "../model/use-form-exit";

const DEVICE_KEY_LIMIT = 200;
const NEW_TARGET = { id: null, name: "", server: "", on: true, replies: false } as const;

export function DailyLifeBarkScreen() {
  const { t } = useText();
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  return (
    <DailyServerContent serverId={serverId}>
      {({ bark }, online) => (
        <SettingsContent>
          <SettingsSection footer={t("mobile.dailyLife.bark.about")}>
            {bark.length === 0 ? <DailyNoteRow>{t("mobile.dailyLife.bark.none")}</DailyNoteRow> : null}
            {bark.map(({ id, name, server, on }) => (
              <SettingsRow
                key={id}
                supportingText={server}
                value={on ? undefined : t("daily.level.off")}
                onPress={() =>
                  router.push({ pathname: "/settings/daily-life-bark-target", params: { serverId, targetId: id } })
                }
              >
                <Typography.Paragraph>{name}</Typography.Paragraph>
              </SettingsRow>
            ))}
            <DailyActionRow
              label={t("mobile.dailyLife.bark.add")}
              disabled={!online}
              onPress={() => router.push({ pathname: "/settings/daily-life-bark-target", params: { serverId } })}
            />
          </SettingsSection>
        </SettingsContent>
      )}
    </DailyServerContent>
  );
}

export function DailyLifeBarkTargetScreen() {
  const { t } = useText();
  const { serverId, targetId } = useLocalSearchParams<{ serverId: string; targetId?: string }>();
  const target = (state: DailyLifeState) => state.bark.find(({ id }) => id === targetId);
  return (
    <DailyServerContent serverId={serverId}>
      {(state, online) =>
        targetId && !target(state) ? (
          <SettingsContent>
            <SettingsSection>
              <DailyNoteRow>{t("mobile.dailyLife.gone")}</DailyNoteRow>
            </SettingsSection>
          </SettingsContent>
        ) : (
          <TargetForm key={targetId} serverId={serverId} target={target(state)} targets={state.bark} online={online} />
        )
      }
    </DailyServerContent>
  );
}

function TargetForm({
  serverId,
  target,
  targets,
  online,
}: {
  serverId: string;
  target?: DailyBarkTarget;
  targets: readonly DailyBarkTarget[];
  online: boolean;
}) {
  const { t } = useText();
  const { pending, failure, save, run } = useDailyLifeChange(serverId);
  const saved = target ?? NEW_TARGET;
  const [edits, setEdits] = useState<Partial<Omit<DailyBarkTarget, "id">>>({});
  const [deviceKey, setDeviceKey] = useState("");
  const draft = { ...saved, ...edits };
  const dirty =
    Boolean(deviceKey.trim()) ||
    draft.name.trim() !== saved.name ||
    draft.server.trim() !== saved.server ||
    draft.on !== saved.on ||
    draft.replies !== saved.replies;
  const { finished, finish } = useFormExit(dirty, pending);
  const disabled = !online || pending || finished;
  const edit = (change: typeof edits) => setEdits((current) => ({ ...current, ...change }));

  const store = async () => {
    const state = await save((calls) =>
      calls.saveBark({
        ...draft,
        name: draft.name.trim(),
        server: draft.server.trim(),
        deviceKey: deviceKey.trim() || null,
      }),
    );
    if (!state) return;
    setEdits({});
    setDeviceKey("");
    if (target) return;
    const created = state.bark.find(({ id }) => !targets.some((known) => known.id === id));
    if (created) router.setParams({ serverId, targetId: created.id });
  };
  const remove = async (id: string) => {
    if (await save((calls) => calls.removeBark({ id }))) finish();
  };

  return (
    <SettingsContent>
      <SheetSaveAction
        dirty={dirty}
        canSave={!disabled && Boolean(draft.name.trim() && draft.server.trim() && (target || deviceKey.trim()))}
        pending={pending}
        onSave={() => void store()}
      />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.bark.name")}
        placeholder={t("mobile.dailyLife.bark.namePlaceholder")}
        value={draft.name}
        editable={!disabled}
        maxLength={DAILY_LIMITS.name}
        onChangeText={(name) => edit({ name })}
      />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.bark.server")}
        placeholder={t("mobile.dailyLife.bark.serverPlaceholder")}
        value={draft.server}
        editable={!disabled}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        onChangeText={(server) => edit({ server })}
      />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.bark.deviceKey")}
        hint={t(target ? "mobile.dailyLife.bark.deviceKeySaved" : "mobile.dailyLife.bark.deviceKeyHint")}
        value={deviceKey}
        editable={!disabled}
        maxLength={DEVICE_KEY_LIMIT}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={setDeviceKey}
      />
      <SettingsSection>
        <DailySwitchRow
          label={t("mobile.dailyLife.bark.enabled")}
          value={draft.on}
          disabled={disabled}
          onChange={(on) => edit({ on })}
        />
        <DailySwitchRow
          label={t("mobile.dailyLife.bark.replies")}
          value={draft.replies}
          disabled={disabled}
          onChange={(replies) => edit({ replies })}
        />
      </SettingsSection>
      <SaveError failure={failure} />
      {target ? (
        <TargetActions
          serverId={serverId}
          target={target}
          disabled={disabled || dirty}
          run={run}
          onRemove={() => void remove(target.id)}
        />
      ) : null}
    </SettingsContent>
  );
}

function TargetActions({
  serverId,
  target,
  disabled,
  run,
  onRemove,
}: {
  serverId: string;
  target: DailyBarkTarget;
  disabled: boolean;
  run: ReturnType<typeof useDailyLifeChange>["run"];
  onRemove: () => void;
}) {
  const { t } = useText();
  const workspace = useMobileWorkspaceActions();
  const [done, setDone] = useState<"copied" | "sent" | null>(null);
  const { id, name } = target;
  const copyKey = () =>
    run(async () => {
      const { key } = await workspace.dailyLife(serverId, (calls) => calls.readBarkKey({ id }));
      copyWithHaptic(key);
      setDone("copied");
    });
  const test = () =>
    run(async () => {
      setDone(null);
      await workspace.dailyLife(serverId, (calls) => calls.testBark({ id }));
      setDone("sent");
    });
  return (
    <>
      <SettingsSection footer={t("mobile.dailyLife.bark.keySteps")}>
        <DailyActionRow
          label={t(done === "copied" ? "common.copied" : "mobile.dailyLife.bark.copyKey")}
          disabled={disabled}
          onPress={() => void copyKey()}
        />
      </SettingsSection>
      <SettingsSection footer={done === "sent" ? t("mobile.dailyLife.bark.testSent") : undefined}>
        <DailyActionRow
          label={t("mobile.dailyLife.bark.test")}
          disabled={disabled || !target.on}
          onPress={() => void test()}
        />
        <DailyActionRow
          danger
          label={t("mobile.dailyLife.bark.delete")}
          disabled={disabled}
          onPress={() =>
            showConfirmSheet(t("mobile.dailyLife.bark.deleteTitle", { name }), t("mobile.dailyLife.bark.deleteBody"), [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("mobile.dailyLife.phone.disconnect"), style: "destructive", onPress: onRemove },
            ])
          }
        />
      </SettingsSection>
    </>
  );
}
