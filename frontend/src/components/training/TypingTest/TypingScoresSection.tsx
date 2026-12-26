import { useEffect, useMemo } from "react";
import { Loader2, Keyboard } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { getTrackTypingScores } from "@/redux/features/trainingTyping/trainingTypingSlice";
import type { SavedTypingEntry } from "@/redux/features/trainingTyping/trainingTypingApi";

type TrainingTypingState = {
  trackScores?: SavedTypingEntry[];
  trackFetching?: boolean;
};

const EMPTY_TYPING: SavedTypingEntry[] = [];

type Props = {
  employeeId: string;
  employeeName: string;
  subDepartment: string;
  reloadKey?: number;
};

export default function TypingScoresSection({
  employeeId,
  employeeName,
  subDepartment,
  reloadKey = 0,
}: Props) {
  const dispatch = useAppDispatch();

  const typingState = useAppSelector(
    (s) =>
      (s as unknown as { trainingTyping?: TrainingTypingState }).trainingTyping,
  );
  const scores = typingState?.trackScores ?? EMPTY_TYPING;
  const loading = typingState?.trackFetching ?? false;

  useEffect(() => {
    dispatch(
      getTrackTypingScores({ subDepartment, employeeIds: [employeeId] }),
    );
  }, [dispatch, subDepartment, employeeId, reloadKey]);

  const { list, best } = useMemo(() => {
    const list = scores.filter((t) => String(t.employee_id) === employeeId);
    const best = list.reduce((m, t) => Math.max(m, Number(t.score)), 0);
    return { list, best };
  }, [scores, employeeId]);

  return (
    <div className="overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-purple-500 px-4 py-3">
        <div className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <Keyboard size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Typing Scores</p>
            <p className="text-[11px] text-white/80">{employeeName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700">
            {list.length} Tests
          </span>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700">
            Best: {best} WPM
          </span>
        </div>
      </div>

      <div className="bg-violet-50/40 p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" />
            Loading typing scores...
          </div>
        ) : list.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            This employee hasn't submitted any typing scores yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-white">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-violet-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Training Day</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Day</th>
                  <th className="px-4 py-2.5">Time</th>
                  <th className="px-4 py-2.5">Score (WPM)</th>
                  <th className="px-4 py-2.5">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                        Day {t.training_day}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{t.date}</td>
                    <td className="px-4 py-2.5">{t.day}</td>
                    <td className="px-4 py-2.5">{t.time}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {Number(t.score)}
                    </td>
                    <td className="px-4 py-2.5">
                      {t.accuracy != null ? `${t.accuracy}%` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
