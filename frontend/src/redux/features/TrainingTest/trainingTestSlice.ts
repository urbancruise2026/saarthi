import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  fetchTestQuestionsAdminApi,
  saveTestQuestionsApi,
  fetchAllTestResultsApi,
  resetTestAttemptApi,
  fetchTestStatusApi,
  startTestApi,
  submitTestApi,
  fetchMyTestAnswersApi,
  type AdminQuestionsData,
  type McqInput,
  type SubmitTestPayload,
  type TestAttemptResult,
  type TestParams,
  type TestState,
  type TestStatusInfo,
  type TestAnswerItem,
} from "./trainingTestApi";

export type { TestModuleKey } from "./trainingTestApi";

/* ============================ State ============================ */
interface TrainingTestState {
  // key: `${subDepartment}:${moduleKey}`  (table ka button/tick isse chalta hai)
  statusByModule: Record<string, TestStatusInfo>;

  // employee ke apne answers (sahi/galat ke saath), same key se
  myAnswersByModule: Record<string, TestAnswerItem[]>;

  // admin/HR ke liye: module-wise saare employees ke results, same key se
  allResultsByModule: Record<string, TestAttemptResult[]>;

  results: TestAttemptResult[];
  fetchingResults: boolean;
  resultsError: string | null;
}

const initialState: TrainingTestState = {
  statusByModule: {},
  myAnswersByModule: {},
  allResultsByModule: {},
  results: [],
  fetchingResults: false,
  resultsError: null,
};

export const testStatusKey = (subDepartment: string, moduleKey: string) =>
  `${subDepartment}:${moduleKey}`;

const getErrorMessage = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.message || fallback;

type ThunkCfg = { rejectValue: string };

/* ============================ Thunks ============================ */
export const getTestStatus = createAsyncThunk<
  TestStatusInfo,
  TestParams,
  ThunkCfg
>("trainingTest/status", async (params, { rejectWithValue }) => {
  try {
    return await fetchTestStatusApi(params);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Failed to fetch test status"));
  }
});

export const startTest = createAsyncThunk<TestState, TestParams, ThunkCfg>(
  "trainingTest/start",
  async (params, { rejectWithValue }) => {
    try {
      return await startTestApi(params);
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Test start nahi ho paya."));
    }
  },
);

export const submitTest = createAsyncThunk<
  TestState,
  SubmitTestPayload,
  ThunkCfg
>("trainingTest/submit", async (payload, { rejectWithValue }) => {
  try {
    return await submitTestApi(payload);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Submit fail ho gaya."));
  }
});

export const getMyTestAnswers = createAsyncThunk<
  TestAnswerItem[],
  TestParams,
  ThunkCfg
>("trainingTest/myAnswers", async (params, { rejectWithValue }) => {
  try {
    return await fetchMyTestAnswersApi(params);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Failed to fetch answers"));
  }
});

export const getTestQuestionsAdmin = createAsyncThunk<
  AdminQuestionsData,
  TestParams,
  ThunkCfg
>("trainingTest/adminQuestions", async (params, { rejectWithValue }) => {
  try {
    return await fetchTestQuestionsAdminApi(params);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Failed to fetch questions"));
  }
});

export const saveTestQuestions = createAsyncThunk<
  { count: number },
  TestParams & { questions: McqInput[] },
  ThunkCfg
>("trainingTest/saveQuestions", async (payload, { rejectWithValue }) => {
  try {
    return await saveTestQuestionsApi(payload);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Failed to save questions"));
  }
});

export const getAllTestResults = createAsyncThunk<
  TestAttemptResult[],
  TestParams,
  ThunkCfg
>("trainingTest/allResults", async (params, { rejectWithValue }) => {
  try {
    return await fetchAllTestResultsApi(params);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Failed to fetch results"));
  }
});

export const resetTestAttempt = createAsyncThunk<
  { deleted: number },
  TestParams & { employeeId: number },
  ThunkCfg
>("trainingTest/reset", async (payload, { rejectWithValue }) => {
  try {
    return await resetTestAttemptApi(payload);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Reset fail ho gaya."));
  }
});

/* ============================== Slice ============================== */
const trainingTestSlice = createSlice({
  name: "trainingTest",
  initialState,
  reducers: {
    clearTestResults: (state) => {
      state.results = [];
      state.resultsError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getTestStatus.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        state.statusByModule[testStatusKey(subDepartment, moduleKey)] =
          action.payload;
      })
      .addCase(startTest.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        const key = testStatusKey(subDepartment, moduleKey);
        const s = state.statusByModule[key];
        const status = action.payload.done ? "submitted" : "in_progress";
        if (s) s.status = status;
        else
          state.statusByModule[key] = {
            status,
            durationMinutes: 0,
            questionCount: 0,
            remainingSeconds: null,
          };
      })
      .addCase(submitTest.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        const s = state.statusByModule[testStatusKey(subDepartment, moduleKey)];
        if (s && action.payload.done) {
          s.status = "submitted";
          // test abhi khatam hua: score bhi status me daal do
          const { correctCount, wrongCount, total } = action.payload;
          if (
            correctCount !== undefined &&
            wrongCount !== undefined &&
            total !== undefined
          ) {
            s.result = { correctCount, wrongCount, total };
          }
        }
      })

      .addCase(getMyTestAnswers.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        state.myAnswersByModule[testStatusKey(subDepartment, moduleKey)] =
          action.payload ?? [];
      })

      .addCase(getAllTestResults.pending, (state) => {
        state.fetchingResults = true;
        state.resultsError = null;
      })
      .addCase(getAllTestResults.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        state.fetchingResults = false;
        state.results = action.payload ?? [];
        state.allResultsByModule[testStatusKey(subDepartment, moduleKey)] =
          action.payload ?? [];
      })
      .addCase(getAllTestResults.rejected, (state, action) => {
        state.fetchingResults = false;
        state.resultsError = action.payload ?? "Something went wrong";
      });
  },
});

export const { clearTestResults } = trainingTestSlice.actions;
export default trainingTestSlice.reducer;
