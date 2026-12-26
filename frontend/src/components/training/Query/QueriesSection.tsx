import { useEffect, useMemo } from "react";
import {
  Loader2,
  Calendar,
  CheckCircle2,
  MessageCircleQuestion,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { getTrainingQueries } from "@/redux/features/trainingQuery/trainingQuerySlice";
import QueryAnswerButton from "./QueryAnswerButton";
import { formatDate, norm, type Id } from "../Query/trackShared";

/* ---------- raw API shapes ---------- */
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
type RawGroup = { day?: number; modules?: RawModule[] };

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

type Props = {
  employeeId: string;
  employeeName: string;
  reviewDays: number[]; // fallback matching ke liye (jab queries me owner na ho)
  reloadKey?: number;
};

export default function QueriesSection({
  employeeId,
  employeeName,
  reviewDays,
  reloadKey = 0,
}: Props) {
  const dispatch = useAppDispatch();
  const { groups: queryGroups, fetching: loading } = useAppSelector(
    (s) => s.trainingQuery,
  );

  useEffect(() => {
    dispatch(getTrainingQueries(undefined));
  }, [dispatch, reloadKey]);

  const allQueries = useMemo(
    () => normalizeQueries(queryGroups as unknown as RawGroup[]),
    [queryGroups],
  );

  const byDate = useMemo(() => {
    const hasOwner = allQueries.some((q) => q.ownerKey);
    const days = new Set(reviewDays);
    const mine = allQueries.filter((q) =>
      hasOwner
        ? q.ownerKey === employeeId ||
          (!!q.ownerName && norm(q.ownerName) === norm(employeeName))
        : days.has(Number(q.day)),
    );
    const map = new Map<string, FlatQuery[]>();
    mine.forEach((q) => {
      const k = formatDate(q.date);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(q);
    });
    return Array.from(map.entries());
  }, [allQueries, employeeId, employeeName, reviewDays]);

  const total = byDate.reduce((s, [, l]) => s + l.length, 0);

  return (
    <div className="overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-gradient-to-r from-amber-500 to-orange-400 px-4 py-3">
        <div className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <MessageCircleQuestion size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Questions Raised</p>
            <p className="text-[11px] text-white/80">Date wise timeline</p>
          </div>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-700">
          {total} Total
        </span>
      </div>

      <div className="bg-amber-50/40 p-4">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" />
            Loading questions...
          </div>
        ) : byDate.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <MessageCircleQuestion size={22} />
            </span>
            <p className="text-sm font-semibold text-slate-700">
              Koi question raise nahi hua
            </p>
            <p className="text-xs text-slate-500">
              Jab employee question raise karega, yahan dikhega
            </p>
          </div>
        ) : (
          <div className="relative space-y-5 pl-6">
            <div className="absolute bottom-2 left-[7px] top-2 w-0.5 bg-amber-200" />
            {byDate.map(([date, list]) => (
              <div key={date} className="relative">
                <span className="absolute -left-6 top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-amber-500 shadow ring-2 ring-amber-200" />
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-sm font-bold text-slate-800 shadow-sm ring-1 ring-amber-100">
                    <Calendar size={14} className="text-amber-600" />
                    {date}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                    {list.length} {list.length > 1 ? "questions" : "question"}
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
                              <CheckCircle2 size={11} />
                              Answered
                            </span>
                          )}
                        </div>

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
  );
}
