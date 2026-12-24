import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/status/computer";

export const messages = {
  "status.computer.state": "컴퓨터가 무엇을 하는지 보기",
  "status.computer.access": "컴퓨터 사용",
  "status.computer.search": "{computer}에서 파일 검색",
  "status.computer.folders": "{computer}에서 사용할 수 있는 폴더 확인",
  "status.computer.list": "{computer}의 폴더 내용 보기",
  "status.computer.read": "{computer}의 파일 읽기",
  "status.computer.open": "{computer}에서 항목 열기",
  "status.computer.run": "{computer}에서 명령 실행",
  "status.computer.write": "{computer}에 파일 쓰기",
  "status.computer.screenshot": "{computer}의 스크린샷 찍기",
  "status.computer.rename": "{computer} 이름 변경",
  "status.computer.use": "{computer}의 앱 사용",
  "status.computer.detail.path": "파일 또는 폴더",
  "status.computer.detail.words": "검색어",
  "status.computer.detail.target": "열 항목",
  "status.computer.detail.command": "명령",
  "status.computer.detail.folder": "폴더",
  "status.computer.detail.text": "텍스트",
  "status.computer.detail.name": "새 이름",
} as const satisfies PartialTranslation<typeof source>;
