import axiosInstance from "@/utils/axiosInstance";

// axiosInstance.baseURL = ".../api/v1" hona chahiye
const BASE_URL = "/training-test";

/* ============================ Types ============================ */
export type TestModuleKey = "test_1" | "test_2";

export interface TestParams {
  department: string;
  subDepartment: string;
  moduleKey: TestModuleKey;
}

export interface TestQuestion {
  id: number;
  text: string;
  options: string[];
  correct?: number; // sirf admin ko milta hai
}

export type McqInput = { text: string; options: string[]; correct: number };

export interface AdminQuestionsData {
  questions: TestQuestion[];
  durationMinutes: number;
}

export type TestStatus = "not_started" | "in_progress" | "submitted";

// Test khatam hone par employee ko dikhne wala score
export interface TestScore {
  correctCount: number;
  wrongCount: number;
  total: number;
}

export interface TestStatusInfo {
  status: TestStatus;
  durationMinutes: number;
  questionCount: number;
  remainingSeconds: number | null;
  result?: TestScore | null; // status "submitted" hone par
}

// Test chal raha hai: agla question
export interface TestRunning {
  done: false;
  question: TestQuestion;
  index: number;
  total: number;
  remainingSeconds: number;
}

// Test khatam: backend score bhi bhej sakta hai
export interface TestFinished extends Partial<TestScore> {
  done: true;
}

export type TestState = TestFinished | TestRunning;

// Type guard: strictNullChecks band ho tab bhi sahi narrowing deta hai
export const isRunning = (s: TestState | null | undefined): s is TestRunning =>
  !!s && s.done === false;

export interface SubmitTestPayload extends TestParams {
  questionId: number;
  selected: number | null;
}

export interface TestAttemptResult {
  attempt_id: number;
  employee_id: number;
  employee_name?: string;
  status: "in_progress" | "submitted" | "auto_submitted";
  started_at: string;
  submitted_at: string | null;
  score: number;
  answers: {
    question_id: number | null;
    question: string;
    answer: string;
    is_correct: number;
  }[];
}

export interface TestAnswerItem {
  question_id: number | null;
  question: string;
  answer: string;
  is_correct: number;
  correct_answer?: string | null;
}

export interface TestAttemptResult {
  attempt_id: number;
  employee_id: number;
  employee_name?: string;
  status: "in_progress" | "submitted" | "auto_submitted";
  started_at: string;
  submitted_at: string | null;
  score: number;
  total: number; // naya
  answers: TestAnswerItem[]; // purana inline type hata kar ye
}

const unwrap = <T>(res: any, fallback: string): T => {
  if (!res.data.success) throw new Error(res.data.message || fallback);
  return res.data.data as T;
};

/* ========================== ADMIN ========================== */
export const fetchTestQuestionsAdminApi = async (
  params: TestParams,
): Promise<AdminQuestionsData> =>
  unwrap(
    await axiosInstance.get(`${BASE_URL}/questions`, { params }),
    "Failed to fetch questions",
  );

export const saveTestQuestionsApi = async (
  payload: TestParams & { questions: McqInput[] },
): Promise<{ count: number }> =>
  unwrap(
    await axiosInstance.post(`${BASE_URL}/questions`, payload),
    "Failed to save questions",
  );

export const fetchAllTestResultsApi = async (
  params: TestParams,
): Promise<TestAttemptResult[]> =>
  unwrap(
    await axiosInstance.get(`${BASE_URL}/all`, { params }),
    "Failed to fetch results",
  );

export const resetTestAttemptApi = async (
  payload: TestParams & { employeeId: number },
): Promise<{ deleted: number }> =>
  unwrap(
    await axiosInstance.post(`${BASE_URL}/reset`, payload),
    "Failed to reset attempt",
  );

/* ========================= EMPLOYEE ========================= */
export const fetchTestStatusApi = async (
  params: TestParams,
): Promise<TestStatusInfo> =>
  unwrap(
    await axiosInstance.get(`${BASE_URL}/status`, { params }),
    "Failed to fetch test status",
  );

export const fetchMyTestAnswersApi = async (
  params: TestParams,
): Promise<TestAnswerItem[]> =>
  unwrap(
    await axiosInstance.get(`${BASE_URL}/my`, { params }),
    "Failed to fetch answers",
  );
export const startTestApi = async (params: TestParams): Promise<TestState> =>
  unwrap(
    await axiosInstance.post(`${BASE_URL}/start`, params),
    "Failed to start test",
  );

export const submitTestApi = async (
  payload: SubmitTestPayload,
): Promise<TestState> =>
  unwrap(
    await axiosInstance.post(`${BASE_URL}/submit`, payload),
    "Failed to submit test",
  );
