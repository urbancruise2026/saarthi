import { BookOpen, CheckCircle2 } from "lucide-react";
import { formatDate, understoodStyle, type ReviewRow } from "../Query/trackShared";

type Props = {
  reviews: ReviewRow[];
  daysCompleted: number;
};

// Sirf display - reviews parent se aate hain (table row ko bhi chahiye)
export default function ReviewDetailsSection({
  reviews,
  daysCompleted,
}: Props) {
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-3">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-green-800">
          <BookOpen size={16} />
          Day-wise Training Review Details
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-green-700">
          <CheckCircle2 size={14} />
          {daysCompleted} Days Completed
        </span>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-lg bg-white py-6 text-center text-sm text-slate-500">
          This employee hasn't submitted any review details yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-green-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Day</th>
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5">Understood</th>
                <th className="px-4 py-2.5">Learned</th>
                <th className="px-4 py-2.5">Suggestions</th>
                <th className="px-4 py-2.5">Assistance</th>
                <th className="px-4 py-2.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                      Day {r.day}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">{r.moduleName ?? "-"}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${understoodStyle(r.understood)}`}
                    >
                      {r.understood}
                    </span>
                  </td>
                  <td
                    className="max-w-[220px] truncate px-4 py-2.5"
                    title={r.learned}
                  >
                    {r.learned}
                  </td>
                  <td
                    className="max-w-[200px] truncate px-4 py-2.5"
                    title={r.suggestions ?? ""}
                  >
                    {r.suggestions || "-"}
                  </td>
                  <td
                    className="max-w-[200px] truncate px-4 py-2.5"
                    title={r.assistanceDetails ?? ""}
                  >
                    {r.assistance === "yes"
                      ? r.assistanceDetails || "Yes"
                      : "No"}
                  </td>
                  <td className="px-4 py-2.5">{formatDate(r.completedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
