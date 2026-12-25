import type { DailyLifeState } from "@openbot/contracts/daily-life";
import { router } from "expo-router";
import { Typography } from "heroui-native";
import { useState } from "react";
import {
  SettingsContent,
  SettingsNote,
  SettingsRow,
  SettingsSection,
} from "@/features/settings/components/settings-content";
import { LoadFailedView } from "@/shared/components/states/state-views";
import { signatureExpires } from "@/shared/lib/app-group";
import { ownBuild } from "@/shared/lib/own-build";
import { useText } from "@/shared/lib/text";
import { DailyAlarmsSection } from "../components/daily-alarms-section";
import {
  DailyConnectedSection,
  DailyConnectSection,
  DailyEndedSection,
  DailyOtherPhoneSection,
} from "../components/daily-connection-section";
import { DailyActionRow, DailyNoteRow, DailyPickerRow } from "../components/daily-rows";
import { DailySourcesSection } from "../components/daily-sources-section";
import { PhonePermissionsSection } from "../components/phone-permissions-section";
import { type DailyLifeStatus, usePairing, usePhoneStatus } from "../model/phone-status";
import {
  type DailyLifeServer,
  useCachedDailyLife,
  useDailyLifeServers,
  useDailyLifeState,
  useMissingServerText,
} from "../model/use-daily-life";
import { isThisPhone } from "../model/use-phone-connection";
import { usePhonePermissions } from "../model/use-phone-permissions";

export function DailyLifeScreen() {
  const { t, format } = useText();
  const servers = useDailyLifeServers();
  const status = usePhoneStatus();
  const [chosen, setChosen] = useState<string | null>(null);
  const connectedId = status?.serverId ?? null;
  const server =
    servers.find(({ id }) => id === (chosen ?? connectedId)) ?? servers.find(({ online }) => online) ?? servers[0];
  return (
    <SettingsContent>
      {status?.ended ? <DailyEndedSection ended={status.ended} /> : null}
      {status && connectedId !== null ? (
        <DailyConnectedSection
          serverId={connectedId}
          serverName={servers.find(({ id }) => id === connectedId)?.name}
          status={status}
        />
      ) : null}
      {server ? (
        <ServerDailyLife key={server.id} server={server} servers={servers} status={status} onChoose={setChosen} />
      ) : (
        <MissingServer />
      )}
      {status?.supported ? <PhonePermissions /> : null}
      {status && connectedId !== null ? <OwnAlarms serverId={connectedId} status={status} /> : null}
      {ownBuild && signatureExpires !== null ? (
        <SettingsNote>
          {t("mobile.dailyLife.certificate", {
            date: format.date(new Date(signatureExpires), { dateStyle: "medium" }),
          })}
        </SettingsNote>
      ) : null}
    </SettingsContent>
  );
}

function MissingServer() {
  const { t } = useText();
  const key = useMissingServerText();
  return (
    <SettingsSection>
      <DailyNoteRow>{t(key)}</DailyNoteRow>
    </SettingsSection>
  );
}

function PhonePermissions() {
  const { t } = useText();
  const { status, asking, unanswered, canAsk, allowAll } = usePhonePermissions();
  if (!status) return null;
  return (
    <PhonePermissionsSection
      title={t("mobile.dailyLife.permissions.title")}
      about={canAsk ? t("mobile.dailyLife.permissions.about") : undefined}
      status={status}
      unanswered={unanswered}
    >
      {canAsk ? (
        <DailyActionRow
          label={t("mobile.dailyLife.permissions.allowAll")}
          disabled={asking}
          onPress={() => void allowAll()}
        />
      ) : null}
    </PhonePermissionsSection>
  );
}

function OwnAlarms({ serverId, status }: { serverId: string; status: DailyLifeStatus }) {
  return <DailyAlarmsSection serverId={serverId} state={useCachedDailyLife(serverId)} status={status} />;
}

function ServerDailyLife({
  server,
  servers,
  status,
  onChoose,
}: {
  server: DailyLifeServer;
  servers: readonly DailyLifeServer[];
  status: DailyLifeStatus | null;
  onChoose: (serverId: string) => void;
}) {
  const { t } = useText();
  const isPairing = usePairing((state) => state.serverId !== null);
  const { online, query, state } = useDailyLifeState(server.id);
  return (
    <>
      {servers.length > 1 ? (
        <SettingsSection>
          <DailyPickerRow
            label={t("mobile.dailyLife.server")}
            value={server.id}
            options={servers.map(({ id, name }) => ({ value: id, label: name }))}
            disabled={isPairing}
            onChange={onChoose}
          />
        </SettingsSection>
      ) : null}
      {status?.supported && status.serverId === null ? (
        <DailyConnectSection server={server} otherPhone={state?.phone ?? null} />
      ) : null}
      {state ? (
        <LoadedDailyLife serverId={server.id} state={state} status={status} online={online} />
      ) : query.isError ? (
        <LoadFailedView
          title={t("mobile.dailyLife.loadFailed")}
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <SettingsSection>
          <DailyNoteRow>{t(online ? "common.loading" : "mobile.dailyLife.offline")}</DailyNoteRow>
        </SettingsSection>
      )}
    </>
  );
}

function LoadedDailyLife({
  serverId,
  state,
  status,
  online,
}: {
  serverId: string;
  state: DailyLifeState;
  status: DailyLifeStatus | null;
  online: boolean;
}) {
  const { t } = useText();
  const own = isThisPhone(state, status, serverId) ? status : null;
  const agents = new Set(state.access.filter(({ level }) => level !== "off").map(({ agentId }) => agentId)).size;
  const barkOn = state.bark.filter(({ on }) => on).length;
  const params = { serverId };
  return (
    <>
      <DailyOtherPhoneSection serverId={serverId} state={state} status={status} />
      <SettingsSection footer={t("mobile.dailyLife.address.use")}>
        <SettingsRow
          supportingText={
            state.address ??
            t(state.canChangeAddress ? "mobile.dailyLife.address.none" : "mobile.dailyLife.address.askAdmin")
          }
          onPress={
            state.canChangeAddress ? () => router.push({ pathname: "/settings/daily-life-address", params }) : undefined
          }
        >
          <Typography.Paragraph>{t("mobile.dailyLife.address.title")}</Typography.Paragraph>
        </SettingsRow>
      </SettingsSection>
      <DailySourcesSection serverId={serverId} state={state} status={own} online={online} />
      <SettingsSection>
        <SettingsRow
          value={agents > 0 ? t("mobile.dailyLife.access.agents", { count: agents }) : undefined}
          onPress={() => router.push({ pathname: "/settings/daily-life-access", params })}
        >
          <Typography.Paragraph>{t("mobile.dailyLife.access.title")}</Typography.Paragraph>
        </SettingsRow>
        <SettingsRow
          value={state.places.length > 0 ? String(state.places.length) : undefined}
          onPress={() => router.push({ pathname: "/settings/daily-life-places", params })}
        >
          <Typography.Paragraph>{t("mobile.dailyLife.places.title")}</Typography.Paragraph>
        </SettingsRow>
        <SettingsRow
          value={barkOn > 0 ? String(barkOn) : undefined}
          onPress={() => router.push({ pathname: "/settings/daily-life-bark", params })}
        >
          <Typography.Paragraph>{t("mobile.dailyLife.bark.title")}</Typography.Paragraph>
        </SettingsRow>
        <SettingsRow onPress={() => router.push({ pathname: "/settings/daily-life-activity", params })}>
          <Typography.Paragraph>{t("mobile.dailyLife.activity.title")}</Typography.Paragraph>
        </SettingsRow>
      </SettingsSection>
      {status?.serverId === serverId ? null : <DailyAlarmsSection serverId={serverId} state={state} status={null} />}
    </>
  );
}
