import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getMyProgressSummary,
  getProgressReport,
  type ProgressReportRow,
  type ProgressSummaryItem,
  type ReportFilters,
} from "./trainingVideoProgressApi";

interface State {
  requiredPasses: number;
  byModuleId: Record<number, ProgressSummaryItem>;
  report: ProgressReportRow[];
  loadingSummary: boolean;
  loadingReport: boolean;
  error: string | null;
}

const initialState: State = {
  requiredPasses: 2,
  byModuleId: {},
  report: [],
  loadingSummary: false,
  loadingReport: false,
  error: null,
};

export const fetchMyProgressSummary = createAsyncThunk<
  { requiredPasses: number; items: ProgressSummaryItem[] },
  { department: string; subDepartment: string },
  { rejectValue: string }
>("trainingVideoProgress/fetchSummary", async (params, { rejectWithValue }) => {
  try {
    return await getMyProgressSummary(params);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch progress",
    );
  }
});

export const fetchProgressReport = createAsyncThunk<
  ProgressReportRow[],
  ReportFilters | undefined,
  { rejectValue: string }
>("trainingVideoProgress/fetchReport", async (filters, { rejectWithValue }) => {
  try {
    return await getProgressReport(filters ?? {});
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch report",
    );
  }
});

const slice = createSlice({
  name: "trainingVideoProgress",
  initialState,
  reducers: {
    clearProgressError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyProgressSummary.pending, (state) => {
        state.loadingSummary = true;
        state.error = null;
      })
      .addCase(fetchMyProgressSummary.fulfilled, (state, action) => {
        state.loadingSummary = false;
        state.requiredPasses = action.payload.requiredPasses;
        state.byModuleId = {};
        action.payload.items.forEach((i) => {
          state.byModuleId[i.moduleId] = i;
        });
      })
      .addCase(fetchMyProgressSummary.rejected, (state, action) => {
        state.loadingSummary = false;
        state.error = action.payload || "Failed to fetch progress";
      })

      .addCase(fetchProgressReport.pending, (state) => {
        state.loadingReport = true;
        state.error = null;
      })
      .addCase(fetchProgressReport.fulfilled, (state, action) => {
        state.loadingReport = false;
        state.report = action.payload;
      })
      .addCase(fetchProgressReport.rejected, (state, action) => {
        state.loadingReport = false;
        state.report = [];
        state.error = action.payload || "Failed to fetch report";
      });
  },
});

export const { clearProgressError } = slice.actions;
export default slice.reducer;
