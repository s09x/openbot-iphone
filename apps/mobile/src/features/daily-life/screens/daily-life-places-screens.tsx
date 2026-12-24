import type { DailyLifeState, DailyPlace } from "@openbot/contracts/daily-life";
import { router, useLocalSearchParams } from "expo-router";
import { Typography } from "heroui-native";
import { useState } from "react";
import { readCurrentLocation } from "@/features/chat/model/location-request";
import { SettingsContent, SettingsRow, SettingsSection } from "@/features/settings/components/settings-content";
import { SaveError } from "@/shared/components/save-error";
import { SheetFormField } from "@/shared/components/sheet-form-field";
import { SheetSaveAction } from "@/shared/components/sheet-save-action";
import { showConfirmSheet, showPermissionSheet } from "@/shared/lib/state-feedback";
import { useText } from "@/shared/lib/text";
import { DailyActionRow, DailyNoteRow } from "../components/daily-rows";
import { DailyServerContent } from "../components/daily-server-content";
import {
  DAILY_PLACE_NAME_LIMIT,
  DAILY_RADIUS,
  dailyPosition,
  dailyPositionText,
  dailyRadius,
} from "../model/daily-position";
import { useDailyLifeChange } from "../model/use-daily-life";
import { useFormExit } from "../model/use-form-exit";

export function DailyLifePlacesScreen() {
  const { t, format } = useText();
  const { serverId } = useLocalSearchParams<{ serverId: string }>();
  return (
    <DailyServerContent serverId={serverId}>
      {({ places }, online) => (
        <SettingsContent>
          <SettingsSection>
            {places.length === 0 ? <DailyNoteRow>{t("mobile.dailyLife.places.none")}</DailyNoteRow> : null}
            {places.map(({ id, name, radius }) => (
              <SettingsRow
                key={id}
                supportingText={t("mobile.dailyLife.places.radiusAround", { radius: format.number(radius) })}
                onPress={() =>
                  router.push({ pathname: "/settings/daily-life-place", params: { serverId, placeId: id } })
                }
              >
                <Typography.Paragraph>{name}</Typography.Paragraph>
              </SettingsRow>
            ))}
            <DailyActionRow
              label={t("mobile.dailyLife.places.add")}
              disabled={!online}
              onPress={() => router.push({ pathname: "/settings/daily-life-place", params: { serverId } })}
            />
          </SettingsSection>
        </SettingsContent>
      )}
    </DailyServerContent>
  );
}

export function DailyLifePlaceScreen() {
  const { t } = useText();
  const { serverId, placeId } = useLocalSearchParams<{ serverId: string; placeId?: string }>();
  const place = (state: DailyLifeState) => state.places.find(({ id }) => id === placeId);
  return (
    <DailyServerContent serverId={serverId}>
      {(state, online) =>
        placeId && !place(state) ? (
          <SettingsContent>
            <SettingsSection>
              <DailyNoteRow>{t("mobile.dailyLife.gone")}</DailyNoteRow>
            </SettingsSection>
          </SettingsContent>
        ) : (
          <PlaceForm serverId={serverId} place={place(state)} online={online} />
        )
      }
    </DailyServerContent>
  );
}

function PlaceForm({ serverId, place, online }: { serverId: string; place?: DailyPlace; online: boolean }) {
  const { t, format } = useText();
  const { pending, failure, run, save } = useDailyLifeChange(serverId);
  const [saved] = useState(() => ({
    name: place?.name ?? "",
    position: place ? dailyPositionText(place) : "",
    radius: String(place?.radius ?? DAILY_RADIUS.usual),
  }));
  const [draft, setDraft] = useState(saved);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const position = dailyPosition(draft.position);
  const radius = dailyRadius(draft.radius);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const { finished, finish } = useFormExit(dirty, pending);
  const disabled = !online || pending || finished;

  const findPosition = () =>
    run(async () => {
      const reading = await readCurrentLocation(true);
      if (reading.status === "blocked") return showPermissionSheet("location");
      if (reading.status !== "found") throw new Error(t("mobile.dailyLife.places.hereFailed"));
      setAccuracy(reading.location.accuracyMeters);
      setDraft((current) => ({ ...current, position: dailyPositionText(reading.location) }));
    });
  const store = async () => {
    if (!position || radius === null) return;
    const input = { id: place?.id ?? null, name: draft.name.trim(), ...position, radius };
    if (await save((calls) => calls.savePlace(input))) finish();
  };
  const remove = async (id: string) => {
    if (await save((calls) => calls.removePlace({ id }))) finish();
  };

  return (
    <SettingsContent>
      <SheetSaveAction
        dirty={dirty}
        canSave={!disabled && Boolean(draft.name.trim() && position) && radius !== null}
        pending={pending}
        onSave={() => void store()}
      />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.places.name")}
        value={draft.name}
        editable={!disabled}
        maxLength={DAILY_PLACE_NAME_LIMIT}
        onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
      />
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.places.position")}
        placeholder={t("mobile.dailyLife.places.positionPlaceholder")}
        error={draft.position && !position ? t("mobile.dailyLife.places.positionInvalid") : undefined}
        hint={
          accuracy === null
            ? undefined
            : t("mobile.dailyLife.places.hereAccuracy", { accuracy: format.number(Math.round(accuracy)) })
        }
        value={draft.position}
        editable={!disabled}
        autoCorrect={false}
        onChangeText={(text) => {
          setAccuracy(null);
          setDraft((current) => ({ ...current, position: text }));
        }}
      />
      <SettingsSection>
        <DailyActionRow
          label={t("mobile.dailyLife.places.here")}
          disabled={disabled}
          onPress={() => void findPosition()}
        />
      </SettingsSection>
      <SheetFormField
        appearance="soft"
        label={t("mobile.dailyLife.places.radius")}
        error={radius === null ? t("mobile.dailyLife.places.radiusInvalid") : undefined}
        value={draft.radius}
        editable={!disabled}
        inputMode="numeric"
        onChangeText={(text) => setDraft((current) => ({ ...current, radius: text }))}
      />
      <SaveError failure={failure} />
      {place ? (
        <SettingsSection>
          <DailyActionRow
            danger
            label={t("mobile.dailyLife.places.delete")}
            disabled={disabled}
            onPress={() =>
              showConfirmSheet(
                t("mobile.dailyLife.places.deleteTitle", { name: place.name }),
                t("mobile.dailyLife.places.deleteBody"),
                [
                  { text: t("common.cancel"), style: "cancel" },
                  { text: t("common.delete"), style: "destructive", onPress: () => void remove(place.id) },
                ],
              )
            }
          />
        </SettingsSection>
      ) : null}
    </SettingsContent>
  );
}
