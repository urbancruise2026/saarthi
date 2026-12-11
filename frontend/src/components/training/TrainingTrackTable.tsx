import { Fragment, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Search,
  RefreshCw,
  ChevronDown,
  Calendar,
  BookOpen,
  CheckCircle2,
  MessageCircleQuestion,
  Users,
  Layers,
  ArrowLeft,
  MapPin,
  Keyboard,
  Video,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchAllReviews } from "@/redux/features/TrainingReview/trainingReviewSlice";
import { getTrainingQueries } from "@/redux/features/trainingQuery/trainingQuerySlice";
import QueryAnswerButton from "./Query/QueryAnswerButton";
import {
  fetchBatches,
  fetchBatchEmployees,
} from "@/redux/features/TrainingBatch/TrainingBatchSlice";
import type { Batch } from "@/redux/features/TrainingBatch/TrainingBatchApi";
// Types API file se (path apne hisaab se)
import type {
  ModuleQuestion,
  SavedMapAnswer,
} from "@/redux/features/TrainingMapQuery/trainingMapQueryApi";
import {
  getModuleQuestions,
  getAllMapAnswers,
} from "@/redux/features/TrainingMapQuery/trainingMapQuerySlice";
import { getTrackTypingScores } from "@/redux/features/trainingTyping/trainingTypingSlice";
import type { SavedTypingEntry } from "@/redux/features/trainingTyping/trainingTypingApi";
import { fetchProgressReport } from "@/redux/features/TrainingVideoProgress/trainingVideoProgressSlice";
import type { ProgressReportRow } from "@/redux/features/TrainingVideoProgress/trainingVideoProgressApi";
import VideoProgressSection from "./VideoProgressSection";
const TOTAL_DAYS = 8;
const EMPTY_BATCHES: Batch[] = [];
const EMPTY_EMPLOYEES: BatchEmployee[] = [];

const MAP_MODULES = [
  { key: "google_map_1", label: "Google Map 1" },
  { key: "google_map_2", label: "Google Map 2" },
] as const;

const EMPTY_MAP_QUESTIONS: Record<string, ModuleQuestion[]> = {};
const EMPTY_MAP_ANSWERS: Record<string, SavedMapAnswer[]> = {};
const EMPTY_TYPING: SavedTypingEntry[] = [];
const EMPTY_REPORT: ProgressReportRow[] = [];

/* ============================ Types ============================ */

type Id = string | number;

type BatchEmployee = { id: Id; name: string };

// Review table ki ek row
type ReviewRow = {
  id: Id;
  day: number | string;
  employeeId?: Id;
  userId?: Id;
  employeeCode?: string;
  employeeName?: string;
  moduleName?: string;
  understood?: string;
  learned?: string;
  suggestions?: string;
  assistance?: string;
  assistanceDetails?: string;
  completedAt: string;
};

// Ek employee ki poori row (batch employee + uske reviews)
type EmployeeRow = {
  key: string;
  emp: BatchEmployee;
  info: Partial<ReviewRow>;
  reviews: ReviewRow[];
};

// Redux me trainingBatch slice ka jo hissa yaha chahiye
type TrainingBatchState = {
  batches?: Batch[];
  loading?: boolean;
  batchEmployees?: BatchEmployee[];
  loadingBatchEmployees?: boolean;
};

// Redux me trainingMapQuery slice ka jo hissa yaha chahiye
type TrainingMapQueryState = {
  questionsByModule?: Record<string, ModuleQuestion[]>;
  allAnswersByModule?: Record<string, SavedMapAnswer[]>;
};

// Redux me trainingTyping slice ka jo hissa yaha chahiye
type TrainingTypingState = {
  trackScores?: SavedTypingEntry[];
  trackFetching?: boolean;
};

// Redux me trainingVideoProgress slice ka jo hissa yaha chahiye
type TrainingVideoState = {
  report?: ProgressReportRow[];
  loadingReport?: boolean;
  error?: string | null;
};

// API se aane wale queries ka raw shape
type RawQuery = {
  id?: Id;
  employeeId?: Id;
  userId?: Id;
  employeeCode?: Id;
  employeeName?: string;
  question?: string;
  query?: string;
  text?: string;
  createdAt?: string;
  date?: string;
  raisedAt?: string;
  answer?: string;
  reply?: string;
  response?: string;
  answeredAt?: string;
  repliedAt?: string;
};

type RawModule = {
  moduleName?: string;
  module?: string;
  name?: string;
  queries?: RawQuery[];
  questions?: RawQuery[];
};

type RawGroup = {
  day?: number;
  modules?: RawModule[];
};

type FlatQuery = {
  id: string;
  day?: number;
  moduleName?: string;
  question: string;
  date?: string;
  ownerKey?: string;
  ownerName?: string;
  answer?: string;
  answeredAt?: string;
};

/* ============================ Helpers ============================ */

const formatDate = (d?: string) => {
  if (!d) return "-";
  const date = new Date(d);
  return isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

// seconds -> "3m 05s"
const fmtSec = (s?: number) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  const m = Math.floor(n / 60);
  const sec = n % 60;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
};

const norm = (s?: string) =>
  String(s ?? "")
    .trim()
    .toLowerCase();

const AVATAR_COLORS = [
  "bg-emerald-700",
  "bg-blue-600",
  "bg-purple-600",
  "bg-teal-600",
  "bg-orange-500",
  "bg-rose-600",
];

const initials = (name?: string) =>
  (name ?? "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const avatarColor = (name?: string) => {
  const n = (name ?? "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[n % AVATAR_COLORS.length];
};

const understoodStyle = (v?: string) =>
  v === "yes"
    ? "bg-green-100 text-green-700"
    : v === "partially"
      ? "bg-orange-100 text-orange-600"
      : "bg-red-100 text-red-600";

const subLabel = (s?: string) =>
  s === "presales" ? "Pre-Sales" : "Tele-Sales";

const normalizeQueries = (groups: RawGroup[]): FlatQuery[] => {
  const out: FlatQuery[] = [];
  (groups ?? []).forEach((g) => {
    (g.modules ?? []).forEach((m) => {
      (m.queries ?? m.questions ?? []).forEach((q, idx) => {
        const owner = q.employeeId ?? q.userId ?? q.employeeCode;
        out.push({
          id: String(q.id ?? `${g.day}-${m.moduleName}-${idx}`),
          day: g.day,
          moduleName: m.moduleName ?? m.module ?? m.name,
          question: q.question ?? q.query ?? q.text ?? "",
          date: q.createdAt ?? q.date ?? q.raisedAt,
          ownerKey: owner != null ? String(owner) : undefined,
          ownerName: q.employeeName,
          answer: q.answer ?? q.reply ?? q.response ?? undefined,
          answeredAt: q.answeredAt ?? q.repliedAt ?? undefined,
        });
      });
    });
  });
  return out;
};

/* ============================ Component ============================ */

export default function TrainingTrackTable() {
  const dispatch = useAppDispatch();

  const { rows, loading, error } = useAppSelector(
    (s) => s.trainingReview.track,
  );
  const reviewRows = rows as unknown as ReviewRow[];

  const { groups: queryGroups, fetching: queriesLoading } = useAppSelector(
    (s) => s.trainingQuery,
  );

  // Batches (store key: trainingBatch)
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

  // Typing scores (HR track) - store key: trainingTyping
  const typingState = useAppSelector(
    (s) =>
      (s as unknown as { trainingTyping?: TrainingTypingState }).trainingTyping,
  );
  const typingScores = typingState?.trackScores ?? EMPTY_TYPING;
  const typingLoading = typingState?.trackFetching ?? false;

  // Video progress (store key: trainingVideoProgress)
  const videoState = useAppSelector(
    (s) =>
      (s as unknown as { trainingVideoProgress?: TrainingVideoState })
        .trainingVideoProgress,
  );
  const videoReport = videoState?.report ?? EMPTY_REPORT;
  const videoLoading = videoState?.loadingReport ?? false;

  const videoError = videoState?.error;
  console.log("VIDEO", {
    videoState,
    videoError,
    ids: batchEmployees.map((e) => e.id),
  });
  const mapState = useAppSelector(
    (s) =>
      (s as unknown as { trainingMapQuery?: TrainingMapQueryState })
        .trainingMapQuery,
  );
  const mapQuestions = mapState?.questionsByModule ?? EMPTY_MAP_QUESTIONS;
  const mapAnswersByModule = mapState?.allAnswersByModule ?? EMPTY_MAP_ANSWERS;
  const [mapLoading, setMapLoading] = useState(false);
  const [mapReload, setMapReload] = useState(0);

  // 1) Saare sales batches load karo
  useEffect(() => {
    dispatch(fetchBatches({ department: "sales" }));
    dispatch(getTrainingQueries(undefined));
  }, [dispatch]);

  // 2) Batch select hote hi: uske employees + reviews laao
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

  // 3) Batch select hote hi: Google Map questions + answers slice se laao
  useEffect(() => {
    if (!selectedBatch) return;
    let cancelled = false;
    const base = {
      department: selectedBatch.department,
      subDepartment: selectedBatch.subDepartment,
    };

    setMapLoading(true);
    Promise.all(
      MAP_MODULES.flatMap((m) => [
        dispatch(getModuleQuestions({ ...base, moduleKey: m.key })),
        dispatch(getAllMapAnswers({ ...base, moduleKey: m.key })),
      ]),
    ).finally(() => {
      if (!cancelled) setMapLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [dispatch, selectedBatch, mapReload]);

  // 4) Batch ke employees aate hi unke typing scores laao
  useEffect(() => {
    if (!selectedBatch || batchEmployees.length === 0) return;
    dispatch(
      getTrackTypingScores({
        subDepartment: selectedBatch.subDepartment,
        employeeIds: batchEmployees.map((e) => e.id),
      }),
    );
  }, [dispatch, selectedBatch, batchEmployees, mapReload]);

  // 5) Batch ke employees aate hi unka video progress laao
  useEffect(() => {
    if (!selectedBatch || batchEmployees.length === 0) return;
    dispatch(
      fetchProgressReport({
        employeeIds: batchEmployees.map((e) => e.id).join(","),
        limit: 2000,
      }),
    );
  }, [dispatch, selectedBatch, batchEmployees, mapReload]);

  const refresh = () => {
    setMapReload((n) => n + 1);
    dispatch(fetchBatches({ department: "sales" }));
    dispatch(getTrainingQueries(undefined));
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

  const allQueries = useMemo(
    () => normalizeQueries(queryGroups as unknown as RawGroup[]),
    [queryGroups],
  );

  // Batch ke HAR employee ki row banao (review ho ya na ho)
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

  const queriesByDate = (g: EmployeeRow) => {
    const hasOwner = allQueries.some((q) => q.ownerKey);
    const days = new Set(g.reviews.map((r) => Number(r.day)));
    const mine = allQueries.filter((q) =>
      hasOwner
        ? q.ownerKey === g.key ||
          (!!q.ownerName && norm(q.ownerName) === norm(g.emp.name))
        : days.has(Number(q.day)),
    );
    const map = new Map<string, FlatQuery[]>();
    mine.forEach((q) => {
      const k = formatDate(q.date);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(q);
    });
    return Array.from(map.entries());
  };

  // Ek employee ke Google Map 1 / 2 ke answers
  const getMapData = (empKey: string) =>
    MAP_MODULES.map((m) => {
      const answers = (mapAnswersByModule[m.key] ?? []).filter(
        (a) => String(a.employee_id) === empKey,
      );
      const answered = answers.filter((a) => a.answer?.trim()).length;
      const total = mapQuestions[m.key]?.length ?? 0;
      return { ...m, answers, answered, total };
    });

  // Ek employee ke typing scores (employee wise)
  const getTypingData = (empKey: string) => {
    const list = typingScores.filter((t) => String(t.employee_id) === empKey);
    const best = list.reduce((m, t) => Math.max(m, Number(t.score)), 0);
    return { list, best };
  };

  // Ek employee ka video progress (kitna dekha / kitna skip kiya)
  const getVideoData = (empKey: string) => {
    const list = videoReport
      .filter((r) => String(r.employee_id) === empKey)
      .sort((a, b) => a.module_id - b.module_id || a.pass_no - b.pass_no);
    const completed = list.filter((r) => r.completed === 1).length;
    return { list, completed };
  };

  const toggle = (key: string) =>
    setExpanded((p) => ({ ...p, [key]: !p[key] }));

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
                      const qByDate = isOpen ? queriesByDate(g) : [];
                      const mapData = isOpen ? getMapData(g.key) : [];
                      const typingData = isOpen
                        ? getTypingData(g.key)
                        : { list: [] as SavedTypingEntry[], best: 0 };
                      const videoData = isOpen
                        ? getVideoData(g.key)
                        : { list: [] as ProgressReportRow[], completed: 0 };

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
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatarColor(
                                    g.emp.name,
                                  )}`}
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
                                  className={`transition-transform ${
                                    isOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </span>
                            </td>
                          </tr>

                          {/* EXPANDED PANEL */}
                          {isOpen && (
                            <tr>
                              <td
                                colSpan={10}
                                className="bg-green-50/60 px-4 py-4"
                              >
                                {/* REVIEW DETAILS */}
                                <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                                  <div className="mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-sm font-bold text-green-800">
                                      <BookOpen size={16} />
                                      Day-wise Training Review Details
                                    </div>
                                    <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-green-700">
                                      <CheckCircle2 size={14} />
                                      {count} Days Completed
                                    </span>
                                  </div>

                                  {g.reviews.length === 0 ? (
                                    <div className="rounded-lg bg-white py-6 text-center text-sm text-slate-500">
                                      Is employee ne abhi tak koi review submit
                                      nahi kiya
                                    </div>
                                  ) : (
                                    <div className="overflow-x-auto rounded-lg bg-white">
                                      <table className="w-full min-w-[900px] text-left text-sm">
                                        <thead className="bg-green-50 text-xs font-semibold text-slate-600">
                                          <tr>
                                            <th className="px-4 py-2.5">Day</th>
                                            <th className="px-4 py-2.5">
                                              Module
                                            </th>
                                            <th className="px-4 py-2.5">
                                              Understood
                                            </th>
                                            <th className="px-4 py-2.5">
                                              Learned
                                            </th>
                                            <th className="px-4 py-2.5">
                                              Suggestions
                                            </th>
                                            <th className="px-4 py-2.5">
                                              Assistance
                                            </th>
                                            <th className="px-4 py-2.5">
                                              Date
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {g.reviews.map((r) => (
                                            <tr key={r.id}>
                                              <td className="px-4 py-2.5">
                                                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                                                  Day {r.day}
                                                </span>
                                              </td>
                                              <td className="px-4 py-2.5">
                                                {r.moduleName ?? "-"}
                                              </td>
                                              <td className="px-4 py-2.5">
                                                <span
                                                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${understoodStyle(
                                                    r.understood,
                                                  )}`}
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
                                                title={
                                                  r.assistanceDetails ?? ""
                                                }
                                              >
                                                {r.assistance === "yes"
                                                  ? r.assistanceDetails || "Yes"
                                                  : "No"}
                                              </td>
                                              <td className="px-4 py-2.5">
                                                {formatDate(r.completedAt)}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>

                                {/* QUERIES: DATE WISE */}
                                <div className="mt-4 overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm">
                                  <div className="flex items-center justify-between bg-gradient-to-r from-amber-500 to-orange-400 px-4 py-3">
                                    <div className="flex items-center gap-2.5 text-white">
                                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                                        <MessageCircleQuestion size={18} />
                                      </span>
                                      <div>
                                        <p className="text-sm font-bold leading-tight">
                                          Questions Raised
                                        </p>
                                        <p className="text-[11px] text-white/80">
                                          Date wise timeline
                                        </p>
                                      </div>
                                    </div>
                                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-700">
                                      {qByDate.reduce(
                                        (s, [, l]) => s + l.length,
                                        0,
                                      )}{" "}
                                      Total
                                    </span>
                                  </div>

                                  <div className="bg-amber-50/40 p-4">
                                    {queriesLoading ? (
                                      <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                        Loading questions...
                                      </div>
                                    ) : qByDate.length === 0 ? (
                                      <div className="flex flex-col items-center gap-2 py-8 text-center">
                                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                                          <MessageCircleQuestion size={22} />
                                        </span>
                                        <p className="text-sm font-semibold text-slate-700">
                                          Koi question raise nahi hua
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          Jab employee question raise karega,
                                          yahan dikhega
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="relative space-y-5 pl-6">
                                        <div className="absolute bottom-2 left-[7px] top-2 w-0.5 bg-amber-200" />
                                        {qByDate.map(([date, list]) => (
                                          <div key={date} className="relative">
                                            <span className="absolute -left-6 top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-amber-500 shadow ring-2 ring-amber-200" />
                                            <div className="mb-2 flex items-center gap-2">
                                              <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-sm font-bold text-slate-800 shadow-sm ring-1 ring-amber-100">
                                                <Calendar
                                                  size={14}
                                                  className="text-amber-600"
                                                />
                                                {date}
                                              </span>
                                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                                                {list.length}{" "}
                                                {list.length > 1
                                                  ? "questions"
                                                  : "question"}
                                              </span>
                                            </div>

                                            <div className="space-y-2">
                                              {list.map((q, idx) => (
                                                <div
                                                  key={q.id}
                                                  className="flex items-start gap-3 rounded-lg border border-slate-100 border-l-4 border-l-amber-400 bg-white px-3 py-2.5 shadow-sm transition hover:-translate-y-px hover:shadow-md"
                                                >
                                                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[11px] font-extrabold text-amber-700">
                                                    Q{idx + 1}
                                                  </span>
                                                  <div className="min-w-0 flex-1">
                                                    <p className="break-words text-sm font-semibold text-slate-800">
                                                      {q.question}
                                                    </p>
                                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                      {q.day != null && (
                                                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-bold text-green-700">
                                                          Day {q.day}
                                                        </span>
                                                      )}
                                                      {q.moduleName && (
                                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                                                          {q.moduleName}
                                                        </span>
                                                      )}
                                                      {q.answer && (
                                                        <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                                          <CheckCircle2
                                                            size={11}
                                                          />
                                                          Answered
                                                        </span>
                                                      )}
                                                    </div>

                                                    {/* GIVE ANSWER */}
                                                    <QueryAnswerButton
                                                      queryId={q.id}
                                                      day={q.day}
                                                      existingAnswer={q.answer}
                                                      answeredAt={q.answeredAt}
                                                    />
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* GOOGLE MAP: QUESTION & ANSWER */}
                                <div className="mt-4 overflow-hidden rounded-xl border border-sky-200 bg-white shadow-sm">
                                  <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-cyan-500 px-4 py-3">
                                    <div className="flex items-center gap-2.5 text-white">
                                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                                        <MapPin size={18} />
                                      </span>
                                      <div>
                                        <p className="text-sm font-bold leading-tight">
                                          Google Map Questions &amp; Answers
                                        </p>
                                        <p className="text-[11px] text-white/80">
                                          {g.emp.name}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-sky-700">
                                      {mapData.reduce(
                                        (s, m) => s + m.answered,
                                        0,
                                      )}{" "}
                                      /{" "}
                                      {mapData.reduce((s, m) => s + m.total, 0)}{" "}
                                      Answered
                                    </span>
                                  </div>

                                  <div className="space-y-4 bg-sky-50/40 p-4">
                                    {mapLoading ? (
                                      <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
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
                                                {m.answered} / {m.total}{" "}
                                                answered
                                              </span>
                                            </div>
                                            {m.answers.length > 0 && (
                                              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                                <Calendar
                                                  size={12}
                                                  className="text-sky-600"
                                                />
                                                Submitted:{" "}
                                                {formatDate(
                                                  m.answers[
                                                    m.answers.length - 1
                                                  ].created_at,
                                                )}
                                              </span>
                                            )}
                                          </div>

                                          {m.answers.length === 0 ? (
                                            <p className="py-3 text-center text-sm text-slate-500">
                                              Is employee ne abhi tak {m.label}{" "}
                                              ke answers submit nahi kiye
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

                                {/* TYPING SCORES */}
                                <div className="mt-4 overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm">
                                  <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-purple-500 px-4 py-3">
                                    <div className="flex items-center gap-2.5 text-white">
                                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                                        <Keyboard size={18} />
                                      </span>
                                      <div>
                                        <p className="text-sm font-bold leading-tight">
                                          Typing Scores
                                        </p>
                                        <p className="text-[11px] text-white/80">
                                          {g.emp.name}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700">
                                        {typingData.list.length} Tests
                                      </span>
                                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-700">
                                        Best: {typingData.best} WPM
                                      </span>
                                    </div>
                                  </div>

                                  <div className="bg-violet-50/40 p-4">
                                    {typingLoading ? (
                                      <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
                                        <Loader2
                                          size={16}
                                          className="animate-spin"
                                        />
                                        Loading typing scores...
                                      </div>
                                    ) : typingData.list.length === 0 ? (
                                      <p className="py-4 text-center text-sm text-slate-500">
                                        Is employee ne abhi tak typing test nahi
                                        diya
                                      </p>
                                    ) : (
                                      <div className="overflow-x-auto rounded-lg bg-white">
                                        <table className="w-full min-w-[600px] text-left text-sm">
                                          <thead className="bg-violet-50 text-xs font-semibold text-slate-600">
                                            <tr>
                                              <th className="px-4 py-2.5">
                                                Training Day
                                              </th>
                                              <th className="px-4 py-2.5">
                                                Date
                                              </th>
                                              <th className="px-4 py-2.5">
                                                Day
                                              </th>
                                              <th className="px-4 py-2.5">
                                                Time
                                              </th>
                                              <th className="px-4 py-2.5">
                                                Score (WPM)
                                              </th>
                                              <th className="px-4 py-2.5">
                                                Accuracy
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-100">
                                            {typingData.list.map((t) => (
                                              <tr key={t.id}>
                                                <td className="px-4 py-2.5">
                                                  <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                                                    Day {t.training_day}
                                                  </span>
                                                </td>
                                                <td className="px-4 py-2.5">
                                                  {t.date}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                  {t.day}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                  {t.time}
                                                </td>
                                                <td className="px-4 py-2.5 font-bold text-slate-900">
                                                  {Number(t.score)}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                  {t.accuracy != null
                                                    ? `${t.accuracy}%`
                                                    : "-"}
                                                </td>
                                              </tr>
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* VIDEO PROGRESS */}
                                <VideoProgressSection
                                  employeeId={g.key}
                                  employeeName={g.emp.name}
                                />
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
