import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Clock, Loader2, X } from "lucide-react";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  getTestStatus,
  startTest,
  submitTest,
  type TestModuleKey,
} from "@/redux/features/TrainingTest/trainingTestSlice";
import type { TestQuestion } from "@/redux/features/TrainingTest/trainingTestApi";

type Phase = "loading" | "submitted" | "ready" | "running" | "done" | "error";

type Props = {
  open: boolean;
  onClose: () => void;
  department: string;
  subDepartment: string;
  moduleKey: TestModuleKey | null;
  title: string;
};

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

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
  const [error, setError] = useState<string | null>(null);
  const [durationMin, setDurationMin] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);

  const deadlineRef = useRef(0);
  const submittingRef = useRef(false);
  const submitRef = useRef<(auto: boolean) => void>(() => {});

  const draftKey = `training_test_draft:${subDepartment}:${moduleKey}`;

  const readDraft = (): Record<number, string> => {
    try {
      return JSON.parse(localStorage.getItem(draftKey) || "{}");
    } catch {
      return {};
    }
  };
  const clearDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* ignore */
    }
  };

  /* ---- Start / resume ---- */
  const begin = useCallback(async () => {
    if (!moduleKey) return;
    setBusy(true);
    setError(null);
    try {
      const r = await dispatch(
        startTest({ department, subDepartment, moduleKey }),
      ).unwrap();
      setQuestions(r.questions);
      setAnswers(readDraft());
      deadlineRef.current = Date.now() + r.remainingSeconds * 1000;
      setRemaining(r.remainingSeconds);
      submittingRef.current = false;
      setPhase("running");
    } catch (e) {
      setError(String(e));
      setPhase("error");
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, department, subDepartment, moduleKey]);

  /* ---- Modal khulte hi status check ---- */
  useEffect(() => {
    if (!open || !moduleKey) return;
    let cancelled = false;
    setPhase("loading");
    setError(null);
    setAnswers({});
    submittingRef.current = false;

    (async () => {
      try {
        const st = await dispatch(
          getTestStatus({ department, subDepartment, moduleKey }),
        ).unwrap();
        if (cancelled) return;

        if (st.status === "submitted") return setPhase("submitted");
        if (st.status === "in_progress") return void begin(); // resume

        setDurationMin(st.durationMinutes);
        setQuestionCount(st.questionCount);
        setPhase("ready");
      } catch (e) {
        if (!cancelled) {
          setError(String(e));
          setPhase("error");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, moduleKey, department, subDepartment, dispatch, begin]);

  /* ---- Submit ---- */
  const submit = async (auto = false) => {
    if (!moduleKey || submittingRef.current) return;
    submittingRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await dispatch(
        submitTest({
          department,
          subDepartment,
          moduleKey,
          auto,
          answers: questions.map((q) => ({
            questionId: q.id,
            question: q.text,
            answer: answers[q.id] ?? "",
          })),
        }),
      ).unwrap();
      clearDraft();
      setPhase("done");
    } catch (e) {
      setError(String(e));
      submittingRef.current = false; // retry kar sake
    } finally {
      setBusy(false);
    }
  };
  submitRef.current = submit;

  const handleManualSubmit = () => {
    const unanswered = questions.filter((q) => !(answers[q.id] ?? "").trim()).length;
    const msg = unanswered
      ? `${unanswered} question khali hain. Submit karne ke baad dobara test nahi de sakte. Submit karein?`
      : "Submit karne ke baad dobara test nahi de sakte. Submit karein?";
    if (window.confirm(msg)) void submit(false);
  };

  /* ---- Timer (deadline se, taaki drift na ho) ---- */
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(t);
        submitRef.current(true); // auto-submit
      }
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  /* ---- Draft save (refresh par answers na jaayen) ---- */
  useEffect(() => {
    if (phase !== "running") return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      /* ignore */
    }
  }, [answers, phase, draftKey]);

  /* ---- Refresh / tab close warning ---- */
  useEffect(() => {
    if (phase !== "running") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  const handleClose = () => {
    if (phase === "running") {
      const ok = window.confirm(
        "Test chal raha hai. Band karne par bhi timer chalta rahega. Band karein?",
      );
      if (!ok) return;
    }
    onClose();
  };

  if (!open || !moduleKey || typeof document === "undefined") return null;

  const danger = phase === "running" && remaining <= 60;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between gap-3 bg-purple-700 px-5 py-3 text-white">
          <h3 className="text-lg font-black">{title}</h3>
          <div className="flex items-center gap-3">
            {phase === "running" && (
              <span
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-lg font-black tabular-nums ${
                  danger ? "animate-pulse bg-red-600" : "bg-white/20"
                }`}
              >
                <Clock size={18} />
                {fmt(remaining)}
              </span>
            )}
            <button
              type="button"
              aria-label="Close"
              onClick={handleClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 overflow-auto p-5">
          {phase === "loading" && (
            <div className="flex items-center justify-center gap-2 py-16 font-bold text-slate-600">
              <Loader2 className="animate-spin" size={20} /> Loading...
            </div>
          )}

          {phase === "error" && (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <AlertTriangle size={40} className="text-red-500" />
              <p className="font-bold text-red-600">{error}</p>
            </div>
          )}

          {phase === "submitted" && (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <CheckCircle2 size={44} className="text-green-600" />
              <h4 className="text-xl font-black text-slate-800">Already Submitted</h4>
              <p className="text-sm text-slate-600">
                Aapne ye test pehle hi submit kar diya hai. Dobara test nahi diya ja sakta.
              </p>
            </div>
          )}

          {phase === "done" && (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <CheckCircle2 size={44} className="text-green-600" />
              <h4 className="text-xl font-black text-slate-800">Test Submitted</h4>
              <p className="text-sm text-slate-600">Aapke answers save ho gaye hain.</p>
            </div>
          )}

          {phase === "ready" && (
            <div className="space-y-4 py-4">
              <h4 className="text-xl font-black text-slate-800">Instructions</h4>
              <ul className="list-disc space-y-1.5 pl-5 text-sm font-semibold text-slate-700">
                <li>Total questions: {questionCount}</li>
                <li>Time: {durationMin} minutes</li>
                <li>Start dabate hi timer chalu ho jayega, rukega nahi.</li>
                <li>Page refresh ya band karne par bhi timer chalta rahega.</li>
                <li>Time khatam hone par test apne aap submit ho jayega.</li>
                <li>Test sirf ek baar diya ja sakta hai.</li>
              </ul>
              {questionCount === 0 && (
                <p className="text-sm font-bold text-red-600">
                  Is test ke questions abhi add nahi hue hain. HR se baat karein.
                </p>
              )}
            </div>
          )}

          {phase === "running" && (
            <div className="space-y-5">
              {questions.map((q, i) => (
                <div key={q.id}>
                  <label className="mb-1.5 block text-sm font-bold text-slate-800">
                    {i + 1}. {q.text}
                  </label>
                  <textarea
                    rows={3}
                    value={answers[q.id] ?? ""}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Apna answer likhein..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100"
                  />
                </div>
              ))}
              {error && <p className="text-sm font-bold text-red-600">{error}</p>}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          {phase === "ready" && (
            <button
              type="button"
              disabled={busy || questionCount === 0}
              onClick={begin}
              className="rounded-lg bg-purple-700 px-5 py-2 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
            >
              {busy ? "Starting..." : "Start Test"}
            </button>
          )}
          {phase === "running" && (
            <button
              type="button"
              disabled={busy}
              onClick={handleManualSubmit}
              className="rounded-lg bg-green-600 px-5 py-2 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {busy ? "Submitting..." : "Submit Test"}
            </button>
          )}
          {["submitted", "done", "error", "ready"].includes(phase) && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}