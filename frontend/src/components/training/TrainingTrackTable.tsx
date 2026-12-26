import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Search,
  RefreshCw,
  ChevronDown,
  Calendar,
  Users,
  Layers,
  ArrowLeft,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchAllReviews } from "@/redux/features/TrainingReview/trainingReviewSlice";
import {
  fetchBatches,
  fetchBatchEmployees,
} from "@/redux/features/TrainingBatch/TrainingBatchSlice";
import type { Batch } from "@/redux/features/TrainingBatch/TrainingBatchApi";

import VideoProgressSection from "./VideoProgressSection";
import ReviewDetailsSection from "./review/ReviewDetailsSection";
import QueriesSection from "./Query/QueriesSection";
import MapAnswersSection from "./GoogleMap/MapAnswersSection";
import TypingScoresSection from "./TypingTest/TypingScoresSection";
import TestAnswersSection from "./TestModal/TestAnswersSection";
import {
  TOTAL_DAYS,
  formatDate,
  norm,
  initials,
  avatarColor,
  subLabel,
  type BatchEmployee,
  type EmployeeRow,
  type ReviewRow,
} from "./Query/trackShared";

const EMPTY_BATCHES: Batch[] = [];
const EMPTY_EMPLOYEES: BatchEmployee[] = [];

type TrainingBatchState = {
  batches?: Batch[];
  loading?: boolean;
  batchEmployees?: BatchEmployee[];
  loadingBatchEmployees?: boolean;
};

export default function TrainingTrackTable() {
  const dispatch = useAppDispatch();

  const { rows, loading, error } = useAppSelector(
    (s) => s.trainingReview.track,
  );
  const reviewRows = rows as unknown as ReviewRow[];

  const batchState = useAppSelector(
    (s) =>
      (s as unknown as { trainingBatch?: TrainingBatchState }).trainingBatch,
  );
  const allBatches: Batch[] = Array.isArray(batchState?.batches)
    ? batchState.batches
    : EMPTY_BATCHES;
  const loadingBatches: boolean = batchState?.loading ?? false;
  const batchEmployees: BatchEmployee[] =
    batchState?.batchEmployees ?? EMPTY_EMPLOYEES;
  const loadingEmployees: boolean = batchState?.loadingBatchEmployees ?? false;

  const [search, setSearch] = useState("");
  const [subDept, setSubDept] = useState("");
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Refresh dabane par har child section apna data dobara laayega
  const [reloadKey, setReloadKey] = useState(0);

  // 1) Saare sales batches
  useEffect(() => {
    dispatch(fetchBatches({ department: "sales" }));
  }, [dispatch]);

  // 2) Batch select hote hi: employees + reviews (table row ko chahiye)
  useEffect(() => {
    if (!selectedBatch) return;
    dispatch(fetchBatchEmployees(selectedBatch.id));
    dispatch(
      fetchAllReviews({
        subDepartment: selectedBatch.subDepartment,
        page: 1,
        limit: 500,
      }),
    );
    setExpanded({});
    setSearch("");
  }, [dispatch, selectedBatch]);

  const refresh = () => {
    setReloadKey((n) => n + 1);
    dispatch(fetchBatches({ department: "sales" }));
    if (selectedBatch) {
      dispatch(fetchBatchEmployees(selectedBatch.id));
      dispatch(
        fetchAllReviews({
          subDepartment: selectedBatch.subDepartment,
          page: 1,
          limit: 500,
        }),
      );
    }
  };

  const visibleBatches = useMemo(
    () =>
      allBatches.filter(
        (b) =>
          b.department === "sales" && (!subDept || b.subDepartment === subDept),
      ),
    [allBatches, subDept],
  );

  const employeeRows = useMemo<EmployeeRow[]>(() => {
    const list: EmployeeRow[] = batchEmployees.map((emp) => {
      const reviews = reviewRows
        .filter(
          (r) =>
            String(r.employeeId ?? r.userId ?? "") === String(emp.id) ||
            (!!r.employeeName && norm(r.employeeName) === norm(emp.name)),
        )
        .sort((a, b) => Number(a.day) - Number(b.day));
      const info: Partial<ReviewRow> = reviews[0] ?? {};
      return { key: String(emp.id), emp, info, reviews };
    });
    const q = norm(search);
    return q ? list.filter((g) => norm(g.emp.name).includes(q)) : list;
  }, [batchEmployees, reviewRows, search]);

  // Sirf ek employee open rahe: typing slice ek hi list rakhta hai,
  // isliye ek saath kai panel open hone par data overwrite ho sakta hai.
  const toggle = (key: string) => setExpanded((p) => ({ [key]: !p[key] }));

  return (
    <div className="space-y-4 rounded-2xl bg-white p-4 shadow-sm md:p-6">
      {/* HEADER */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          {selectedBatch && (
            <button
              type="button"
              onClick={() => setSelectedBatch(null)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              title="Back to batches"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {selectedBatch
                ? `${selectedBatch.batchId} - ${selectedBatch.batchName}`
                : "Training Track Table"}
            </h2>
            <p className="text-sm text-slate-500">
              {selectedBatch
                ? `Employees: ${batchEmployees.length} · ${subLabel(selectedBatch.subDepartment)}`
                : `Batches: ${visibleBatches.length}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedBatch ? (
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee name"
                className="h-10 w-60 rounded-lg border border-slate-200 pl-8 pr-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
              />
            </div>
          ) : (
            <select
              value={subDept}
              onChange={(e) => setSubDept(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-green-600"
            >
              <option value="">All Sub Departments</option>
              <option value="presales">Pre-Sales</option>
              <option value="telesales">Tele-Sales</option>
            </select>
          )}

          <button
            type="button"
            onClick={refresh}
            disabled={loading || loadingBatches}
            className="flex h-10 items-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={loading || loadingBatches ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* ============ BATCH CARDS ============ */}
      {!selectedBatch && (
        <>
          {loadingBatches && (
            <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
              <Loader2 className="animate-spin" size={20} />
              Loading batches...
            </div>
          )}

          {!loadingBatches && visibleBatches.length === 0 && (
            <div className="rounded-lg border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">
              No batches found
            </div>
          )}

          {!loadingBatches && visibleBatches.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleBatches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBatch(b)}
                  className="group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-green-600 hover:shadow-md"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-700">
                      <Layers size={20} />
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        b.subDepartment === "presales"
                          ? "bg-green-100 text-green-700"
                          : "bg-indigo-100 text-indigo-700"
                      }`}
                    >
                      {subLabel(b.subDepartment)}
                    </span>
                  </div>
                  <p className="text-base font-extrabold text-slate-900">
                    {b.batchId}
                  </p>
                  <p className="truncate text-sm text-slate-500">
                    {b.batchName}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <Users size={14} className="text-green-700" />
                    {b.employeesCount} Employees
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* ============ SELECTED BATCH: EMPLOYEE TABLE ============ */}
      {selectedBatch && (
        <>
          {(loadingEmployees || loading) && (
            <div className="flex items-center justify-center gap-2 py-16 text-slate-500">
              <Loader2 className="animate-spin" size={20} />
              Loading...
            </div>
          )}

          {!loadingEmployees && !loading && error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-600">
              {error}
            </div>
          )}

          {!loadingEmployees &&
            !loading &&
            !error &&
            employeeRows.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">
                Is batch me koi employee nahi mila
              </div>
            )}

          {!loadingEmployees &&
            !loading &&
            !error &&
            employeeRows.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-green-800 text-md font-semibold text-white">
                    <tr>
                      <th className="px-4 py-3">#</th>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Emp Code</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Sub Dept</th>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Days Completed</th>
                      <th className="px-4 py-3">Last Review</th>
                      <th className="px-4 py-3">Track</th>
                      <th className="px-4 py-3 text-center">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {employeeRows.map((g, i) => {
                      const isOpen = !!expanded[g.key];
                      const doneDays = new Set(
                        g.reviews.map((r) => Number(r.day)),
                      );
                      const count = doneDays.size;
                      const pct = Math.min((count / TOTAL_DAYS) * 100, 100);
                      const lastReview =
                        g.reviews.length > 0
                          ? g.reviews.reduce((a, b) =>
                              new Date(b.completedAt).getTime() >
                              new Date(a.completedAt).getTime()
                                ? b
                                : a,
                            )
                          : null;

                      return (
                        <Fragment key={g.key}>
                          {/* EMPLOYEE ROW */}
                          <tr
                            onClick={() => toggle(g.key)}
                            className={`cursor-pointer hover:bg-slate-50 ${
                              isOpen ? "bg-green-50/40" : ""
                            }`}
                          >
                            <td className="px-4 py-4 text-slate-600">
                              {i + 1}
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatarColor(g.emp.name)}`}
                                >
                                  {initials(g.emp.name)}
                                </div>
                                <p className="text-lg font-bold text-slate-900">
                                  {g.emp.name || "-"}
                                </p>
                              </div>
                            </td>

                            <td className="px-4 py-4 text-slate-700">
                              {g.info.employeeCode ?? "-"}
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                                {selectedBatch.department}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  selectedBatch.subDepartment === "presales"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-indigo-100 text-indigo-700"
                                }`}
                              >
                                {subLabel(selectedBatch.subDepartment)}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                                {selectedBatch.batchId}
                              </span>
                            </td>

                            <td className="px-4 py-4">
                              <p className="mb-1 text-sm font-bold text-slate-800">
                                {count} / {TOTAL_DAYS}
                              </p>
                              <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className="h-full rounded-full bg-green-600"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {lastReview ? (
                                <div className="flex items-start gap-2">
                                  <Calendar
                                    size={14}
                                    className="mt-0.5 text-green-700"
                                  />
                                  <div>
                                    <p className="font-semibold text-slate-800">
                                      {formatDate(lastReview.completedAt)}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      Day {lastReview.day}
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400">
                                  No review yet
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-4">
                              <div className="flex flex-wrap gap-1.5">
                                {Array.from(
                                  { length: TOTAL_DAYS },
                                  (_, n) => n + 1,
                                ).map((d) => (
                                  <span
                                    key={d}
                                    className={`flex h-6 min-w-[28px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                                      doneDays.has(d)
                                        ? "bg-green-600 text-white"
                                        : "bg-slate-100 text-slate-400"
                                    }`}
                                  >
                                    D{d}
                                  </span>
                                ))}
                              </div>
                            </td>

                            <td className="px-4 py-4 text-center">
                              <span
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                                  isOpen
                                    ? "border-green-700 bg-green-700 text-white"
                                    : "border-slate-300 text-slate-600"
                                }`}
                              >
                                <ChevronDown
                                  size={16}
                                  className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                                />
                              </span>
                            </td>
                          </tr>

                          {/* EXPANDED PANEL - har section apna data khud fetch karta hai */}
                          {isOpen && (
                            <tr>
                              <td
                                colSpan={10}
                                className="bg-green-50/60 px-4 py-4"
                              >
                                <div className="space-y-4">
                                  <ReviewDetailsSection
                                    reviews={g.reviews}
                                    daysCompleted={count}
                                  />

                                  <QueriesSection
                                    employeeId={g.key}
                                    employeeName={g.emp.name}
                                    reviewDays={Array.from(doneDays)}
                                    reloadKey={reloadKey}
                                  />

                                  <MapAnswersSection
                                    employeeId={g.key}
                                    employeeName={g.emp.name}
                                    department={selectedBatch.department}
                                    subDepartment={selectedBatch.subDepartment}
                                    reloadKey={reloadKey}
                                  />

                                  <TypingScoresSection
                                    employeeId={g.key}
                                    employeeName={g.emp.name}
                                    subDepartment={selectedBatch.subDepartment}
                                    reloadKey={reloadKey}
                                  />

                                  <TestAnswersSection
                                    employeeId={g.key}
                                    employeeName={g.emp.name}
                                    department={selectedBatch.department}
                                    subDepartment={selectedBatch.subDepartment}
                                    reloadKey={reloadKey}
                                  />

                                  <VideoProgressSection
                                    employeeId={g.key}
                                    employeeName={g.emp.name}
                                    reloadKey={reloadKey}
                                  />
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </>
      )}
    </div>
  );
}
