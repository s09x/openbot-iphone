import { messages as common } from "./common";
import { messages as daily } from "./daily";
import { messages as followUps } from "./followUps";
import { messages as format } from "./format";
import { messages as language } from "./language";
import { messages as learned } from "./learned";

export const shared = {
  ...common,
  ...daily,
  ...followUps,
  ...format,
  ...language,
  ...learned,
} as const;
