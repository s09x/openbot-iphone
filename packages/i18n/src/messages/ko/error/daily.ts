import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/daily";

export const messages = {
  "error.daily.notReady": "지금은 이 서버에서 일상을 사용할 수 없어요.",
  "error.daily.updateServer": "일상을 사용하려면 서버를 업데이트하세요.",
  "error.daily.address": "https://로 시작하고 경로가 없는 주소를 입력하세요.",
  "error.daily.entryGone": "이 항목은 더 이상 존재하지 않아요.",
  "error.daily.noPhone": "이 서버에 연결된 iPhone이 없어요.",
  "error.daily.barkServer": "Bark 서버의 주소를 입력하세요. https://로 시작해요.",
  "error.daily.barkDeviceKey": "Bark 앱에 표시되는 기기 키를 입력하세요.",
  "error.daily.barkUnreachable": "Bark 서버에 연결할 수 없어요. 주소를 확인하세요.",
  "error.daily.barkRefused": "Bark 서버가 메시지를 받아들이지 않았어요. 기기 키를 확인하세요.",
  "error.daily.resultUnreadable": "서버가 iPhone의 응답을 읽지 못했어요.",
  "error.daily.invalid": "이 일상 요청은 올바르지 않아요.",
  "error.daily.tooManyExceptions": "에이전트 하나에 예외를 최대 {limit}개까지 둘 수 있어요. 먼저 하나를 제거하세요.",
  "error.daily.onPhone": "iPhone이 이 이벤트나 조건을 스스로 확인할 수 없어요.",
} as const satisfies PartialTranslation<typeof source>;
