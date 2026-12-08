import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useSelector } from "react-redux";
import { PawPrint } from "lucide-react";
import type { RootState } from "../../store";
import { usePetCollection } from "./petProgress";
import PetPortrait from "./PetPortrait";
import {
  clampPetPosition,
  nextPetPhrase,
  petBubblePosition,
  PET_CORRECT_EVENT,
  readFloatingPetSettings,
} from "./floatingPet";
import type { PetCorrectAnswer, PetPoint } from "./floatingPet";

const PetScene = lazy(() => import("./PetScene"));
const viewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

function FloatingCompanion({ userId }: { userId: string }) {
  const storageKey = `quiz-floating-pet:${userId}`;
  const [settings, setSettings] = useState(() => {
    try {
      return readFloatingPetSettings(
        localStorage.getItem(storageKey),
        viewport(),
      );
    } catch {
      return readFloatingPetSettings(null, viewport());
    }
  });
  const { data } = usePetCollection();
  const [speech, setSpeech] = useState<{
    text: string;
    petId?: string | null;
  } | null>(null);
  const [jump, setJump] = useState(0);
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origin: PetPoint;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const phraseIndexes = useRef({ hello: -1, correct: -1 });
  const seenAnswers = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      /* The pet still works without saved preferences. */
    }
  }, [settings, storageKey]);
  useEffect(() => {
    const resize = () =>
      setSettings((previous) => ({
        ...previous,
        position: clampPetPosition(previous.position, viewport()),
      }));
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const speak = useCallback(
    (kind: "hello" | "correct", reward?: PetCorrectAnswer) => {
      const phrase = nextPetPhrase(kind, phraseIndexes.current[kind]);
      phraseIndexes.current[kind] = phrase.index;
      setSpeech({
        text:
          phrase.text +
          (reward && reward.xp > 0 ? ` +${reward.xp} XP cho mình!` : ""),
        petId: reward?.petId,
      });
      setJump((value) => value + 1);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSpeech(null), 6500);
    },
    [],
  );
  useEffect(() => {
    const correct = (event: Event) => {
      const detail = (event as CustomEvent<PetCorrectAnswer>).detail;
      if (!detail?.sessionId || !detail.questionId) return;
      const key = `${detail.sessionId}:${detail.questionId}`;
      if (seenAnswers.current.has(key)) return;
      seenAnswers.current.add(key);
      speak("correct", detail);
    };
    window.addEventListener(PET_CORRECT_EVENT, correct);
    return () => window.removeEventListener(PET_CORRECT_EVENT, correct);
  }, [speak]);

  const active = data?.pets.find(
    (pet) => pet.id === (speech?.petId ?? data.activePetId),
  );
  if (!data || !active) return null;
  const name =
    data.catalog.find((item) => item.id === active.species)?.name ?? "Pet";
  function down(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    suppressClick.current = false;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: settings.position,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX,
      dy = event.clientY - current.startY;
    if (Math.hypot(dx, dy) > 6) current.moved = true;
    if (current.moved)
      setSettings((previous) => ({
        ...previous,
        position: clampPetPosition(
          { x: current.origin.x + dx, y: current.origin.y + dy },
          viewport(),
        ),
      }));
  }
  function up(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    suppressClick.current = drag.current.moved;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" || event.key === " ")
      suppressClick.current = false;
    const offset = {
      ArrowLeft: [-20, 0],
      ArrowRight: [20, 0],
      ArrowUp: [0, -20],
      ArrowDown: [0, 20],
    }[event.key];
    if (!offset) return;
    event.preventDefault();
    event.stopPropagation();
    setSettings((previous) => ({
      ...previous,
      position: clampPetPosition(
        {
          x: previous.position.x + offset[0],
          y: previous.position.y + offset[1],
        },
        viewport(),
      ),
    }));
  }
  const position = settings.position;
  if (settings.hidden)
    return (
      <button
        type="button"
        onClick={() =>
          setSettings((previous) => ({ ...previous, hidden: false }))
        }
        aria-label="Hiện pet đồng hành"
        className="fixed z-40 flex h-12 w-12 items-center justify-center rounded-full border border-indigo-200 bg-white text-indigo-700 shadow-lg dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200"
        style={{ left: position.x, top: position.y }}
      >
        <PawPrint size={23} />
      </button>
    );
  const bubble = petBubblePosition(position, viewport());
  return (
    <aside
      aria-label={`Pet đồng hành: ${name}`}
      className="fixed z-40 h-44 w-36 select-none"
      style={{ left: position.x, top: position.y }}
    >
      {speech && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="fixed z-10 w-56 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-indigo-200 bg-white px-4 py-3 text-sm font-medium leading-6 text-indigo-950 shadow-lg dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-100"
          style={{
            left: bubble.x,
            top: bubble.y,
            maxHeight: "min(160px, calc(100dvh - 24px))",
          }}
        >
          {speech.text}
        </div>
      )}
      {/* <div className="absolute right-0 top-0 z-10 flex rounded-full bg-white/95 text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
        <a
          href="/pets"
          aria-label="Mở nhà pet"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-950"
        >
          <Home size={15} />
        </a>
        <button
          type="button"
          onClick={() => {
            setSettings((previous) => ({ ...previous, hidden: true }));
            setSpeech(null);
          }}
          aria-label="Thu gọn pet đồng hành"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-indigo-50 dark:hover:bg-indigo-950"
        >
          <Minus size={15} />
        </button>
      </div> */}
      <div className="pointer-events-none absolute inset-x-0 top-5">
        <Suspense
          fallback={
            <PetPortrait species={active.species} className="h-36 w-36" />
          }
        >
          <PetScene
            species={active.species}
            stage={active.stage}
            compact
            showControls={false}
            jumpSignal={jump}
          />
        </Suspense>
      </div>
      <button
        type="button"
        aria-label={`Chơi với ${name}. Kéo để di chuyển hoặc dùng phím mũi tên.`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={(event) => {
          up(event);
          suppressClick.current = true;
        }}
        onKeyDown={keyboard}
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          speak("hello");
        }}
        className="absolute inset-x-0 bottom-0 top-9 cursor-grab rounded-2xl active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-indigo-500"
        style={{ touchAction: "none" }}
      >
        <span className="sr-only">
          Chạm để trò chuyện, kéo để di chuyển pet
        </span>
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white/90 px-2 py-1 text-[10px] text-slate-600 dark:bg-slate-900 dark:text-slate-300"
      >
        {/* <Grip size={11} /> Kéo hoặc chạm */}
      </span>
    </aside>
  );
}
export default function FloatingStudyPet() {
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  return userId ? <FloatingCompanion key={userId} userId={userId} /> : null;
}
