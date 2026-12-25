import { router } from "expo-router";
import { Button, Typography } from "heroui-native";
import { View } from "react-native";
import { SettingsContent } from "@/features/settings/components/settings-content";
import { haptics } from "@/shared/lib/haptics";
import { useText } from "@/shared/lib/text";
import { PhonePermissionsSection } from "../components/phone-permissions-section";
import { usePhonePermissions } from "../model/use-phone-permissions";

export function AllowPhoneScreen() {
  const { t } = useText();
  const { status, asking, unanswered, canAsk, allowAll } = usePhonePermissions();
  if (!status) return null;
  const close = () => {
    void haptics.impact("soft");
    router.back();
  };
  return (
    <SettingsContent>
      <Typography.Paragraph className="px-4">{t("mobile.dailyLife.permissions.about")}</Typography.Paragraph>
      <PhonePermissionsSection namesUnasked={false} status={status} unanswered={unanswered} />
      <View className="gap-1.5">
        {canAsk ? (
          <Button size="lg" className="rounded-full" isDisabled={asking} onPress={() => void allowAll()}>
            <Button.Label className="font-sans font-semibold">
              {t("mobile.dailyLife.permissions.allowAll")}
            </Button.Label>
          </Button>
        ) : null}
        <Button size="lg" variant="ghost" className="rounded-full" isDisabled={asking} onPress={close}>
          <Button.Label className="font-sans font-semibold">
            {t(canAsk ? "mobile.dailyLife.permissions.later" : "common.close")}
          </Button.Label>
        </Button>
      </View>
    </SettingsContent>
  );
}
