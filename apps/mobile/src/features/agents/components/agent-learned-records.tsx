import {
  type CorrectionDraft,
  correctionVersion,
  LEARNED_RECORD_TEXT_LIMIT,
  type LearnedProofPlace,
  type LearnedRecordDetails,
  type LearnedRecordEntry,
  type LearnedRecordTarget,
} from "@openbot/contracts/ipc";
import {
  isPermissionRecord,
  LEARNED_CHANGE_TEXT,
  LEARNED_KIND_TEXT,
  LEARNED_PROOF_TEXT,
  type LearnedRecordNames,
  learnedAppliesText,
  learnedAudienceText,
  learnedRecordGroups,
  learnedRecordText,
  learnedStateText,
} from "@openbot/i18n/mobile";
import { router } from "expo-router";
import { Typography } from "heroui-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useUniwind } from "uniwind";
import { useChannelList } from "@/features/channels/components/use-channels";
import { useAgentViewOnly } from "@/features/servers/model/use-server-roles";
import { SettingsNote, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { type MobileAgent, useMobileWorkspaceActions } from "@/features/workspace/context/mobile-workspace-context";
import { AppSwitch } from "@/shared/components/app-switch";
import { SaveError } from "@/shared/components/save-error";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { SwitchHost } from "@/shared/components/switch-host";
import { showConfirmSheet } from "@/shared/lib/state-feedback";
import { useText } from "@/shared/lib/text";
import { useRecordAction, useRecordDraftGuard } from "./agent-record-editor";

type LearnedAgent = Pick<MobileAgent, "id" | "name" | "serverId">;

function useLearnedNames(agent: LearnedAgent): LearnedRecordNames {
  const channels = useChannelList(agent.serverId);
  return {
    agentName: agent.name,
    channelName: (channelId) => channels.find(({ id }) => id === channelId)?.name ?? null,
  };
}

export function LearnedRecordSections({
  agent,
  records,
}: {
  agent: LearnedAgent;
  records: readonly LearnedRecordEntry[];
}) {
  const { t, format, sourceText } = useText();
  const names = useLearnedNames(agent);
  const facts = (record: LearnedRecordEntry) =>
    [
      record.state === "active" && !record.quiet ? null : t(learnedStateText(record)),
      learnedAudienceText(t, record, names),
      learnedAppliesText(t, record),
      record.until
        ? t("learned.until", {
            date: format.date(new Date(record.until), { dateStyle: "medium", timeZone: "UTC" }),
          })
        : format.date(new Date(record.learnedAt), { dateStyle: "medium" }),
    ]
      .filter((fact) => fact !== null)
      .join(" · ");
  return learnedRecordGroups(records).map((group) => (
    <SettingsSection key={group.kind} title={t(LEARNED_KIND_TEXT[group.kind])}>
      {group.records.map((record) => (
        <SettingsRow
          key={record.id}
          supportingText={facts(record)}
          onPress={() =>
            router.push({
              pathname: "/agent-info/[agentId]/learned-record",
              params: { agentId: agent.id, serverId: agent.serverId, recordId: record.id },
            })
          }
        >
          <Typography.Paragraph {...(isPermissionRecord(record) ? {} : { numberOfLines: 3 })}>
            {learnedRecordText(record, sourceText)}
          </Typography.Paragraph>
        </SettingsRow>
      ))}
    </SettingsSection>
  ));
}

function openPlace(place: LearnedProofPlace, serverId: string): void {
  const { messageId } = place;
  const focusAt = String(Date.now());
  if (place.kind === "channel")
    router.dismissTo({ pathname: "/channel/[channelId]", params: { channelId: place.channelId, serverId } });
  else if (place.taskId === null)
    router.dismissTo({
      pathname: "/chat/[agentId]",
      params: { agentId: place.agentId, serverId, messageId, focusAt },
    });
  else
    router.dismissTo({
      pathname: "/task/[taskId]",
      params: { taskId: place.taskId, agentId: place.agentId, serverId, messageId, focusAt },
    });
}

export function LearnedRecordView({
  agent,
  details,
  available,
}: {
  agent: LearnedAgent;
  details: LearnedRecordDetails;
  available: boolean;
}) {
  const { t, sourceText } = useText();
  const { theme } = useUniwind();
  const workspace = useMobileWorkspaceActions();
  const correct = useRecordAction();
  const change = useRecordAction();
  const [draft, setDraft] = useState<CorrectionDraft>();
  const [wasRefused, setWasRefused] = useState(false);
  const [finished, setFinished] = useState(false);
  const { record } = details;
  const viewOnly = useAgentViewOnly(agent.serverId, agent.id);
  const resting = record.state === "resting";
  const permission = isPermissionRecord(record);
  const text = draft?.text ?? record.text;
  const dirty = !resting && !permission && text.trim() !== record.text;
  const busy = correct.pending || change.pending;
  const disabled = !available || busy || finished || viewOnly;
  const target: LearnedRecordTarget = { agentId: agent.id, recordId: record.id };
  useRecordDraftGuard(dirty && !finished, busy);
  useEffect(() => {
    if (finished) router.back();
  }, [finished]);
  const forget = () =>
    void change.run(
      () => workspace.forgetLearnedRecord(target, agent.serverId),
      () => setFinished(true),
    );
  return (
    <View className="gap-5">
      {resting || permission ? (
        <SettingsSection>
          <SettingsRow>
            <Typography.Paragraph selectable>{learnedRecordText(record, sourceText)}</Typography.Paragraph>
          </SettingsRow>
        </SettingsSection>
      ) : (
        <SheetFormField
          label={t(LEARNED_KIND_TEXT[record.kind])}
          appearance="soft"
          multiline
          value={text}
          editable={!disabled}
          maxLength={LEARNED_RECORD_TEXT_LIMIT}
          onChangeText={(value) =>
            setDraft((current) => (value === record.text ? undefined : { text: value, base: current?.base ?? record }))
          }
        />
      )}
      {dirty && draft && draft.base.text !== record.text ? (
        <SettingsNote>{t("learned.changedMeanwhile", { text: record.text })}</SettingsNote>
      ) : null}
      <SheetSaveAction
        dirty={dirty}
        canSave={!disabled && Boolean(text.trim())}
        pending={correct.pending}
        onSave={() =>
          void correct.run(async () => {
            const typed = { text: text.trim(), base: draft?.base ?? record };
            const version = wasRefused ? record.version : correctionVersion(typed, record);
            setWasRefused(true);
            await workspace.correctLearnedRecord({ ...target, text: typed.text, version }, agent.serverId);
            setWasRefused(false);
            setDraft(undefined);
          })
        }
      />
      <SaveError error={correct.error} cause={correct.cause} />
      <LearnedFacts agent={agent} details={details} />
      <SettingsSection footer={permission ? t("learned.withdraw.note", { name: agent.name }) : null}>
        {resting || permission ? null : (
          <SettingsRow
            trailing={
              <SwitchHost matchContents colorScheme={theme === "dark" ? "dark" : "light"}>
                <AppSwitch
                  label={t("learned.mayBringUp")}
                  value={!record.quiet}
                  disabled={disabled}
                  onValueChange={(allowed) =>
                    void change.run(() =>
                      workspace.setLearnedRecordQuiet({ ...target, quiet: !allowed }, agent.serverId),
                    )
                  }
                />
              </SwitchHost>
            }
          >
            <Typography.Paragraph>{t("learned.mayBringUp")}</Typography.Paragraph>
          </SettingsRow>
        )}
        {permission ? (
          <SettingsRow disclosure={false} disabled={disabled} onPress={forget}>
            <Typography.Paragraph className="text-accent">{t("learned.action.withdraw")}</Typography.Paragraph>
          </SettingsRow>
        ) : (
          <SettingsRow
            disclosure={false}
            disabled={disabled || dirty}
            onPress={() =>
              void change.run(() =>
                workspace.setLearnedRecordState({ ...target, state: resting ? "active" : "resting" }, agent.serverId),
              )
            }
          >
            <Typography.Paragraph className="text-accent">
              {t(resting ? "learned.action.return" : "learned.action.rest")}
            </Typography.Paragraph>
          </SettingsRow>
        )}
        {permission ? null : (
          <SettingsRow
            disclosure={false}
            disabled={disabled}
            onPress={() =>
              showConfirmSheet(t("mobile.agent.record.deleteMemoryTitle"), t("mobile.agent.record.deleteMemoryBody"), [
                { text: t("common.cancel"), style: "cancel" },
                { text: t("common.delete"), style: "destructive", onPress: forget },
              ])
            }
          >
            <Typography.Paragraph className="text-danger-text">
              {t("mobile.agent.record.deleteMemory")}
            </Typography.Paragraph>
          </SettingsRow>
        )}
      </SettingsSection>
      <SaveError error={change.error} cause={change.cause} />
      <LearnedNotes agent={agent} details={details} />
    </View>
  );
}

function LearnedFacts({ agent, details }: { agent: LearnedAgent; details: LearnedRecordDetails }) {
  const { t, format } = useText();
  const names = useLearnedNames(agent);
  const { record, since, reason } = details;
  const date = (value: string) => format.date(new Date(value), { dateStyle: "medium" });
  const day = (value: string | null) => value && format.date(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  const facts = [
    { label: t("learned.field.for"), value: learnedAudienceText(t, record, names) },
    { label: t("learned.field.where"), value: learnedAppliesText(t, record) },
    { label: t("learned.field.known"), value: date(record.learnedAt) },
    { label: t("learned.field.since"), value: day(since) },
    { label: t("learned.field.until"), value: day(record.until) },
    { label: t("learned.field.state"), value: t(learnedStateText(record)) },
    { label: t("learned.field.reason"), value: reason },
  ];
  return (
    <SettingsSection>
      {facts.map(({ label, value }) =>
        value ? (
          <SettingsRow key={label}>
            <Typography.Paragraph type="body-xs" className="text-grouped-secondary">
              {label}
            </Typography.Paragraph>
            <Typography.Paragraph>{value}</Typography.Paragraph>
          </SettingsRow>
        ) : null,
      )}
    </SettingsSection>
  );
}

function LearnedNotes({ agent, details }: { agent: LearnedAgent; details: LearnedRecordDetails }) {
  const { t, format } = useText();
  const date = (value: string) => format.date(new Date(value), { dateStyle: "medium" });
  return (
    <>
      {details.proofs.length > 0 ? (
        <SettingsSection title={t("learned.proof.title")}>
          {details.proofs.map(({ source, quote, saidAt, place }) => (
            <SettingsRow
              key={`${saidAt}:${quote}`}
              supportingText={t(LEARNED_PROOF_TEXT[source], { date: date(saidAt) })}
              accessibilityLabel={place ? `${quote}. ${t("learned.proof.open")}` : undefined}
              onPress={place ? () => openPlace(place, agent.serverId) : undefined}
            >
              <Typography.Paragraph>{quote}</Typography.Paragraph>
            </SettingsRow>
          ))}
        </SettingsSection>
      ) : null}
      {details.history.length > 0 ? (
        <SettingsSection title={t("learned.history.title")}>
          {details.history.map(({ kind, text, changedAt }) => (
            <SettingsRow
              key={`${kind}:${changedAt}`}
              supportingText={text ? t(LEARNED_CHANGE_TEXT[kind], { date: date(changedAt) }) : undefined}
            >
              <Typography.Paragraph>
                {text ?? t(LEARNED_CHANGE_TEXT[kind], { date: date(changedAt) })}
              </Typography.Paragraph>
            </SettingsRow>
          ))}
        </SettingsSection>
      ) : null}
    </>
  );
}
