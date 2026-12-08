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
}

export interface AdminQuestionsData {
  questions: TestQuestion[];
  durationMinutes: number;
}

export type TestStatus = "not_started" | "in_progress" | "submitted";

export interface TestStatusInfo {
  status: TestStatus;
  durationMinutes: number;
  questionCount: number;
  remainingSeconds: number | null;
}

export interface StartTestData {
  questions: TestQuestion[];
  durationSeconds: number;
  remainingSeconds: number;
}

export interface TestAnswerItem {
  questionId: number | string | null;
  question: string;
  answer: string;
}

export interface SubmitTestPayload extends TestParams {
  answers: TestAnswerItem[];
  auto?: boolean;
}

export interface TestAttemptResult {
  attempt_id: number;
  employee_id: number;
  employee_name?: string;
  status: "in_progress" | "submitted" | "auto_submitted";
  started_at: string;
  submitted_at: string | null;
  answers: {
    question_id: number | null;
    question: string;
    answer: string;
  }[];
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
  payload: TestParams & { questions: string[]; durationMinutes: number },
): Promise<{ count: number; durationMinutes: number }> =>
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

export const startTestApi = async (
  params: TestParams,
): Promise<StartTestData> =>
  unwrap(
    await axiosInstance.post(`${BASE_URL}/start`, params),
    "Failed to start test",
  );

export const submitTestApi = async (
  payload: SubmitTestPayload,
): Promise<{ count: number }> => {
  const res = await axiosInstance.post(`${BASE_URL}/submit`, payload);
  if (!res.data.success)
    throw new Error(res.data.message || "Failed to submit test");
  return { count: res.data.count ?? payload.answers.length };
};
