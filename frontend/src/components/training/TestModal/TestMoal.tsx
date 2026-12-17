import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  ListChecks,
  Loader2,
  MessageCircle,
  X,
  XCircle,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  getTestStatus,
  startTest,
  submitTest,
  type TestModuleKey,
} from "@/redux/features/TrainingTest/trainingTestSlice";
import {
  isRunning,
  type TestState,
} from "@/redux/features/TrainingTest/trainingTestApi";

type Props = {
  open: boolean;
  onClose: () => void;
  department: string;
  subDepartment: string;
  moduleKey: TestModuleKey | null;
  title: string;
};

type Phase = "loading" | "ready" | "running" | "done" | "error";
type Result = { correct: number; wrong: number; total: number };

const QUESTION_SECONDS = 30;

const primaryBtn =
  "rounded-xl bg-purple-700 px-7 py-2.5 text-sm font-bold text-white transition-colors hover:bg-purple-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryBtn =
  "rounded-xl border border-slate-300 px-7 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2";

/* ---------- Score helpers ---------- */

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);

// returns the first valid number found under the given keys
const pick = (o: Obj, keys: string[]): number | null => {
  for (const k of keys) {
    const v = o[k];
    if (v === null || v === undefined || v === "") continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
};

const CORRECT_KEYS = [
  "correctCount",
  "correct",
  "correctAnswers",
  "rightCount",
  "right",
  "obtained",
  "obtainedMarks",
  "marks",
  "score",
];
const WRONG_KEYS = [
  "wrongCount",
  "wrong",
  "wrongAnswers",
  "incorrectCount",
  "incorrect",
  "incorrectAnswers",
];
const TOTAL_KEYS = [
  "total",
  "totalQuestions",
  "questionCount",
  "totalMarks",
  "maxScore",
  "outOf",
];

/**
 * Finds correct / wrong / total in the backend response and its nested objects.
 * fallbackTotal: the question count, used when the response has no total.
 * Returns null if no score is found (a plain "Test submitted" screen is shown).
 */
const toResult = (x: unknown, fallbackTotal = 0): Result | null => {
  if (!isObj(x)) return null;

  const sources: Obj[] = [x];
  for (const k of ["result", "score", "summary", "data", "stats"]) {
    if (isObj(x[k])) sources.push(x[k] as Obj);
  }

  let correct: number | null = null;
  let wrong: number | null = null;
  let total: number | null = null;

  for (const s of sources) {
    if (correct === null) correct = pick(s, CORRECT_KEYS);
    if (wrong === null) wrong = pick(s, WRONG_KEYS);
    if (total === null) total = pick(s, TOTAL_KEYS);
  }

  if (correct === null) return null;

  if (total === null && wrong !== null) total = correct + wrong;
  if (total === null && fallbackTotal > 0) total = fallbackTotal;
  if (total === null || total <= 0) return null;

  return {
    correct,
    wrong: wrong ?? Math.max(0, total - correct),
    total,
  };
};

/* ---------- Result screen ---------- */

function ResultView({ result }: { result: Result | null }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (!result) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2 size={52} className="text-green-600" />
        <h4 className="text-xl font-black text-slate-800">Test submitted</h4>
        <p className="text-sm font-medium text-slate-500">
          Your answers have been saved.
        </p>
      </div>
    );
  }

  const pct = Math.round((result.correct / result.total) * 100);
  const tone =
    pct >= 70
      ? {
          ring: "stroke-green-500",
          text: "text-green-600",
          msg: "Great job! You cleared the test well.",
        }
      : pct >= 40
        ? {
            ring: "stroke-amber-500",
            text: "text-amber-600",
            msg: "Good effort. A little more practice will improve your score.",
          }
        : {
            ring: "stroke-red-500",
            text: "text-red-600",
            msg: "You need more practice. Please review the module again.",
          };

  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="10"
            className="stroke-slate-100"
          />
          <circle
            cx="60"
            cy="60"
            r={R}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            className={`${tone.ring} transition-[stroke-dashoffset] duration-1000 ease-out motion-reduce:transition-none`}
            strokeDasharray={C}
            strokeDashoffset={drawn ? C * (1 - pct / 100) : C}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-black tabular-nums text-slate-800">
            {pct}%
          </span>
          <span className={`text-sm font-bold tabular-nums ${tone.text}`}>
            {result.correct} of {result.total}
          </span>
        </div>
      </div>

      <div className="text-center">
        <h4 className="text-xl font-black text-slate-800">Test submitted</h4>
        <p className="mt-1 max-w-xs text-sm font-medium text-slate-500">
          {tone.msg}
        </p>
      </div>

      <div className="grid w-full max-w-sm grid-cols-2 divide-x divide-slate-200 rounded-xl bg-slate-50 py-3">
        <div className="flex items-center justify-center gap-2">
          <CheckCircle2 size={20} className="text-green-600" />
          <span className="text-xl font-black tabular-nums text-slate-800">
            {result.correct}
          </span>
          <span className="text-sm font-semibold text-slate-500">Correct</span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <XCircle size={20} className="text-red-600" />
          <span className="text-xl font-black tabular-nums text-slate-800">
            {result.wrong}
          </span>
          <span className="text-sm font-semibold text-slate-500">Wrong</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main modal ---------- */

export default function TestModal({
  open,
  onClose,
  department,
  subDepartment,
  moduleKey,
  title,
}: Props) {
  const dispatch = useAppDispatch();
  const [phase, setPhase] = useState<Phase>("loading");
  const [state, setState] = useState<TestState | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(QUESTION_SECONDS);
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const params = {
    department,
    subDepartment,
    moduleKey: moduleKey as TestModuleKey,
  };

  const show = (s: TestState) => {
    // Debug: if the score is missing, log the backend response here
    // console.log("TEST RESPONSE", s);
    setState(s);
    setSelected(null);
    if (isRunning(s)) {
      setRemaining(s.remainingSeconds);
      setPhase("running");
      return;
    }
    setResult(toResult(s, count));
    setPhase("done");
  };

  const run = async (action: () => Promise<TestState>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      show(await action());
    } catch (e) {
      setError(String(e));
      setPhase("error");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const start = () => run(() => dispatch(startTest(params)).unwrap());

  const next = () => {
    const q = isRunning(state) ? state : null;
    if (!q) return;
    const questionId = q.question.id;
    void run(() =>
      dispatch(submitTest({ ...params, questionId, selected })).unwrap(),
    );
  };
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    if (!open || !moduleKey) return;
    let cancelled = false;
    setPhase("loading");
    setState(null);
    setResult(null);
    dispatch(getTestStatus(params))
      .unwrap()
      .then((st) => {
        if (cancelled) return;
        setCount(st.questionCount);
        if (st.status === "submitted") {
          // console.log("TEST STATUS", st);
          setResult(toResult(st, st.questionCount));
          setPhase("done");
        } else if (st.status === "in_progress") void start();
        else setPhase("ready");
      })
      .catch((e) => {
        if (cancelled) return;
        setError(String(e));
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, moduleKey, department, subDepartment]);

  // 30 second timer per question, moves to the next one at 0
  useEffect(() => {
    const q = isRunning(state) ? state : null;
    if (phase !== "running" || !q) return;
    const deadline = Date.now() + q.remainingSeconds * 1000;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        clearInterval(t);
        nextRef.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [state, phase]);

  useEffect(() => {
    if (phase !== "running") return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase]);

  if (!open || !moduleKey || typeof document === "undefined") return null;

  const q = phase === "running" && isRunning(state) ? state : null;
  const urgent = remaining <= 10;
  const timeLeftPct = Math.min(100, (remaining / QUESTION_SECONDS) * 100);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg font-black text-slate-800">{title}</h3>
          {phase === "running" ? (
            <span
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-base font-black tabular-nums ${urgent ? "bg-red-50 text-red-600" : "bg-purple-50 text-purple-700"}`}
            >
              <Clock size={16} /> {remaining}s
            </span>
          ) : (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* time left for the current question */}
        {q && (
          <div className="h-1.5 shrink-0 bg-slate-100">
            <div
              className={`h-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none ${urgent ? "bg-red-500" : "bg-purple-600"}`}
              style={{ width: `${timeLeftPct}%` }}
            />
          </div>
        )}

        <div className="overflow-auto p-6 sm:p-8">
          {phase === "loading" && (
            <Loader2
              size={32}
              className="mx-auto animate-spin text-purple-700"
            />
          )}

          {phase === "ready" && (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="rounded-2xl bg-purple-50 p-4 text-purple-700">
                <ListChecks size={36} />
              </div>
              <h4 className="text-2xl font-black text-slate-800">
                Ready to take the test?
              </h4>
              <p className="max-w-sm text-sm font-medium leading-6 text-slate-500">
                You will get {QUESTION_SECONDS} seconds for each question. Once
                you start, you must complete the test.
              </p>
              <div className="flex gap-10 rounded-xl bg-slate-50 px-8 py-3 text-sm font-semibold text-slate-500">
                <p>
                  <span className="block text-xl font-black text-slate-800">
                    {count}
                  </span>
                  Questions
                </p>
                <p>
                  <span className="block text-xl font-black text-slate-800">
                    {QUESTION_SECONDS}s
                  </span>
                  Per question
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className={secondaryBtn}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || !count}
                  onClick={start}
                  className={primaryBtn}
                >
                  Start Test
                </button>
              </div>
            </div>
          )}

          {q && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-bold text-slate-500">
                  Question {q.index + 1} of {q.total}
                </p>
                <h4 className="mt-2 text-lg font-bold leading-7 text-slate-800">
                  {q.question.text}
                </h4>
              </div>

              <div className="space-y-2.5">
                {q.question.options.map((o, i) => {
                  const active = selected === i;
                  return (
                    <label
                      key={i}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm font-semibold text-slate-700 transition-colors focus-within:ring-2 focus-within:ring-purple-400 ${active ? "border-purple-600 bg-purple-50" : "border-slate-200 hover:border-purple-300"}`}
                    >
                      <input
                        type="radio"
                        name={`question-${q.question.id}`}
                        checked={active}
                        onChange={() => setSelected(i)}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${active ? "bg-purple-700 text-white" : "bg-slate-100 text-slate-500"}`}
                      >
                        {active ? (
                          <Check size={16} />
                        ) : (
                          String.fromCharCode(65 + i)
                        )}
                      </span>
                      {o}
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy || selected === null}
                  onClick={next}
                  className={`flex items-center gap-2 ${primaryBtn}`}
                >
                  {busy && <Loader2 size={16} className="animate-spin" />}
                  {q.index + 1 === q.total ? "Submit Test" : "Submit & Next"}
                </button>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="space-y-6">
              <ResultView result={result} />
              <div className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-green-400 bg-green-50 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
                  <MessageCircle size={20} />
                </span>
                <p className="text-sm font-bold leading-6 text-green-900">
                  Please take a screenshot of this screen and share it in your
                  training WhatsApp group.
                </p>
              </div>
              <div className="flex justify-center">
                <button type="button" onClick={onClose} className={primaryBtn}>
                  Close
                </button>
              </div>
            </div>
          )}

          {phase === "error" && (
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertTriangle size={40} className="text-red-600" />
              <p className="font-bold text-red-600">{error}</p>
              <button type="button" onClick={start} className={primaryBtn}>
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
