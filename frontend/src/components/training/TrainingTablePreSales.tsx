import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  CalendarDays,
  Clock,
  FileText,
  Headphones,
  Keyboard,
  Layers,
  MessageSquareText,
  PlayCircle,
  Users,
  MapPin,
  X,
  FileCheck,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ClipboardCheck,
} from "lucide-react";
import type { TrainingCategory } from "../../redux/features/TrainingModule/traininModuleApi";
import { SUB_DEPARTMENT_LABEL, type ModuleKey } from "./constants";
import type { ReviewMap } from "./types";
import DayNumberCell from "./DayNumberCell";
import LeadFileButton from "./LeadFileButton";
import QueryModal from "./Query/QueryModal";
import AnswersModal from "./Query/AnswersModal";
import TypingModal from "./TypingModal";
import { getDayDate } from "./utils";
import {
  Cell,
  ModeHeader,
  Pill,
  SectionHeading,
  TrainerBadge,
} from "./TableParts";

import GoogleMapQuestionsModal from "./GoogleMap/GoogleMapQuestionsModal";
import TypingTestModal from "./TypingTest/TypingTestModal";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { saveMyTypingResult } from "@/redux/features/trainingTyping/trainingTypingSlice"; // apna path

// NEW: Training Test (Test 1 / Test 2)
import TestModal from "./TestModal/TestMoal";
import {
  getTestStatus,
  testStatusKey,
  type TestModuleKey,
} from "@/redux/features/TrainingTest/trainingTestSlice";

type Props = {
  subDepartment: "presales" | "telesales";
  reviews: ReviewMap;
  startDate: string | null;
  onOpenReview: (day: number) => void;
  onOpenLead: (category: TrainingCategory, moduleKey: ModuleKey) => void;
};

const TYPING_TUTOR_URL = "https://www.speedtypingonline.com/typing-lessons";
const GOOGLE_MAP_VIDEO_URL =
  "https://www.youtube.com/embed/02m6FLqfxd4?si=kLMN2dALRM3iHNLi";
const thClass =
  "sticky top-0 z-20 bg-blue-900 px-3 py-1 text-base font-extrabold";

// Query modal / backend ko jaane wala module name (Pre-Sales, day-wise)
const DAY_MODULE_NAME: Record<number, string> = {
  1: "Joining Formalities & Company Introduction",
  2: "Veh. - 1",
  3: "Veh. - 2",
  4: "Veh. - 2 + Test - 1",
  5: "Overview (PPT) + PINAAK Overview",
  6: "Leads + Lead Mgmt System",
  7: "Recorded Calls + Pre-Sales Process",
  8: "Script + Test - 2",
};

const EMPTY_STATUS: Record<string, { status?: string }> = {};

// Day 9, 15, 21 = "Pre-Sales Start" (review / query nahi hota)
function PlainDayCell({ day, date }: { day: number; date: string }) {
  return (
    <td className="border-b border-r border-slate-200 px-3 py-4 align-middle">
      <div className="text-center text-3xl font-black leading-none text-slate-900">
        Day {day}
      </div>
      <div className="mt-2 text-center text-xl font-bold leading-none text-slate-700">
        {date}
      </div>
    </td>
  );
}

export default function TrainingTablePreSales({
  subDepartment,
  reviews,
  startDate,
  onOpenReview,
  onOpenLead,
}: Props) {
  const dispatch = useAppDispatch();

  // store me reducer key "trainingBatch" hai. Parent ne fetchMyBatch dispatch kiya hai, yahan sirf read karo
  const batchState = useAppSelector((s) => s.trainingBatch);
  const myBatch = batchState?.myBatch ?? null;
  const loadingMyBatch = batchState?.loadingMyBatch ?? false;

  const joineeNames = loadingMyBatch
    ? "Loading..."
    : Array.isArray(myBatch?.employees) && myBatch.employees.length > 0
      ? myBatch.employees.map((e) => e.name).join(", ")
      : "-";

  // Batch ID + Batch Name  ->  "UC-Batch-01 (Batch Name)"
  const batchLabel = loadingMyBatch
    ? "Loading..."
    : myBatch
      ? `${myBatch.batchId}${myBatch.batchName ? ` (${myBatch.batchName})` : ""}`
      : "-";

  // Date ab batch se aayegi; batch me na ho to parent wali prop fallback
  const effectiveStartDate = myBatch?.startDate ?? startDate;

  // kis day ke liye query modal khula hai (null = band)
  const [queryDay, setQueryDay] = useState<number | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);

  // kis day ke answers popup me dikhane hain (null = band)
  const [answerDay, setAnswerDay] = useState<number | null>(null);

  // kis day ke liye typing popup khula hai (null = band)
  const [typingDay, setTypingDay] = useState<number | null>(null);
  const [mapModule, setMapModule] = useState<
    "google_map_1" | "google_map_2" | null
  >(null);

  // Typing Info button ka popup -> 5 Minute Typing Test (null = band)
  const [typingInfoDay, setTypingInfoDay] = useState<number | null>(null);

  // Test 1 / Test 2 popup (null = band)
  const [testModule, setTestModule] = useState<TestModuleKey | null>(null);

  // Test ka status (submitted hai ya nahi) -> button par tick dikhane ke liye
  const testStatus = useAppSelector(
    (s: any) => s.trainingTest?.statusByModule ?? EMPTY_STATUS,
  );

  // Page khulte hi dono tests ka status lao
  useEffect(() => {
    (["test_1", "test_2"] as const).forEach((moduleKey) => {
      dispatch(
        getTestStatus({ department: "sales", subDepartment, moduleKey }),
      );
    });
  }, [dispatch, subDepartment]);

  // Esc se sirf video popup band karo (typing test modal apna Esc khud handle karta hai)
  useEffect(() => {
    if (!videoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVideoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [videoOpen]);

  const videoBtn = (key: ModuleKey) => (
    <LeadFileButton
      category="lead_video"
      onClick={() => onOpenLead("lead_video", key)}
    />
  );

  // Classroom text ke saamne hi dikhne wala chhota icon button
  const showAnswerBtn = (day: number) => (
    <button
      type="button"
      title="Show Answers"
      aria-label="Show Answers"
      onClick={() => setAnswerDay(day)}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-blue-800 shadow-sm ring-1 ring-blue-200 transition hover:bg-blue-50"
    >
      <MessageSquareText size={16} />
    </button>
  );

  // Typing icon button (Typing Tutor text ke bagal me, click par score popup khulta hai)
  const typingBtn = (day: number) => (
    <button
      type="button"
      title="Typing Scores"
      aria-label="Typing Scores"
      onClick={() => setTypingDay(day)}
      className="flex flex-col items-center justify-center gap-1 shrink-0 rounded-full text-green-800 transition hover:text-green-900"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-green-300 hover:bg-green-50">
        <FileCheck size={16} />
      </span>

      <span className="text-[10px] font-bold leading-none text-slate-600">
        Typing Score
      </span>
    </button>
  );

  // Typing Info button -> 5 Minute Typing Test modal kholta hai
  const typingInfoBtn = (day: number) => (
    <button
      type="button"
      title="Typing test"
      aria-label="Typing Info"
      onClick={() => setTypingInfoDay(day)}
      className="flex flex-col items-center justify-center gap-1 shrink-0 rounded-full text-blue-800 transition hover:text-blue-900"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-blue-300 hover:bg-blue-50">
        <ChartNoAxesColumnIncreasing size={16} />
      </span>

      <span className="text-[10px] font-bold leading-none text-slate-600">
        Typing Test
      </span>
    </button>
  );

  // Typing Tutor button -> speedtypingonline lessons naye tab me kholta hai
  const typingTutorBtn = () => (
    <a
      href={TYPING_TUTOR_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Typing Tutor"
      aria-label="Typing Tutor"
      className="flex flex-col items-center justify-center gap-1 shrink-0 rounded-full text-purple-800 transition hover:text-purple-900"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-purple-300 hover:bg-purple-50">
        <Keyboard size={16} />
      </span>

      <span className="text-[10px] font-bold leading-none text-slate-600">
        Tutor
      </span>
    </a>
  );

  const mapBtn = (key: "google_map_1" | "google_map_2") => (
    <button
      type="button"
      title="Google Map Questions"
      aria-label="Google Map Questions"
      onClick={() => setMapModule(key)}
      className="flex flex-col items-center justify-center gap-1 shrink-0 text-green-800 transition hover:text-green-900"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-green-300 hover:bg-green-50">
        <MapPin size={16} />
      </span>

      <span className="text-[10px] font-bold leading-none text-slate-600">
        Google Map Test
      </span>
    </button>
  );

  // Test 1 / Test 2 button (submit ho chuka ho to green tick)
  const testBtn = (key: TestModuleKey) => {
    const submitted =
      testStatus[testStatusKey(subDepartment, key)]?.status === "submitted";

    return (
      <button
        type="button"
        title={submitted ? "Already submitted" : "Start Test"}
        aria-label="Start Test"
        onClick={() => setTestModule(key)}
        className={`flex flex-col items-center justify-center gap-1 shrink-0 transition ${
          submitted ? "text-green-800" : "text-purple-800 hover:text-purple-900"
        }`}
      >
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ${
            submitted ? "ring-green-300" : "ring-purple-300 hover:bg-purple-50"
          }`}
        >
          {submitted ? (
            <CheckCircle2 size={16} />
          ) : (
            <ClipboardCheck size={16} />
          )}
        </span>

        <span className="text-[10px] font-bold leading-none text-slate-600">
          {submitted ? "Submitted" : "Start Test"}
        </span>
      </button>
    );
  };

  // Day 2 + 3 ke merged Practical cell ke pills
  const vehicleStack = () => (
    <>
      <Pill tone="green" className="w-full flex-1">
        <div className="text-center text-base font-extrabold leading-7 text-slate-800">
          Veh. Research +
          <br />
          Group Discuss
        </div>
      </Pill>

      {/* Typing Tutor (Day 2) */}
      <Pill tone="green" className="w-full flex-1 gap-3">
        <span className="text-center text-base font-extrabold leading-7 text-slate-800">
          Typing Tutor
        </span>
        {typingTutorBtn()}
        {typingInfoBtn(5)}
        {typingBtn(5)}
      </Pill>

      <Pill tone="green" className="w-full flex-1 gap-3">
        <div className="text-center text-base font-extrabold leading-7 text-slate-800">
          Google Maps
        </div>
        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white shadow hover:bg-red-700 active:scale-95 transition"
        >
          ▶
        </button>
        {mapBtn("google_map_1")}
      </Pill>
    </>
  );

  // Day 5 + 6 + 7 ke merged Practical cell ke pills
  const learningStack = () => (
    <>
      <Pill tone="green" className="w-full flex-1">
        <div className="text-center text-xl font-extrabold leading-9 text-slate-800">
          Group Discuss
        </div>
      </Pill>

      {/* Typing Tutor (Day 5) */}
      <Pill tone="green" className="w-full flex-1 gap-3">
        <span className="text-center text-base font-extrabold leading-7 text-slate-800">
          Typing Tutor
        </span>
        {typingTutorBtn()}
        {typingInfoBtn(5)}
        {typingBtn(5)}
      </Pill>

      <Pill tone="green" className="w-full flex-1 gap-3">
        <div className="text-center text-base font-extrabold leading-7 text-slate-800">
          Google Maps
        </div>
        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white shadow hover:bg-red-700 active:scale-95 transition"
        >
          ▶
        </button>
        {mapBtn("google_map_2")}
      </Pill>
    </>
  );

  const dayCell = (day: number) => (
    <DayNumberCell
      day={day}
      date={getDayDate(effectiveStartDate, day)}
      review={reviews[day]}
      onOpen={onOpenReview}
      onQuery={(d) => setQueryDay(d)}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* THICK SCROLLBAR CSS (sirf is table ke liye) */}
      <style>{`
        .custom-scroll {
          scrollbar-width: auto !important;
          scrollbar-color: auto !important;
        }
        .custom-scroll::-webkit-scrollbar {
          width: 20px !important;
          height: 20px !important;
        }
        .custom-scroll::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
          background: #94a3b8;
          border-radius: 10px;
          border: 4px solid #f1f5f9;
        }
        .custom-scroll::-webkit-scrollbar-thumb:hover {
          background: #64748b;
        }
        .custom-scroll::-webkit-scrollbar-corner {
          background: #f1f5f9;
        }
      `}</style>

      {/* GREEN BAR */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-green-500 px-2 py-2 text-white">
        <h2 className="flex items-center gap-2 text-xl font-black tracking-wide md:text-2xl">
          <CalendarDays size={26} />
          {SUB_DEPARTMENT_LABEL[subDepartment]} Training Program
        </h2>

        <div className="flex flex-1 flex-wrap items-center justify-evenly gap-x-5 gap-y-1 text-md font-bold">
          <span className="flex items-center gap-1.5">
            <Layers size={16} />
            BATCH: {batchLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={16} />
            JOINEE: {joineeNames}
          </span>
          <span className="flex items-center gap-1.5">
            <Users size={16} />
            TL: SJ
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={16} />
            Working Hours: 11 AM - 7:30 PM
          </span>
        </div>
      </div>

      {/* SCROLL BOX */}
      <div className="custom-scroll min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[1100px] border-separate border-spacing-0">
          <thead>
            <tr className="text-white">
              <th className={`${thClass} w-[260px] min-w-[260px] text-center`}>
                <span className="flex items-center justify-center gap-2">
                  <CalendarDays size={16} /> Day / Date
                </span>
              </th>
              <th className={thClass}>
                <span className="flex items-center justify-center gap-2">
                  <Clock size={16} /> 11:00 AM – 2:00 PM
                </span>
              </th>
              <th className={thClass}>
                <span className="flex items-center justify-center gap-2">
                  <Clock size={16} /> 2:30 PM – 5:00 PM
                </span>
              </th>
              <th className={thClass}>
                <span className="flex items-center justify-center gap-2">
                  <Clock size={16} /> 5:15 PM – 7:30 PM
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {/* ───────── DAY 1 ───────── */}
            <tr>
              {dayCell(1)}

              <Cell>
                <Pill tone="purple" className="flex-wrap justify-start gap-4">
                  <FileText size={30} className="shrink-0 text-purple-700" />
                  <div className="text-left">
                    <div className="text-lg font-extrabold text-purple-800">
                      JOINING FORMALITIES
                    </div>
                    <div className="text-xs font-semibold leading-5 text-slate-700">
                      On-Boarding • Equipments & Docs
                      <br />
                      Training Program Print
                    </div>
                  </div>
                </Pill>
              </Cell>

              {/* Classroom */}
              <Cell>
                <TrainerBadge name="VIDYA" />
                <Pill tone="purple" className="gap-3">
                  <PlayCircle size={28} className="text-purple-700" />
                  <span className="text-lg font-bold text-purple-800">
                    Company Introduction
                  </span>
                  {videoBtn("joining")}
                  {showAnswerBtn(1)}
                </Pill>
              </Cell>

              <Cell>
                <Pill tone="purple" className="gap-3">
                  <Building2 size={28} className="text-purple-700" />
                  <span className="text-left text-lg font-bold leading-6 text-purple-800">
                    Company Intro-
                    <br />
                    Revise
                  </span>
                </Pill>
              </Cell>
            </tr>

            {/* ───────── VEHICLE (Product) ───────── */}
            <SectionHeading title="VEHICLE" subtitle="(Product)" />
            <ModeHeader />

            {/* DAY 2 */}
            <tr>
              {dayCell(2)}
              <Cell>
                <Pill tone="blue" className="flex-wrap gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 1</span>
                  {videoBtn("veh1")}
                </Pill>
              </Cell>
              {/* Classroom */}
              <Cell>
                <TrainerBadge name="MAYANK" />
                <Pill tone="red" className="gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 1</span>
                  {showAnswerBtn(2)}
                </Pill>
              </Cell>

              {/* Practical (Day 2 + Day 3 merged): pills poore cell ko bharte hain */}
              <td
                rowSpan={2}
                className="relative border-b border-slate-200 align-middle"
              >
                {/* invisible copy: cell/rows ki minimum height content ke hisaab se banata hai (overlap nahi hoga) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none invisible flex flex-col gap-2 p-2.5"
                >
                  {vehicleStack()}
                </div>
                {/* asli visible pills: poore cell ko bharte hain */}
                <div className="absolute inset-2.5 flex flex-col gap-2">
                  {vehicleStack()}
                </div>
              </td>
            </tr>

            {/* DAY 3 */}
            <tr>
              {dayCell(3)}
              <Cell>
                <Pill tone="blue" className="flex-wrap gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 2</span>
                  {videoBtn("veh2")}
                </Pill>
              </Cell>
              {/* Classroom */}
              <Cell>
                <TrainerBadge name="MAYANK" />
                <Pill tone="red" className="gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 2</span>
                  {showAnswerBtn(3)}
                </Pill>
              </Cell>
            </tr>

            {/* DAY 4 */}
            <tr>
              {dayCell(4)}
              <Cell>
                <Pill tone="blue" className="flex-wrap gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 2</span>
                  {videoBtn("veh2")}
                </Pill>
              </Cell>
              {/* Classroom */}
              <Cell>
                <TrainerBadge name="MAYANK" />
                <Pill tone="red" className="gap-3">
                  <span className="text-xl font-extrabold">Vehicle - 2</span>
                  {showAnswerBtn(4)}
                </Pill>
              </Cell>
              {/* TEST - 1 */}
              <Cell>
                <TrainerBadge name="MAYANK" />
                <Pill tone="purple" className="gap-3">
                  <span className="text-xl font-black text-red-700">
                    TEST - 1
                  </span>
                  {testBtn("test_1")}
                </Pill>
              </Cell>
            </tr>

            {/* ───────── PRE-SALES LEARNING ───────── */}
            <SectionHeading title="PRE-SALES" subtitle="LEARNING" />
            <ModeHeader />

            {/* DAY 5 */}
            <tr>
              {dayCell(5)}
              <Cell>
                <TrainerBadge name="SJ" />

                <Pill tone="blue" className="flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xl font-extrabold">
                      PINAAK Overview
                    </span>
                    {videoBtn("ps_overview")}
                  </div>

                  <span className="text-xs font-bold">
                    ( View this video 2 times)
                  </span>
                </Pill>
              </Cell>
              {/* Classroom */}
              <Cell>
                <Pill tone="red" className="flex-col">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-extrabold">
                      PINAAK OverView
                    </span>
                    {showAnswerBtn(5)}
                  </div>
                </Pill>
              </Cell>

              {/* Practical (Day 5 + 6 + 7 merged): pills poore cell ko bharte hain */}
              <td
                rowSpan={3}
                className="relative border-b border-slate-200 align-middle"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none invisible flex flex-col gap-2 p-2.5"
                >
                  {learningStack()}
                </div>
                <div className="absolute inset-2.5 flex flex-col gap-2">
                  {learningStack()}
                </div>
              </td>
            </tr>

            {/* DAY 6 */}
            <tr>
              {dayCell(6)}
              <Cell>
                <Pill tone="blue" className="flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xl font-extrabold">
                      Lead Management System
                    </span>
                    {videoBtn("ps_leads")}
                  </div>

                  <span className="text-xs font-bold">
                    ( View this video 2 times)
                  </span>
                </Pill>
              </Cell>
              {/* Classroom */}
              <Cell>
                <TrainerBadge name="SRISTI" />
                <Pill tone="red" className="flex-col">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-extrabold">
                      Lead Management System
                    </span>
                    {showAnswerBtn(6)}
                  </div>
                </Pill>
              </Cell>
            </tr>

            {/* DAY 7 */}
            <tr>
              {dayCell(7)}
              <Cell>
                <Pill tone="blue" className="flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <Headphones size={24} className="text-blue-700" />
                    <span className="text-xl font-extrabold">
                      Recorded Calls
                    </span>
                    {videoBtn("ps_recorded_calls")}
                  </div>

                  <span className="text-xs font-bold">
                    (Listen to Recorded Conversations, Evaluate Key Details,
                    <br />
                    and Raise Relevant Questions.)
                  </span>
                </Pill>
              </Cell>

              {/* Classroom (Day 7 + Day 8 ka rowSpan cell) */}
              <td
                rowSpan={2}
                className="relative border-b border-r border-slate-200 align-middle"
              >
                <TrainerBadge name="MON" />
                <div className="absolute inset-2.5">
                  <Pill
                    tone="red"
                    className="h-full w-full flex-col text-center"
                  >
                    <div className="flex items-center justify-center gap-3 text-lg font-extrabold">
                      Pre-Sales Process
                      {showAnswerBtn(7)}
                    </div>
                    <div className="mt-1 text-lg font-extrabold">
                      OBSERVE + Reporting
                    </div>
                    <div className="mt-2 text-xs font-bold">
                      (Sit with Pre-Sales Team)
                    </div>
                  </Pill>
                </div>
              </td>
            </tr>

            {/* DAY 8 */}
            <tr>
              {dayCell(8)}
              <Cell>
                <Pill tone="blue" className="flex-col items-start gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <FileText size={24} className="text-blue-700" />

                    <span className="text-xl font-extrabold">
                      Script
                      <span className="ml-1 text-sm font-semibold"></span>
                    </span>

                    {videoBtn("ps_script")}

                    <a
                      href="YOUR_DOCS_LINK_HERE"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-yellow-600 px-3 py-1.5 text-sm font-bold text-white shadow hover:bg-blue-700 transition-colors"
                    >
                      <FileText size={16} />
                      Docs
                    </a>
                  </div>

                  <span className="text-xs font-bold text-slate-700">
                    (VIDEO - View this video 2 times)
                  </span>
                </Pill>
              </Cell>
              {/* TEST - 2 */}
              <Cell>
                <Pill tone="purple" className="gap-3">
                  <span className="text-xl font-black text-red-700">
                    TEST - 2
                  </span>
                  {testBtn("test_2")}
                </Pill>
              </Cell>
            </tr>

            {/* ───────── PRE-SALES START ───────── */}
            <SectionHeading title="PRE-SALES" subtitle="START" />

            {/* mode header: sirf Classroom + Practical */}
            <tr>
              <td className="border-b border-r border-slate-200" />
              <Cell>
                <Pill tone="red" className="gap-3">
                  <Users className="text-red-600" size={30} />
                  <div className="text-left">
                    <div className="text-xl font-black text-red-700">
                      CLASSROOM
                    </div>
                    <div className="text-sm font-semibold text-red-600">
                      (Senior Se Seekho)
                    </div>
                  </div>
                </Pill>
              </Cell>
              <td
                colSpan={2}
                className="border-b border-slate-200 px-2.5 py-2.5 align-middle"
              >
                <Pill tone="green" className="gap-3">
                  <div className="text-center">
                    <div className="text-xl font-black text-green-800">
                      PRACTICAL
                    </div>
                    <div className="text-sm font-semibold text-slate-600">
                      (Ab Khud Karo)
                    </div>
                  </div>
                </Pill>
              </td>
            </tr>

            {/* DAY 9 */}
            <tr>
              <PlainDayCell day={9} date={getDayDate(effectiveStartDate, 9)} />
              <Cell>
                <TrainerBadge name="RENU" />
                <Pill tone="red" className="flex-col">
                  <span className="text-lg font-extrabold">
                    Rules - Reports - Assign{" "}
                  </span>
                  <span className="text-xs font-bold">
                    Start with Small City
                  </span>
                </Pill>
              </Cell>

              {/* START PRE-SALES: Day 9, 15, 21 ka merged cell */}
              <td
                colSpan={2}
                rowSpan={3}
                className="relative border-b border-slate-200 align-middle"
              >
                <div className="absolute inset-2.5">
                  <Pill tone="purple" className="h-full w-full flex-col">
                    <span className="text-3xl font-black uppercase tracking-[0.3em] text-fuchsia-700">
                      Start Pre-Sales
                    </span>
                    <span className="mt-2 text-sm font-bold text-red-600">
                      (Independently)
                    </span>
                  </Pill>
                </div>
              </td>
            </tr>

            {/* DAY 15 */}
            <tr>
              <PlainDayCell
                day={15}
                date={getDayDate(effectiveStartDate, 15)}
              />
              <Cell>
                <Pill tone="red" className="flex-col">
                  <span className="text-lg font-extrabold">
                    Switch to Bigger City
                  </span>
                  <span className="text-xs font-bold">(MUM or DEL)</span>
                </Pill>
              </Cell>
            </tr>

            {/* DAY 21 */}
            <tr>
              <PlainDayCell
                day={21}
                date={getDayDate(effectiveStartDate, 21)}
              />
              <Cell>
                <Pill tone="red" className="flex-col">
                  <span className="text-lg font-extrabold">Success Tips</span>
                  <span className="text-xs font-bold">(By CEO)</span>
                </Pill>
              </Cell>
            </tr>
          </tbody>
        </table>
      </div>

      {/* DO'S & DONT'S */}
      <div className="shrink-0 grid grid-cols-2 border-t border-slate-200 text-sm">
        {/* DO'S - LEFT */}
        <div className="flex items-start gap-4 bg-green-50 px-2 py-1">
          <span className="shrink-0 rounded bg-green-200 px-3 py-1 text-base font-black text-green-800">
            DO&apos;S
          </span>

          <div className="space-y-2 font-semibold text-slate-800">
            <p>
              1- Take Training Very Seriously. Your success depends entirely on
              your Learning in this Training.
            </p>
            <p>2- Learn everything of this Training Module by heart.</p>
          </div>
        </div>

        {/* DONT'S - RIGHT */}
        <div className="flex items-start gap-4 border-l border-slate-200 bg-rose-50 px-5 py-4">
          <span className="shrink-0 rounded bg-pink-200 px-3 py-1 text-base font-black text-red-600">
            DONT&apos;s
          </span>

          <p className="font-semibold text-red-600">
            1- LEAVES NOT ALLOWED during Training period as it delays Training
            &amp; affect others.
          </p>
        </div>
      </div>

      {/* LEGEND */}
      {/* <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-700" />
            Self Learn
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-700" />
            Classroom
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-green-700" />
            Practical
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-purple-600" />
            Test
          </span>
        </div>
        <span className="text-xs font-bold text-slate-400">
          Urban Cruise | Training Manager
        </span>
      </div> */}

      {/* GOOGLE MAPS VIDEO MODAL (portal: overflow-hidden se clip nahi hoga) */}
      {videoOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
            onClick={() => setVideoOpen(false)}
          >
            <div
              className="relative w-full max-w-4xl overflow-hidden rounded-xl bg-black shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close video"
                onClick={() => setVideoOpen(false)}
                className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 hover:bg-white"
              >
                <X size={18} />
              </button>
              <div className="aspect-video w-full">
                <iframe
                  className="h-full w-full"
                  src={`${GOOGLE_MAP_VIDEO_URL}&autoplay=1&rel=0`}
                  title="Google Maps Training Video"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* TYPING TEST MODAL (Typing Info button ka popup) + score auto save */}
      <TypingTestModal
        open={typingInfoDay !== null}
        onClose={() => setTypingInfoDay(null)}
        day={typingInfoDay}
        onComplete={async (r) => {
          if (typingInfoDay === null) return;
          await dispatch(
            saveMyTypingResult({
              subDepartment,
              trainingDay: typingInfoDay,
              wpm: r.wpm,
              accuracy: r.accuracy,
              durationSeconds: r.durationSeconds,
            }),
          ).unwrap();
        }}
      />

      {/* QUERY MODAL: ek hi baar, root me */}
      <QueryModal
        open={queryDay !== null}
        onClose={() => setQueryDay(null)}
        department="sales"
        subDepartment={subDepartment}
        day={queryDay ?? 1}
        moduleName={queryDay ? DAY_MODULE_NAME[queryDay] : ""}
      />

      {/* ANSWERS MODAL: ek hi baar, root me */}
      <AnswersModal
        open={answerDay !== null}
        onClose={() => setAnswerDay(null)}
        subDepartment={subDepartment}
        day={answerDay}
      />

      {/* TYPING MODAL: ek hi baar, root me */}
      <TypingModal
        open={typingDay !== null}
        onClose={() => setTypingDay(null)}
        subDepartment={subDepartment}
        day={typingDay}
      />

      <GoogleMapQuestionsModal
        open={mapModule !== null}
        onClose={() => setMapModule(null)}
        department="sales"
        subDepartment={subDepartment}
        moduleKey={mapModule}
      />

      {/* TEST 1 / TEST 2 MODAL (timer + one-time submit) */}
      <TestModal
        open={testModule !== null}
        onClose={() => {
          if (testModule) {
            // close ke baad status refresh -> button par tick aa jaye
            dispatch(
              getTestStatus({
                department: "sales",
                subDepartment,
                moduleKey: testModule,
              }),
            );
          }
          setTestModule(null);
        }}
        department="sales"
        subDepartment={subDepartment}
        moduleKey={testModule}
        title={testModule === "test_2" ? "TEST - 2" : "TEST - 1"}
      />
    </div>
  );
}
