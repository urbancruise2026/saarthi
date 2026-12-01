import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  getActiveEmployeeCountByOffice,
  getActiveEmployeesGrouped,
  IActiveDepartment,
  IOfficeCountSummary,
} from "./activeEmployeesApi";

interface ActiveEmployeesState {
  departments: IActiveDepartment[];
  loading: boolean;
  error: string | null;
  officeCounts: IOfficeCountSummary;
}

const initialState: ActiveEmployeesState = {
  officeCounts: { total: 0, offices: [] },

  departments: [],
  loading: false,
  error: null,
};

// ==============================
// FETCH ACTIVE EMPLOYEES GROUPED
// ==============================
export const fetchActiveEmployeesThunk = createAsyncThunk<
  IActiveDepartment[],
  number | undefined,
  { rejectValue: string }
>("activeEmployees/fetch", async (branchId, { rejectWithValue }) => {
  try {
    return await getActiveEmployeesGrouped(branchId);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to fetch active employees",
    );
  }
});

export const fetchOfficeCountsThunk = createAsyncThunk<
  IOfficeCountSummary,
  void,
  { rejectValue: string }
>("activeEmployees/fetchOfficeCounts", async (_, { rejectWithValue }) => {
  try {
    return await getActiveEmployeeCountByOffice();
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to fetch office counts",
    );
  }
});

// ==============================
// SLICE
// ==============================
const activeEmployeesSlice = createSlice({
  name: "activeEmployees",
  initialState,
  reducers: {
    clearActiveEmployeesError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchActiveEmployeesThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchActiveEmployeesThunk.fulfilled,
        (state, action: PayloadAction<IActiveDepartment[]>) => {
          state.loading = false;
          state.departments = action.payload;
        },
      )
      .addCase(fetchActiveEmployeesThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch active employees";
      })
      .addCase(
        fetchOfficeCountsThunk.fulfilled,
        (state, action: PayloadAction<IOfficeCountSummary>) => {
          state.officeCounts = action.payload;
        },
      );
  },
});

export const { clearActiveEmployeesError } = activeEmployeesSlice.actions;

export default activeEmployeesSlice.reducer;
