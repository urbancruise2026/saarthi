import { useEffect, useMemo, useState } from "react";
import { Loader2, Calendar, ClipboardCheck } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import {
  getAllTestResults,
  testStatusKey,
  type TestModuleKey,
} from "@/redux/features/TrainingTest/trainingTestSlice";
import type { TestAttemptResult } from "@/redux/features/TrainingTest/trainingTestApi";
import TestAnswersList from "./TestAnswersList";
import { formatDate } from "../Query/trackShared";

const TEST_MODULES: { key: TestModuleKey; label: string }[] = [
  { key: "test_1", label: "Test 1" },
  { key: "test_2", label: "Test 2" },
];

type TrainingTestSliceState = {
  allResultsByModule?: Record<string, TestAttemptResult[]>;
};

const EMPTY_TEST_RESULTS: Record<string, TestAttemptResult[]> = {};

type Props = {
  employeeId: string;
  employeeName: string;
  department: string;
  subDepartment: string;
  reloadKey?: number;
};

export default function TestAnswersSection({
  employeeId,
  employeeName,
  department,
  subDepartment,
  reloadKey = 0,
}: Props) {
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  const testState = useAppSelector(
    (s) =>
      (s as unknown as { trainingTest?: TrainingTestSliceState }).trainingTest,
  );
  const allResults = testState?.allResultsByModule ?? EMPTY_TEST_RESULTS;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(
      TEST_MODULES.map((m) =>
        dispatch(
          getAllTestResults({ department, subDepartment, moduleKey: m.key }),
        ),
      ),
    ).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [dispatch, department, subDepartment, reloadKey]);

  const testData = useMemo(
    () =>
      TEST_MODULES.map((m) => {
        const key = testStatusKey(subDepartment, m.key);
        const attempt =
          (allResults[key] ?? []).find(
            (r) => String(r.employee_id) === employeeId,
          ) ?? null;
        return { ...m, attempt };
      }),
    [allResults, subDepartment, employeeId],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-purple-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-gradient-to-r from-purple-700 to-fuchsia-500 px-4 py-3">
        <div className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <ClipboardCheck size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">
              Test Questions &amp; Answers
            </p>
            <p className="text-[11px] text-white/80">{employeeName}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 bg-purple-50/40 p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" />
            Loading test answers...
          </div>
        ) : (
          testData.map((t) => (
            <div
              key={t.key}
              className="rounded-lg border border-purple-100 bg-white p-3 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-700">
                  {t.label}
                </span>

                {t.attempt && (
                  <div className="flex flex-wrap items-center gap-2">
                    {t.attempt.status !== "in_progress" && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        Score: {t.attempt.score}/{t.attempt.total}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        t.attempt.status === "in_progress"
                          ? "bg-amber-100 text-amber-800"
                          : t.attempt.status === "auto_submitted"
                            ? "bg-orange-100 text-orange-800"
                            : "bg-green-100 text-green-800"
                      }`}
                    >
                      {t.attempt.status === "in_progress"
                        ? "In Progress"
                        : t.attempt.status === "auto_submitted"
                          ? "Auto Submitted"
                          : "Submitted"}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar size={12} className="text-purple-600" />
                      {formatDate(
                        t.attempt.submitted_at ?? t.attempt.started_at,
                      )}
                    </span>
                  </div>
                )}
              </div>

              {!t.attempt ? (
                <p className="py-3 text-center text-sm text-slate-500">
                  This employee hasn't started {t.label} yet
                </p>
              ) : (
                <TestAnswersList answers={t.attempt.answers} />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
