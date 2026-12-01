import axiosInstance from "@/utils/axiosInstance";

// axiosInstance.baseURL = ".../api/v1" hona chahiye
const BASE_URL = "/training-map-query";
const QUESTIONS_URL = `${BASE_URL}/questions`;

/* ============================ Types ============================ */
export interface ModuleQuestionParams {
  department: string;
  subDepartment: string;
  moduleKey: string;
}

export interface ModuleQuestion {
  id: number;
  text: string;
}

export interface MapAnswerPayloadItem {
  questionId: number | string | null;
  question: string;
  answer: string;
}

export interface SubmitMapAnswersPayload {
  department: string;
  subDepartment: string;
  moduleKey: string;
  answers: MapAnswerPayloadItem[];
}

export interface SavedMapAnswer {
  id: number;
  batch_id: string;
  employee_id?: number;
  module_key?: string;
  question_id: number | null;
  question: string;
  answer: string;
  created_at: string;
}

/* ========================== QUESTIONS ========================== */

// Module ke saved questions
export const fetchModuleQuestions = async (
  params: ModuleQuestionParams,
): Promise<ModuleQuestion[]> => {
  const response = await axiosInstance.get(QUESTIONS_URL, { params });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch questions");
  }
  return response.data.data ?? [];
};

// Questions save (us module ke purane questions replace)
export const addModuleQuestions = async (
  payload: ModuleQuestionParams & { questions: string[] },
): Promise<{ count: number }> => {
  const response = await axiosInstance.post(QUESTIONS_URL, payload);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to save questions");
  }
  return response.data.data ?? { count: payload.questions.length };
};

/* =========================== ANSWERS =========================== */

// Employee ke answers submit
export const submitMapAnswersApi = async (
  payload: SubmitMapAnswersPayload,
): Promise<{ success: boolean; count: number; batchId?: string }> => {
  const response = await axiosInstance.post(`${BASE_URL}/submit`, payload);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to save answers");
  }
  return response.data;
};

// Logged-in employee ke latest answers
export const fetchMyMapAnswersApi = async (
  params: ModuleQuestionParams,
): Promise<SavedMapAnswer[]> => {
  const response = await axiosInstance.get(`${BASE_URL}/my`, { params });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch answers");
  }
  return response.data.data ?? [];
};

// Saare employees ke latest answers
export const fetchAllMapAnswersApi = async (
  params: ModuleQuestionParams,
): Promise<SavedMapAnswer[]> => {
  const response = await axiosInstance.get(`${BASE_URL}/all`, { params });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch answers");
  }
  return response.data.data ?? [];
};
