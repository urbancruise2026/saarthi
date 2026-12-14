import { CheckCircle2, Loader2, Video } from "lucide-react";
import { useAppSelector } from "@/hooks/useRedux";
import type { ProgressReportRow } from "@/redux/features/TrainingVideoProgress/trainingVideoProgressApi";

type VideoState = {
  report?: ProgressReportRow[];
  loadingReport?: boolean;
  error?: string | null;
};

type Props = { employeeId: string; employeeName: string };

const HEADINGS = [
  "Video",
  "File Name",
  "Pass",
  "Watched",
  "Not Watched",
  "Skips",
  "Skipped Time",
  "Seek Back",
  "Max Speed",
  "Time Spent",
  "Mute Time",
  "Video Parts",
  "Status",
];

// seconds -> "3m 05s"
const fmtSec = (s?: number) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return `${Math.floor(n / 60)}m ${String(n % 60).padStart(2, "0")}s`;
};
const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const getParts = (ranges: string | null, total: number) => {
  const parts: { from: number; to: number; type: string }[] = [];
  let cur = 0;
  (ranges ? ranges.split(",") : []).forEach((r) => {
    const [a, b] = r.split("-").map(Number);
    if (a - cur >= 2) parts.push({ from: cur, to: a, type: "Chhoda" });
    parts.push({ from: a, to: b, type: "Dekha" });
    cur = b;
  });
  if (total - cur >= 2) parts.push({ from: cur, to: total, type: "Baaki" });
  return parts;
};

const PART_COLOR: Record<string, string> = {
  Dekha: "text-green-700",
  Chhoda: "text-red-600",
  Baaki: "text-slate-500",
};

const BAR_COLOR: Record<string, string> = {
  Dekha: "bg-green-600",
  Chhoda: "bg-red-500",
  Baaki: "bg-slate-300",
};
export default function VideoProgressSection({
  employeeId,
  employeeName,
}: Props) {
  const state = useAppSelector(
    (s) =>
      (s as unknown as { trainingVideoProgress?: VideoState })
        .trainingVideoProgress,
  );
  const report = state?.report ?? [];
  const list = report
    .filter((r) => String(r.employee_id) === employeeId)
    .sort((a, b) => a.module_id - b.module_id || a.pass_no - b.pass_no);
  const completed = list.filter((r) => Number(r.completed) === 1).length;

  const message = (text: string, color = "text-slate-500") => (
    <p className={`py-4 text-center text-sm ${color}`}>{text}</p>
  );

  const renderBody = () => {
    if (!state)
      return message(
        "Redux store me 'trainingVideoProgress' reducer add nahi hai",
        "text-red-600",
      );
    if (state.loadingReport)
      return (
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
          <Loader2 size={16} className="animate-spin" />
          Loading video progress...
        </div>
      );
    if (state.error) return message(state.error, "text-red-600");
    if (list.length === 0)
      return message(
        `Is employee (ID ${employeeId}) ka video data nahi mila. Report me total ${report.length} rows aayi hain.`,
      );

    return (
      <div className="overflow-x-auto rounded-lg bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-rose-50 text-xs font-semibold text-slate-600">
            <tr>
              {HEADINGS.map((h) => (
                <th key={h} className="px-4 py-2.5">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((v) => {
              const pct = Math.min(Number(v.watched_pct) || 0, 100);
              return (
                <tr key={v.pass_id}>
                  <td
                    className="max-w-[200px] truncate px-4 py-2.5 font-semibold text-slate-800"
                    title={v.video}
                  >
                    {v.video}
                  </td>
                  <td
                    className="max-w-[220px] truncate px-4 py-2.5 text-slate-700"
                    title={v.file_name ?? ""}
                  >
                    {v.file_name || "-"}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
                      Pass {v.pass_no}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="text-xs font-bold text-slate-800">
                      {fmtSec(v.watched_sec)} / {fmtSec(v.total_sec)} ({pct}%)
                    </p>
                    <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${pct >= 90 ? "bg-green-600" : "bg-orange-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-red-600">
                    {fmtSec(v.not_watched_sec)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        v.skip_count > 0
                          ? "bg-red-100 text-red-600"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {v.skip_count}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{fmtSec(v.real_skipped_sec)}</td>{" "}
                  <td className="px-4 py-2.5">{v.seek_back_count}</td>
                  <td className="px-4 py-2.5">{Number(v.max_speed)}x</td>
                  <td className="px-4 py-2.5">{fmtSec(v.time_spent_sec)}</td>
                  <td className="px-4 py-2.5">{fmtSec(v.muted_sec)}</td>
                  <td className="px-4 py-2.5">
                    <td className="px-4 py-2.5">
                      <div className="relative h-3 w-56 overflow-hidden rounded bg-slate-100">
                        {getParts(v.watched_ranges, Number(v.total_sec)).map(
                          (p) => (
                            <span
                              key={`${p.from}-${p.type}`}
                              title={`${clock(p.from)} - ${clock(p.to)} ${p.type}`}
                              className={`absolute top-0 h-full ${BAR_COLOR[p.type]}`}
                              style={{
                                left: `${(p.from / Number(v.total_sec)) * 100}%`,
                                width: `${((p.to - p.from) / Number(v.total_sec)) * 100}%`,
                              }}
                            />
                          ),
                        )}
                      </div>
                      <details className="mt-1 text-xs">
                        <summary className="cursor-pointer text-slate-500">
                          Time dekhein
                        </summary>
                        <div className="max-h-40 overflow-y-auto">
                          {getParts(v.watched_ranges, Number(v.total_sec)).map(
                            (p) => (
                              <p
                                key={`${p.from}-${p.type}`}
                                className={PART_COLOR[p.type]}
                              >
                                {clock(p.from)} - {clock(p.to)} {p.type}
                              </p>
                            ),
                          )}
                        </div>
                      </details>
                    </td>
                  </td>
                  <td className="px-4 py-2.5">
                    {Number(v.completed) === 1 ? (
                      <span className="flex items-center gap-1 text-xs font-bold text-green-700">
                        <CheckCircle2 size={13} />
                        Completed
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-orange-600">
                        In progress
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-rose-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-gradient-to-r from-rose-600 to-pink-500 px-4 py-3">
        <div className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <Video size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Video Progress</p>
            <p className="text-[11px] text-white/80">{employeeName}</p>
          </div>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-rose-700">
          {completed} / {list.length} Passes Done
        </span>
      </div>
      <div className="bg-rose-50/40 p-4">{renderBody()}</div>
    </div>
  );
}
