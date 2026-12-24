import type { PartialTranslation } from "../../message";
import type { messages as source } from "../en/computerReporter";

export const messages = {
  "computerReporter.title": "이 컴퓨터",
  "computerReporter.loadFailed": "이 컴퓨터의 설정을 불러오지 못했어요.",
  "computerReporter.changeFailed": "변경 사항을 저장하지 못했어요.",
  "computerReporter.server.title": "이 컴퓨터의 상태를 보낼 곳",
  "computerReporter.server.description":
    "그곳의 에이전트는 접근 권한을 준 경우에만 상태를 볼 수 있어요. OpenBot이 실행 중일 때 작동해요. 창을 닫아도 계속 작동하게 하려면 설정에서 ‘OpenBot을 백그라운드에서 계속 실행’을 켜세요.",
  "computerReporter.server.off": "보내지 않음",
  "computerReporter.value.presence": "사용 중, 사용 안 함, 잠김, 절전",
  "computerReporter.value.battery": "배터리",
  "computerReporter.value.app": "맨 앞의 앱과 전체 화면",
  "computerReporter.value.title": "창 제목",
  "computerReporter.value.titleDetail": "이메일 제목이나 Chrome에서 연 페이지처럼 사적인 내용이 보일 수 있어요.",
  "computerReporter.value.tabs": "OpenBot 브라우저에 열린 탭",
  "computerReporter.value.call": "마이크 또는 카메라 사용 여부",
  "computerReporter.actions.title": "에이전트가 여기서 할 수 있는 일",
  "computerReporter.actions.off": "없음",
  "computerReporter.actions.folders": "선택한 폴더와 링크",
  "computerReporter.actions.everything": "모두",
  "computerReporter.actions.offDetail": "에이전트가 이 컴퓨터를 사용할 방법이 추가되지 않아요.",
  "computerReporter.actions.foldersDetail":
    "접근 권한이 있는 에이전트는 아래 폴더의 문서를 찾아 읽고 열 수 있으며 링크도 열 수 있어요. 루틴에서도 마찬가지예요.",
  "computerReporter.actions.everythingDetail":
    "접근 권한이 있는 에이전트는 명령을 실행하고, 파일을 변경하고, 앱을 사용할 수 있어요. 루틴에서도 마찬가지예요. 숨은 지시가 담긴 이메일 때문에 에이전트가 이 컴퓨터에서 어떤 작업을 할 수도 있어요.",
  "computerReporter.folders.title": "선택한 폴더",
  "computerReporter.folders.none": "선택한 폴더 없음",
  "computerReporter.folders.add": "폴더 추가",
  "computerReporter.folders.remove": "{folder} 제거",
} as const satisfies PartialTranslation<typeof source>;
