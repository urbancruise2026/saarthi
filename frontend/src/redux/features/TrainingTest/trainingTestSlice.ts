import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  fetchTestQuestionsAdminApi,
  saveTestQuestionsApi,
  fetchAllTestResultsApi,
  resetTestAttemptApi,
  fetchTestStatusApi,
  startTestApi,
  submitTestApi,
  type AdminQuestionsData,
  type StartTestData,
  type SubmitTestPayload,
  type TestAttemptResult,
  type TestParams,
  type TestStatusInfo,
} from "./trainingTestApi";

export type { TestModuleKey } from "./trainingTestApi";

/* ============================ State ============================ */
interface TrainingTestState {
  // key: `${subDepartment}:${moduleKey}`  (table ka button/tick isse chalta hai)
  statusByModule: Record<string, TestStatusInfo>;

  results: TestAttemptResult[];
  fetchingResults: boolean;
  resultsError: string | null;
}

const initialState: TrainingTestState = {
  statusByModule: {},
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

export const startTest = createAsyncThunk<StartTestData, TestParams, ThunkCfg>(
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
  { count: number },
  SubmitTestPayload,
  ThunkCfg
>("trainingTest/submit", async (payload, { rejectWithValue }) => {
  try {
    return await submitTestApi(payload);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Submit fail ho gaya."));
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
  { count: number; durationMinutes: number },
  TestParams & { questions: string[]; durationMinutes: number },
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
        const k = testStatusKey(subDepartment, moduleKey);
        state.statusByModule[k] = {
          ...(state.statusByModule[k] ?? {
            durationMinutes: 0,
            questionCount: 0,
          }),
          status: "in_progress",
          remainingSeconds: action.payload.remainingSeconds,
        } as TestStatusInfo;
      })
      .addCase(submitTest.fulfilled, (state, action) => {
        const { subDepartment, moduleKey } = action.meta.arg;
        const k = testStatusKey(subDepartment, moduleKey);
        state.statusByModule[k] = {
          ...(state.statusByModule[k] ?? {
            durationMinutes: 0,
            questionCount: 0,
          }),
          status: "submitted",
          remainingSeconds: null,
        } as TestStatusInfo;
      })

      .addCase(getAllTestResults.pending, (state) => {
        state.fetchingResults = true;
        state.resultsError = null;
      })
      .addCase(getAllTestResults.fulfilled, (state, action) => {
        state.fetchingResults = false;
        state.results = action.payload ?? [];
      })
      .addCase(getAllTestResults.rejected, (state, action) => {
        state.fetchingResults = false;
        state.resultsError = action.payload ?? "Something went wrong";
      });
  },
});

export const { clearTestResults } = trainingTestSlice.actions;
export default trainingTestSlice.reducer;
