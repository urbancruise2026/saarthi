import { useEffect, useMemo, useState } from "react";
import { Loader2, MapPin, Calendar } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import type {
  ModuleQuestion,
  SavedMapAnswer,
} from "@/redux/features/TrainingMapQuery/trainingMapQueryApi";
import {
  getModuleQuestions,
  getAllMapAnswers,
} from "@/redux/features/TrainingMapQuery/trainingMapQuerySlice";
import { formatDate } from "../Query/trackShared";

const MAP_MODULES = [
  { key: "google_map_1", label: "Google Map 1" },
  { key: "google_map_2", label: "Google Map 2" },
] as const;

type TrainingMapQueryState = {
  questionsByModule?: Record<string, ModuleQuestion[]>;
  allAnswersByModule?: Record<string, SavedMapAnswer[]>;
};

const EMPTY_MAP_QUESTIONS: Record<string, ModuleQuestion[]> = {};
const EMPTY_MAP_ANSWERS: Record<string, SavedMapAnswer[]> = {};

type Props = {
  employeeId: string;
  employeeName: string;
  department: string;
  subDepartment: string;
  reloadKey?: number;
};

export default function MapAnswersSection({
  employeeId,
  employeeName,
  department,
  subDepartment,
  reloadKey = 0,
}: Props) {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  const mapState = useAppSelector(
    (s) =>
      (s as unknown as { trainingMapQuery?: TrainingMapQueryState })
        .trainingMapQuery,
  );
  const questions = mapState?.questionsByModule ?? EMPTY_MAP_QUESTIONS;
  const answersByModule = mapState?.allAnswersByModule ?? EMPTY_MAP_ANSWERS;

  useEffect(() => {
    let cancelled = false;
    const base = { department, subDepartment };
    setLoading(true);
    Promise.all(
      MAP_MODULES.flatMap((m) => [
        dispatch(getModuleQuestions({ ...base, moduleKey: m.key })),
        dispatch(getAllMapAnswers({ ...base, moduleKey: m.key })),
      ]),
    ).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [dispatch, department, subDepartment, reloadKey]);

  const mapData = useMemo(
    () =>
      MAP_MODULES.map((m) => {
        const answers = (answersByModule[m.key] ?? []).filter(
          (a) => String(a.employee_id) === employeeId,
        );
        const answered = answers.filter((a) => a.answer?.trim()).length;
        const total = questions[m.key]?.length ?? 0;
        return { ...m, answers, answered, total };
      }),
    [answersByModule, questions, employeeId],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-sky-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-cyan-500 px-4 py-3">
        <div className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <MapPin size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">
              Google Map Questions &amp; Answers
            </p>
            <p className="text-[11px] text-white/80">{employeeName}</p>
          </div>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-sky-700">
          {mapData.reduce((s, m) => s + m.answered, 0)} /{" "}
          {mapData.reduce((s, m) => s + m.total, 0)} Answered
        </span>
      </div>

      <div className="space-y-4 bg-sky-50/40 p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" />
            Loading map answers...
          </div>
        ) : (
          mapData.map((m) => (
            <div
              key={m.key}
              className="rounded-lg border border-sky-100 bg-white p-3 shadow-sm"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700">
                    {m.label}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      m.answered > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {m.answered} / {m.total} answered
                  </span>
                </div>
                {m.answers.length > 0 && (
                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar size={12} className="text-sky-600" />
                    Submitted:{" "}
                    {formatDate(m.answers[m.answers.length - 1].created_at)}
                  </span>
                )}
              </div>

              {m.answers.length === 0 ? (
                <p className="py-3 text-center text-sm text-slate-500">
                  This employee hasn't submitted {m.label} answers yet{" "}
                </p>
              ) : (
                <div className="space-y-2">
                  {m.answers.map((a, idx) => (
                    <div
                      key={a.id}
                      className="flex items-start gap-3 rounded-lg border border-slate-100 border-l-4 border-l-sky-400 bg-white px-3 py-2.5"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[11px] font-extrabold text-sky-700">
                        Q{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-slate-800">
                          {a.question}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words rounded-md bg-emerald-50 px-2.5 py-1.5 text-sm text-slate-700">
                          {a.answer}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
