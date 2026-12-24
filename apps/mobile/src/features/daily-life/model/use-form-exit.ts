import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useDiscardGuard } from "@/shared/lib/use-discard-guard";

export function useFormExit(dirty: boolean, pending: boolean) {
  const [finished, setFinished] = useState(false);
  useDiscardGuard(!finished && (dirty || pending), { busy: () => pending });
  useEffect(() => {
    if (finished) router.back();
  }, [finished]);
  return { finished, finish: useCallback(() => setFinished(true), []) };
}
