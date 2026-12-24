import { useState } from "react";
import { type NewRoutineStart, RoutineEditor } from "@/features/agents/components/agent-record-editor";
import { RoutineTriggerPicker } from "@/features/agents/components/routine-trigger-picker";
import { type MobileAgent, useMobileWorkspaceSelector } from "@/features/workspace/context/mobile-workspace-context";
import { useDailyRoutines } from "../model/use-event-routines";
import { EventRoutineEditor } from "./event-routine-editor";

export function NewAgentRoutine({ agent, available }: { agent: MobileAgent; available: boolean }) {
  const { serverId } = agent;
  const webhook = useMobileWorkspaceSelector((workspace) => workspace.canManageEvents(serverId));
  const once = useMobileWorkspaceSelector((workspace) => workspace.canUseOnceRoutines(serverId));
  const daily = useDailyRoutines(agent, available);
  const [start, setStart] = useState<NewRoutineStart>();
  if (start?.choice === "event")
    return (
      <EventRoutineEditor
        agent={agent}
        available={available}
        start={{ name: start.name, instruction: start.instruction }}
        exceptions={daily.routines[0]?.exceptions}
        header={(typed) => (
          <RoutineTriggerPicker
            event
            value="event"
            webhook={webhook}
            once={once}
            disabled={!available}
            onSelect={(choice) => setStart({ ...typed, choice })}
          />
        )}
      />
    );
  return (
    <RoutineEditor
      agent={agent}
      available={available}
      start={start}
      onChooseEvent={daily.query.isSuccess ? (typed) => setStart({ ...typed, choice: "event" }) : undefined}
    />
  );
}
