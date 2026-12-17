import axiosInstance from "@/utils/axiosInstance";

export interface TypingEntry {
  date: string;
  day: string;
  time: string;
  score: string | number;
}

export interface SavedTypingEntry {
  id: number;
  date: string;
  day: string;
  time: string;
  score: number;
  // naye columns (manual entries me null / 'manual' ho sakta hai)
  employee_id?: number | null;
  accuracy?: number | null;
  duration_seconds?: number | null;
  source?: "manual" | "auto";
  training_day?: number | null;
}

export interface FetchTypingParams {
  subDepartment: string;
  trainingDay: number;
  mine?: boolean; // true = sirf logged-in employee ke scores
}

// Employee ka typing test result (employee id backend token se leta hai)
export interface SaveMyTypingPayload {
  subDepartment: string;
  trainingDay: number;
  wpm: number;
  accuracy: number;
  durationSeconds: number;
}

export const addTypingScores = async (payload: {
  subDepartment: string;
  trainingDay: number;
  entries: TypingEntry[];
}): Promise<{ count: number }> => {
  const response = await axiosInstance.post("/typing", payload);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to save typing scores");
  }
  return response.data.data ?? { count: payload.entries.length };
};

// Typing test khatam hone par score automatic save
export const saveMyTypingScore = async (
  payload: SaveMyTypingPayload,
): Promise<{ score: number; accuracy: number }> => {
  const response = await axiosInstance.post("/typing/me", payload);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to save typing score");
  }
  return (
    response.data.data ?? { score: payload.wpm, accuracy: payload.accuracy }
  );
};

export const fetchTypingScores = async (
  params: FetchTypingParams,
): Promise<SavedTypingEntry[]> => {
  const response = await axiosInstance.get("/typing", { params });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch typing scores");
  }
  return response.data.data;
};

export const deleteTypingScore = async (id: number): Promise<number> => {
  const response = await axiosInstance.delete(`/typing/${id}`);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to delete score");
  }
  return id;
};

export const fetchTrackTypingScores = async (params: {
  subDepartment: string;
  employeeIds: (string | number)[];
}): Promise<SavedTypingEntry[]> => {
  const response = await axiosInstance.get("/typing/track", {
    params: {
      subDepartment: params.subDepartment,
      employeeIds: params.employeeIds.join(","),
    },
  });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch typing scores");
  }
  return response.data.data;
};
