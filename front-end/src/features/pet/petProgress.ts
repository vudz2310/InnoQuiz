import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../../store";
import { petApi } from "../../services/api/Pet.api";
import type { PetCollection } from "./pet.types";

const changeEvent = "quiz-pets-changed";
export function refreshPets() {
  window.dispatchEvent(new Event(changeEvent));
}
export const petStages = [0, 100, 300, 700];
export function getPetStage(xp: number) {
  return petStages.reduce(
    (last, value, index) => (xp >= value ? index : last),
    0,
  );
}
export function getPetProgress(xp: number) {
  const stage = getPetStage(xp),
    next = petStages[stage + 1];
  return next === undefined
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          ((xp - petStages[stage]) / (next - petStages[stage])) * 100,
        ),
      );
}
export function usePetCollection() {
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const [result, setResult] = useState<{
    userId: string;
    data: PetCollection | null;
    error: string | null;
  } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let disposed = false,
      request = 0;
    const load = () => {
      const current = ++request;
      petApi
        .collection()
        .then((data) => {
          if (!disposed && current === request)
            setResult({ userId, data, error: null });
        })
        .catch(() => {
          if (!disposed && current === request)
            setResult({
              userId,
              data: null,
              error: "Chưa tải được pet. Bạn hãy thử lại.",
            });
        });
    };
    load();
    window.addEventListener(changeEvent, load);
    return () => {
      disposed = true;
      window.removeEventListener(changeEvent, load);
    };
  }, [userId]);
  const current = result?.userId === userId ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: Boolean(userId && !current),
    signedIn: Boolean(userId),
    reload: refreshPets,
  };
}
