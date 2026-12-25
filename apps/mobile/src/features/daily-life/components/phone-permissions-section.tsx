import type { DailySource } from "@openbot/contracts/daily-life";
import { DAILY_PERMISSION_TEXT, DAILY_SOURCE_TEXT, type MobileTextKey } from "@openbot/i18n/mobile";
import { Typography } from "heroui-native";
import type { PropsWithChildren } from "react";
import { Linking } from "react-native";
import { SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { useText } from "@/shared/lib/text";
import type { DailyLifeStatus } from "../model/phone-status";

type Permission = DailyLifeStatus["systemPermissions"][number];

function nameKey(source: DailySource): MobileTextKey {
  return source === "messages" ? "mobile.settings.notifications.title" : DAILY_SOURCE_TEXT[source];
}

function locationKeys({ alwaysLocation, approximateLocation, backgroundRefreshOff }: DailyLifeStatus): MobileTextKey[] {
  const missing: MobileTextKey[] = [];
  if (alwaysLocation !== "allowed") missing.push("mobile.dailyLife.permissions.whileUsing");
  if (approximateLocation) missing.push("mobile.dailyLife.sources.approximate");
  if (backgroundRefreshOff) missing.push("mobile.dailyLife.sources.backgroundOff");
  return missing;
}

function stateKeys({ source, permission }: Permission, status: DailyLifeStatus): MobileTextKey[] {
  if (source === "location" && permission === "limited") return locationKeys(status);
  if (permission === "allowed") {
    if (source === "location") return ["mobile.dailyLife.permissions.always"];
    if (source === "health") return ["mobile.dailyLife.permissions.healthAsked"];
  }
  return [DAILY_PERMISSION_TEXT[permission]];
}

function isRefused({ permission }: Permission): boolean {
  return permission === "denied" || permission === "limited";
}

export function PhonePermissionsSection({
  status,
  title,
  about,
  namesUnasked = true,
  unanswered,
  children,
}: PropsWithChildren<{
  status: DailyLifeStatus;
  title?: string;
  about?: string;
  namesUnasked?: boolean;
  unanswered: readonly DailySource[];
}>) {
  const { t } = useText();
  const { systemPermissions } = status;
  const notes = [
    about,
    unanswered.length > 0
      ? t("mobile.dailyLife.permissions.unanswered", {
          sources: unanswered.map((source) => t(nameKey(source))).join(", "),
        })
      : undefined,
    systemPermissions.some(isRefused) ? t("mobile.dailyLife.permissions.change") : undefined,
  ];
  return (
    <SettingsSection title={title} footer={notes.filter(Boolean).join("\n") || undefined}>
      {systemPermissions.map((item) => (
        <SettingsRow
          key={item.source}
          supportingText={
            namesUnasked || item.permission !== "notAsked"
              ? stateKeys(item, status)
                  .map((key) => t(key))
                  .join("\n")
              : undefined
          }
          onPress={isRefused(item) ? () => void Linking.openSettings() : undefined}
        >
          <Typography.Paragraph>{t(nameKey(item.source))}</Typography.Paragraph>
        </SettingsRow>
      ))}
      {children}
    </SettingsSection>
  );
}
