import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Plus, Trash2, X } from "lucide-react";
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

const empty = () => ({
  text: "",
  options: ["", "", "", ""],
  correct: -1,
  collapsed: false,
});
type Question = ReturnType<typeof empty>;

export default function AddTestQuestionsModal({ open, onClose }: Props) {
  const dispatch = useAppDispatch();

  const [subDepartment, setSubDepartment] = useState("presales");
  const [moduleKey, setModuleKey] = useState<TestModuleKey>("test_1");
  const [questions, setQuestions] = useState<Question[]>([empty()]);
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
    setQuestions([empty()]);

    dispatch(
      getTestQuestionsAdmin({
        department: DEPARTMENT,
        subDepartment,
        moduleKey,
      }),
    )
      .unwrap()
      .then((d) => {
        if (cancelled || !d.questions.length) return;
        setQuestions(
          d.questions.map((q) => ({
            text: q.text,
            options: q.options,
            correct: q.correct ?? -1,
            collapsed: false,
          })),
        );
      })
      .catch((e) => !cancelled && setMsg({ type: "err", text: String(e) }))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [open, subDepartment, moduleKey, dispatch]);

  const update = (i: number, patch: Partial<Question>) =>
    setQuestions((p) =>
      p.map((q, idx) => (idx === i ? { ...q, ...patch } : q)),
    );

  const save = async () => {
    const bad = questions.findIndex(
      (q) =>
        !q.text.trim() || q.options.some((o) => !o.trim()) || q.correct < 0,
    );
    if (bad >= 0) {
      update(bad, { collapsed: false }); // galat question khol do
      return setMsg({
        type: "err",
        text: `Question ${bad + 1}: question, 4 options aur sahi answer bharein.`,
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
          questions: questions.map((q) => ({
            text: q.text.trim(),
            options: q.options.map((o) => o.trim()),
            correct: q.correct,
          })),
        }),
      ).unwrap();
      setMsg({ type: "ok", text: `${r.count} questions save ho gaye.` });
    } catch (e) {
      setMsg({ type: "err", text: String(e) });
    } finally {
      setSaving(false);
    }
  };

  if (!open || typeof document === "undefined") return null;

  const inputCls =
    "rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100";
  const selectCls = `${inputCls} mt-1 block h-9 font-semibold`;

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
              <select disabled className={`${selectCls} w-36 bg-slate-100`}>
                <option>Sales</option>
              </select>
            </label>

            <label className="text-sm font-bold text-slate-700">
              Sub Department
              <select
                value={subDepartment}
                onChange={(e) => setSubDepartment(e.target.value)}
                className={`${selectCls} w-36`}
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
                className={`${selectCls} w-32`}
              >
                <option value="test_1">Test 1</option>
                <option value="test_2">Test 2</option>
              </select>
            </label>
          </div>

          <p className="text-xs font-semibold text-slate-500">
            Sahi answer ke aage wala radio button select karein. Har question ke
            liye 30 second milenge.
          </p>

          {loading ? (
            <p className="py-8 text-center font-bold text-slate-500">
              Loading...
            </p>
          ) : (
            <div className="space-y-4">
              {questions.map((q, i) => (
                <div
                  key={i}
                  className="space-y-2 rounded-xl border border-slate-200 p-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-2 w-6 shrink-0 text-sm font-black text-slate-500">
                      {i + 1}.
                    </span>
                    {q.collapsed ? (
                      <button
                        type="button"
                        onClick={() => update(i, { collapsed: false })}
                        className="mt-1.5 min-w-0 flex-1 truncate text-left text-sm font-semibold text-slate-800"
                      >
                        {q.text || `Question ${i + 1}`}
                      </button>
                    ) : (
                      <textarea
                        rows={2}
                        value={q.text}
                        onChange={(e) => update(i, { text: e.target.value })}
                        placeholder={`Question ${i + 1}`}
                        className={`${inputCls} w-full py-2`}
                      />
                    )}
                    <button
                      type="button"
                      title={q.collapsed ? "Expand" : "Band karein"}
                      aria-label={
                        q.collapsed ? "Expand question" : "Collapse question"
                      }
                      aria-expanded={!q.collapsed}
                      onClick={() => update(i, { collapsed: !q.collapsed })}
                      className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-50 text-purple-700 hover:bg-purple-100"
                    >
                      {q.collapsed ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronUp size={18} />
                      )}
                    </button>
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

                  {!q.collapsed &&
                    q.options.map((o, j) => (
                      <div key={j} className="flex items-center gap-2 pl-8">
                        <input
                          type="radio"
                          name={`correct-${i}`}
                          title="Sahi answer"
                          aria-label={`Option ${j + 1} sahi answer hai`}
                          checked={q.correct === j}
                          onChange={() => update(i, { correct: j })}
                          className="accent-green-600"
                        />
                        <input
                          value={o}
                          onChange={(e) =>
                            update(i, {
                              options: q.options.map((x, k) =>
                                k === j ? e.target.value : x,
                              ),
                            })
                          }
                          placeholder={`Option ${j + 1}`}
                          className={`${inputCls} w-full py-1.5`}
                        />
                      </div>
                    ))}
                </div>
              ))}

              <button
                type="button"
                onClick={() => setQuestions((p) => [...p, empty()])}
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
