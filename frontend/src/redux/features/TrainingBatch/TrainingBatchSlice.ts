import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  type Batch,
  type BatchStaff,
  type CreateBatchPayload,
  type MyBatch,
  getBatchStaff,
  getBatches,
  createBatchApi,
  getMyBatch,
  getEmployeesByBatch,
  updateBatchApi,
} from "./TrainingBatchApi";

interface BatchState {
  batches: Batch[];
  staffOptions: BatchStaff[];
  myBatch: MyBatch | null;
  loading: boolean;
  loadingStaff: boolean;
  loadingMyBatch: boolean;
  creating: boolean;
  error: string | null;
  batchEmployees: BatchStaff[];
  loadingBatchEmployees: boolean;
  updating: boolean; // <-- NEW
}

const initialState: BatchState = {
  batches: [],
  staffOptions: [],
  myBatch: null,
  loading: false,
  loadingStaff: false,
  loadingMyBatch: false,
  creating: false,
  error: null,
  batchEmployees: [],
  loadingBatchEmployees: false,
  updating: false, // <-- NEW
};

// Dropdown ke liye uc_staff_profile list
export const fetchBatchStaff = createAsyncThunk<
  BatchStaff[],
  void,
  { rejectValue: string }
>("batch/fetchBatchStaff", async (_, { rejectWithValue }) => {
  try {
    return await getBatchStaff();
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch staff",
    );
  }
});

// Saare batches (optional filter: department, subDepartment)
export const fetchBatches = createAsyncThunk<
  Batch[],
  { department?: string; subDepartment?: string } | undefined,
  { rejectValue: string }
>("batch/fetchBatches", async (params, { rejectWithValue }) => {
  try {
    return await getBatches(params);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch batches",
    );
  }
});

// Batch create
export const createBatch = createAsyncThunk<
  Batch,
  CreateBatchPayload,
  { rejectValue: string }
>("batch/createBatch", async (payload, { rejectWithValue }) => {
  try {
    return await createBatchApi(payload);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to create batch",
    );
  }
});

// Login user ka apna batch
export const fetchMyBatch = createAsyncThunk<
  MyBatch,
  { department?: string; subDepartment?: string } | undefined,
  { rejectValue: string }
>("batch/fetchMyBatch", async (params, { rejectWithValue }) => {
  try {
    return await getMyBatch(params);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch your batch",
    );
  }
});

export const fetchBatchEmployees = createAsyncThunk<
  BatchStaff[],
  number,
  { rejectValue: string }
>("batch/fetchBatchEmployees", async (batchPk, { rejectWithValue }) => {
  try {
    return await getEmployeesByBatch(batchPk);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to fetch batch employees",
    );
  }
});

export const updateBatch = createAsyncThunk<
  Batch,
  { id: number; payload: CreateBatchPayload },
  { rejectValue: string }
>("batch/updateBatch", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await updateBatchApi(id, payload);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message || "Failed to update batch",
    );
  }
});

const batchSlice = createSlice({
  name: "batch",
  initialState,
  reducers: {
    clearBatchError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // FETCH STAFF (dropdown)
      .addCase(fetchBatchStaff.pending, (state) => {
        state.loadingStaff = true;
        state.error = null;
      })
      .addCase(fetchBatchStaff.fulfilled, (state, action) => {
        state.loadingStaff = false;
        state.staffOptions = action.payload;
      })
      .addCase(fetchBatchStaff.rejected, (state, action) => {
        state.loadingStaff = false;
        state.staffOptions = [];
        state.error = action.payload || "Failed to fetch staff";
      })

      // FETCH BATCHES
      .addCase(fetchBatches.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBatches.fulfilled, (state, action) => {
        state.loading = false;
        state.batches = action.payload;
      })
      .addCase(fetchBatches.rejected, (state, action) => {
        state.loading = false;
        state.batches = [];
        state.error = action.payload || "Failed to fetch batches";
      })

      // CREATE
      .addCase(createBatch.pending, (state) => {
        state.creating = true;
        state.error = null;
      })
      .addCase(createBatch.fulfilled, (state, action) => {
        state.creating = false;
        state.batches.unshift(action.payload);
      })
      .addCase(createBatch.rejected, (state, action) => {
        state.creating = false;
        state.error = action.payload || "Failed to create batch";
      })

      // FETCH MY BATCH
      .addCase(fetchMyBatch.pending, (state) => {
        state.loadingMyBatch = true;
        state.myBatch = null;
        state.error = null;
      })
      .addCase(fetchMyBatch.fulfilled, (state, action) => {
        state.loadingMyBatch = false;
        state.myBatch = action.payload;
      })
      .addCase(fetchMyBatch.rejected, (state, action) => {
        state.loadingMyBatch = false;
        state.myBatch = null;
        state.error = action.payload || "Failed to fetch your batch";
      })
      // FETCH BATCH EMPLOYEES
      .addCase(fetchBatchEmployees.pending, (state) => {
        state.loadingBatchEmployees = true;
        state.batchEmployees = [];
      })
      .addCase(fetchBatchEmployees.fulfilled, (state, action) => {
        state.loadingBatchEmployees = false;
        state.batchEmployees = action.payload;
      })
      .addCase(fetchBatchEmployees.rejected, (state, action) => {
        state.loadingBatchEmployees = false;
        state.batchEmployees = [];
        state.error = action.payload || "Failed to fetch batch employees";
      })
      // UPDATE
      .addCase(updateBatch.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(updateBatch.fulfilled, (state, action) => {
        state.updating = false;
        state.batches = state.batches.map((b) =>
          b.id === action.payload.id ? action.payload : b,
        );
      })
      .addCase(updateBatch.rejected, (state, action) => {
        state.updating = false;
        state.error = action.payload || "Failed to update batch";
      });
  },
});

export const { clearBatchError } = batchSlice.actions;
export default batchSlice.reducer;
