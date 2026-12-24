import { Typography } from "heroui-native";
import type { ReactNode } from "react";
import { useUniwind } from "uniwind";
import { RoutineActiveSwitch } from "@/features/agents/components/routine-active-switch";
import { SettingsRow } from "@/features/settings/components/settings-content";
import { SettingsPicker } from "@/features/settings/components/settings-controls";
import type { SettingsPickerProps } from "@/features/settings/components/settings-controls.types";

export function DailySwitchRow({
  label,
  supportingText,
  value,
  disabled,
  onChange,
}: {
  label: string;
  supportingText?: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <SettingsRow
      supportingText={supportingText}
      trailing={<RoutineActiveSwitch label={label} value={value} disabled={disabled} onValueChange={onChange} />}
    >
      <Typography.Paragraph>{label}</Typography.Paragraph>
    </SettingsRow>
  );
}

export function DailyPickerRow<T extends string | number>({
  label,
  description,
  value,
  options,
  disabled,
  onChange,
}: Pick<SettingsPickerProps<T>, "label" | "value" | "options" | "onChange"> & {
  description?: ReactNode;
  disabled: boolean;
}) {
  const { theme } = useUniwind();
  return (
    <SettingsRow
      description={description}
      trailing={
        <SettingsPicker
          value={value}
          options={options}
          enabled={!disabled}
          dark={theme === "dark"}
          label={label}
          onChange={onChange}
        />
      }
    >
      <Typography.Paragraph>{label}</Typography.Paragraph>
    </SettingsRow>
  );
}

export function DailyActionRow({
  label,
  danger = false,
  disabled = false,
  onPress,
}: {
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <SettingsRow disclosure={false} disabled={disabled} onPress={onPress}>
      <Typography.Paragraph className={danger ? "text-danger-text" : "text-accent"}>{label}</Typography.Paragraph>
    </SettingsRow>
  );
}

export function DailyGroupTitle({ children }: { children: string }) {
  return (
    <Typography type="body-xs" className="px-4 text-grouped-secondary">
      {children}
    </Typography>
  );
}

export function DailyNoteRow({ children }: { children: string }) {
  return (
    <SettingsRow>
      <Typography.Paragraph className="text-grouped-secondary">{children}</Typography.Paragraph>
    </SettingsRow>
  );
}
