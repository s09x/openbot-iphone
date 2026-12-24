import type { TranslatedLocale } from "./locale";
import { createTranslate, type MessageParams, type Translate } from "./message";
import { type AppMobileMessages, enMobile } from "./messages/en/mobile";
import { mobileCatalog } from "./mobile-catalogs";

export { APP_LANGUAGES, type AppLanguage, DEFAULT_APP_LANGUAGE, isAppLanguage } from "@openbot/contracts/app-language";
export {
  DAILY_ABILITY_TEXT,
  DAILY_ACTIVITY_STATE_TEXT,
  DAILY_COMPUTER_TEXT,
  DAILY_CONDITION_TEXT,
  DAILY_EVENT_TEXT,
  DAILY_LEVEL_TEXT,
  DAILY_LOUDNESS_HINT,
  DAILY_LOUDNESS_TEXT,
  DAILY_PERMISSION_TEXT,
  DAILY_RISK_TEXT,
  DAILY_SOURCE_TEXT,
  type DailyEventName,
  dailyActivityText,
  dailyClockText,
  dailyDurationText,
  dailyEventName,
  dailyEventSummary,
  dailyHealthTypeText,
  dailyHealthUnit,
  dailyLevelsOf,
} from "./daily-life";
export { type AppFormat, createFormat } from "./format";
export {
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
} from "./learned-records";
export { formatLocale, localeDirection, resolveLocale, TRANSLATED_LOCALES, type TranslatedLocale } from "./locale";
export { mcpLabel } from "./mcp-label";
export { MESSAGING_STATUS_LABELS, messagingNoticeDefaults } from "./messaging-status";
export { localizeSourceText, sourceText } from "./source-text";
export type { AppMobileMessages };

export type MobileTranslate = Translate<AppMobileMessages>;

export type MobileTextKey = {
  [Key in keyof AppMobileMessages]: Record<never, never> extends MessageParams<AppMobileMessages[Key]> ? Key : never;
}[keyof AppMobileMessages];

const translators = new Map<TranslatedLocale, MobileTranslate>();

export function mobileTranslateFor(locale: TranslatedLocale): MobileTranslate {
  const cached = translators.get(locale);
  if (cached) return cached;
  const translate = createTranslate({
    source: enMobile,
    translation: mobileCatalog(locale),
    locale,
    sourceLocale: "en",
  });
  translators.set(locale, translate);
  return translate;
}
