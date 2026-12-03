import { useEffect, useState } from "react";
import { X, MapPin, Loader2, Send, CheckCircle2 } from "lucide-react";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  getModuleQuestions,
  getMyMapAnswers,
  submitModuleAnswers,
  type SavedMapAnswer,
} from "@/redux/features/TrainingMapQuery/trainingMapQuerySlice";

type Props = {
  open: boolean;
  onClose: () => void;
  department: string;
  subDepartment: string;
  moduleKey: "google_map_1" | "google_map_2" | null;
};

type QuestionItem = { id: number | string | null; text: string };

// Saved answers ko questions ke hisaab se match karo (id se, nahi to text se)
const mapAnswersToQuestions = (
  questions: QuestionItem[],
  saved: SavedMapAnswer[],
): string[] =>
  questions.map((q) => {
    const found =
      saved.find(
        (s) =>
          s.question_id !== null &&
          q.id !== null &&
          String(s.question_id) === String(q.id),
      ) ?? saved.find((s) => s.question === q.text);
    return found?.answer ?? "";
  });

export default function GoogleMapQuestionsModal({
  open,
  onClose,
  department,
  subDepartment,
  moduleKey,
}: Props) {
  const dispatch = useAppDispatch();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [hasSaved, setHasSaved] = useState(false); // pehle se submit ho chuka hai?
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !moduleKey) return;
    let active = true;

    setLoading(true);
    setQuestions([]);
    setAnswers([]);
    setHasSaved(false);
    setJustSaved(false);
    setError("");

    const load = async () => {
      try {
        // 1) questions
        const list: any = await dispatch(
          getModuleQuestions({ department, subDepartment, moduleKey }),
        ).unwrap();

        const items: QuestionItem[] = (Array.isArray(list) ? list : [])
          .map((q: any) =>
            typeof q === "string"
              ? { id: null, text: q }
              : { id: q?.id ?? null, text: q?.text ?? "" },
          )
          .filter((q) => q.text.trim() !== "");

        // 2) pehle se submit kiye hue answers (fail ho to khaali chalega)
        let saved: SavedMapAnswer[] = [];
        try {
          saved = await dispatch(
            getMyMapAnswers({ department, subDepartment, moduleKey }),
          ).unwrap();
        } catch {
          saved = [];
        }

        if (!active) return;
        setQuestions(items);
        setAnswers(mapAnswersToQuestions(items, saved));
        setHasSaved(saved.length > 0);
      } catch {
        if (active) setQuestions([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [open, department, subDepartment, moduleKey, dispatch]);

  if (!open || !moduleKey) return null;

  const setAnswer = (index: number, value: string) => {
    if (hasSaved) return; // submit ke baad change nahi
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
    setJustSaved(false);
    setError("");
  };

  const handleSubmit = async () => {
    if (hasSaved) return; // ek baar submit ke baad dobara nahi

    const payload = questions
      .map((q, i) => ({
        questionId: q.id,
        question: q.text,
        answer: (answers[i] || "").trim(),
      }))
      .filter((a) => a.answer !== "");

    if (!payload.length) {
      setError("Kam se kam 1 answer likhein.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await dispatch(
        submitModuleAnswers({
          department,
          subDepartment,
          moduleKey,
          answers: payload,
        }),
      ).unwrap();

      // Submit ke baad saved answers wapas fetch karke boxes me dikhao
      const saved = await dispatch(
        getMyMapAnswers({ department, subDepartment, moduleKey }),
      ).unwrap();

      setAnswers(mapAnswersToQuestions(questions, saved));
      setHasSaved(true);
      setJustSaved(true);
    } catch (err) {
      setError(typeof err === "string" ? err : "Submit fail ho gaya.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={submitting ? undefined : onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
              <MapPin size={20} />
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Google Map Practice
              </h3>

              <p className="text-sm font-semibold text-slate-400">
                Please share the screenshot on WhatsApp in the training group.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm font-semibold text-slate-500">
              <Loader2 size={18} className="animate-spin" />
              Loading questions...
            </div>
          ) : questions.length === 0 ? (
            <p className="py-10 text-center text-sm font-semibold text-slate-400">
              There are currently no questions added for this Google Map test.
            </p>
          ) : (
            <>
              {hasSaved && (
                <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm font-bold text-green-700">
                  <CheckCircle2 size={18} />
                  {justSaved
                    ? "Answers submitted!"
                    : "Your answers have been submitted successfully. You can no longer make any changes."}
                </div>
              )}

              {questions.map((q, i) => (
                <div
                  key={q.id ?? i}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-green-100 text-xs font-extrabold text-green-800">
                      {i + 1}
                    </span>
                    <p className="text-sm font-semibold text-slate-800">
                      {q.text}
                    </p>
                  </div>

                  <textarea
                    value={answers[i] ?? ""}
                    onChange={(e) => setAnswer(i, e.target.value)}
                    disabled={submitting || hasSaved}
                    readOnly={hasSaved}
                    rows={3}
                    placeholder="Apna answer yahan likhein..."
                    className="mt-3 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 disabled:bg-slate-100 disabled:text-slate-700"
                  />
                </div>
              ))}
            </>
          )}

          {error && (
            <p className="text-sm font-semibold text-red-600">{error}</p>
          )}
        </div>

        {/* FOOTER */}
        {!loading && questions.length > 0 && (
          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              Close
            </button>

            {!hasSaved && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={16} />
                )}
                {submitting ? "Submitting..." : "Submit"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
