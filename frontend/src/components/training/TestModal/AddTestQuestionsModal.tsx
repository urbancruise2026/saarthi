import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Trash2, X } from "lucide-react";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  getTestQuestionsAdmin,
  saveTestQuestions,
  type TestModuleKey,
} from "@/redux/features/TrainingTest/trainingTestSlice";

type Props = {
  open: boolean;
  onClose: () => void;
};

const DEPARTMENT = "sales";

export default function AddTestQuestionsModal({ open, onClose }: Props) {
  const dispatch = useAppDispatch();

  const [subDepartment, setSubDepartment] = useState("presales");
  const [moduleKey, setModuleKey] = useState<TestModuleKey>("test_1");
  const [duration, setDuration] = useState(30);
  const [questions, setQuestions] = useState<string[]>([""]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  // Sub-dept / test badalne par saved questions load karo
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setMsg(null);

    dispatch(
      getTestQuestionsAdmin({
        department: DEPARTMENT,
        subDepartment,
        moduleKey,
      }),
    )
      .unwrap()
      .then((d) => {
        if (cancelled) return;
        setQuestions(
          d.questions.length ? d.questions.map((q) => q.text) : [""],
        );
        setDuration(d.durationMinutes);
      })
      .catch((e) => !cancelled && setMsg({ type: "err", text: String(e) }))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [open, subDepartment, moduleKey, dispatch]);

  const update = (i: number, v: string) =>
    setQuestions((p) => p.map((q, idx) => (idx === i ? v : q)));

  const save = async () => {
    const cleaned = questions.map((q) => q.trim()).filter(Boolean);
    if (!cleaned.length)
      return setMsg({ type: "err", text: "Kam se kam 1 question likhein." });
    if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
      return setMsg({
        type: "err",
        text: "Duration 1 se 300 minutes ke beech rakhein.",
      });
    }

    setSaving(true);
    setMsg(null);
    try {
      const r = await dispatch(
        saveTestQuestions({
          department: DEPARTMENT,
          subDepartment,
          moduleKey,
          questions: cleaned,
          durationMinutes: duration,
        }),
      ).unwrap();
      setQuestions(cleaned);
      setMsg({
        type: "ok",
        text: `${r.count} questions save ho gaye (${r.durationMinutes} min).`,
      });
    } catch (e) {
      setMsg({ type: "err", text: String(e) });
    } finally {
      setSaving(false);
    }
  };

  if (!open || typeof document === "undefined") return null;

  const selectCls =
    "h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between bg-purple-700 px-5 py-3 text-white">
          <h3 className="text-lg font-black">Add Test Questions</h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-auto p-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold text-slate-700">
              Department
              <select
                disabled
                className={`${selectCls} mt-1 block w-36 bg-slate-100`}
              >
                <option>Sales</option>
              </select>
            </label>

            <label className="text-sm font-bold text-slate-700">
              Sub Department
              <select
                value={subDepartment}
                onChange={(e) => setSubDepartment(e.target.value)}
                className={`${selectCls} mt-1 block w-36`}
              >
                <option value="presales">Pre-Sales</option>
                <option value="telesales">Tele-Sales</option>
              </select>
            </label>

            <label className="text-sm font-bold text-slate-700">
              Test
              <select
                value={moduleKey}
                onChange={(e) => setModuleKey(e.target.value as TestModuleKey)}
                className={`${selectCls} mt-1 block w-32`}
              >
                <option value="test_1">Test 1</option>
                <option value="test_2">Test 2</option>
              </select>
            </label>

            <label className="text-sm font-bold text-slate-700">
              Duration (min)
              <input
                type="number"
                min={1}
                max={300}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className={`${selectCls} mt-1 block w-28`}
              />
            </label>
          </div>

          {loading ? (
            <p className="py-8 text-center font-bold text-slate-500">
              Loading...
            </p>
          ) : (
            <div className="space-y-3">
              {questions.map((q, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="mt-2 w-6 shrink-0 text-sm font-black text-slate-500">
                    {i + 1}.
                  </span>
                  <textarea
                    rows={2}
                    value={q}
                    onChange={(e) => update(i, e.target.value)}
                    placeholder={`Question ${i + 1}`}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100"
                  />
                  <button
                    type="button"
                    aria-label="Remove question"
                    disabled={questions.length === 1}
                    onClick={() =>
                      setQuestions((p) => p.filter((_, idx) => idx !== i))
                    }
                    className="mt-1.5 text-red-500 hover:text-red-700 disabled:opacity-30"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setQuestions((p) => [...p, ""])}
                className="flex items-center gap-1.5 text-sm font-bold text-purple-700 hover:text-purple-900"
              >
                <Plus size={16} /> Add question
              </button>
            </div>
          )}

          {msg && (
            <p
              className={`text-sm font-bold ${msg.type === "ok" ? "text-green-700" : "text-red-600"}`}
            >
              {msg.text}
            </p>
          )}
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving || loading}
            onClick={save}
            className="rounded-lg bg-purple-700 px-5 py-2 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Questions"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
