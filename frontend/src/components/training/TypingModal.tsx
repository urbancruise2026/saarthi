import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Keyboard, X } from "lucide-react";
import type { AppDispatch, RootState } from "@/redux/store";
import {
  getTypingScores,
  clearTypingScores,
} from "@/redux/features/trainingTyping/trainingTypingSlice";
import type { SavedTypingEntry } from "@/redux/features/trainingTyping/trainingTypingApi";

const TARGET_ENTRIES = 5;

type Props = {
  open: boolean;
  onClose: () => void;
  subDepartment: "presales" | "telesales";
  day: number | null;
};

export default function TypingModal({
  open,
  onClose,
  subDepartment,
  day,
}: Props) {
  const dispatch = useDispatch<AppDispatch>();

  const typingState = useSelector((s: RootState) => (s as any).trainingTyping);
  const scores: SavedTypingEntry[] = typingState?.scores ?? [];
  const fetching: boolean = typingState?.fetching ?? false;

  useEffect(() => {
    if (open && day) {
      dispatch(
        getTypingScores({ subDepartment, trainingDay: day, mine: true }),
      );
    }
    if (!open) dispatch(clearTypingScores());
  }, [open, day, subDepartment, dispatch]);

  if (!open || !day) return null;

  const completedCount = Math.min(scores.length, TARGET_ENTRIES);
  const progressPct = (completedCount / TARGET_ENTRIES) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-green-500 px-6 py-4 text-white">
          <h3 className="flex items-center gap-2 text-lg font-extrabold">
            <Keyboard size={22} /> Typing Tutor – Day {day}
          </h3>
          <button type="button" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="mb-6 overflow-hidden rounded-xl border border-slate-200">
            <div className="bg-green-800 px-4 py-2 text-sm font-bold text-white">
              Tests Completed
            </div>
            <div className="px-4 py-3">
              <p className="text-sm font-extrabold text-slate-800">
                {completedCount} / {TARGET_ENTRIES}
              </p>
              <div className="mt-1.5 h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-green-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <h4 className="mb-2 text-sm font-extrabold text-slate-700">
            My Typing Scores
          </h4>

          {fetching ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : scores.length === 0 ? (
            <p className="text-sm text-slate-400">
              Abhi koi test nahi diya. Typing test do, score yahan automatic aa
              jayega.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <div className="grid grid-cols-5 bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600">
                <span>Date</span>
                <span>Day</span>
                <span>Time</span>
                <span>Score (WPM)</span>
                <span>Accuracy</span>
              </div>
              {scores.map((s) => (
                <div
                  key={s.id}
                  className="grid grid-cols-5 border-t px-4 py-2 text-sm"
                >
                  <span>{s.date}</span>
                  <span>{s.day}</span>
                  <span>{s.time}</span>
                  <span className="font-bold">{Number(s.score)}</span>
                  <span>{s.accuracy != null ? `${s.accuracy}%` : "-"}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
