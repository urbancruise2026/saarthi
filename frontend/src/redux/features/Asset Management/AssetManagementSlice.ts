import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  updateAssetStatus,
  assignAsset,
  returnAsset,
  getAssignmentHistory,
  getErrorMessage,
} from "./AssetManagementApi";
import type {
  Asset,
  AssetAssignment,
  AssetFilters,
  AssetFormData,
  AssetListResponse,
  AssetState,
  AssignAssetPayload,
  ReturnAssetPayload,
  UpdateAssetPayload,
  UpdateAssetStatusPayload,
} from "@/components/Asset Management/types";

const initialState: AssetState = {
  list: [],
  summary: null,
  pagination: null,
  selected: null,
  history: [],
  loading: false,
  historyLoading: false,
  saving: false,
  error: null,
};

// =======================
// Fetch Assets
// =======================

export const fetchAssets = createAsyncThunk<
  AssetListResponse,
  AssetFilters,
  { rejectValue: string }
>("asset/fetchAssets", async (payload = {}, { rejectWithValue }) => {
  try {
    return await getAssets(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Fetch Single Asset
// =======================

export const fetchAssetById = createAsyncThunk<
  Asset,
  string,
  { rejectValue: string }
>("asset/fetchAssetById", async (payload, { rejectWithValue }) => {
  try {
    return await getAssetById(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Create Asset
// =======================

export const addAsset = createAsyncThunk<
  Awaited<ReturnType<typeof createAsset>>,
  AssetFormData,
  { rejectValue: string }
>("asset/addAsset", async (payload, { rejectWithValue }) => {
  try {
    return await createAsset(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Update Asset
// =======================

export const editAsset = createAsyncThunk<
  Awaited<ReturnType<typeof updateAsset>>,
  UpdateAssetPayload,
  { rejectValue: string }
>("asset/editAsset", async (payload, { rejectWithValue }) => {
  try {
    return await updateAsset(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Delete Asset
// =======================

export const removeAsset = createAsyncThunk<
  Awaited<ReturnType<typeof deleteAsset>>,
  string,
  { rejectValue: string }
>("asset/removeAsset", async (payload, { rejectWithValue }) => {
  try {
    return await deleteAsset(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Change Status
// =======================

export const changeAssetStatus = createAsyncThunk<
  Awaited<ReturnType<typeof updateAssetStatus>>,
  UpdateAssetStatusPayload,
  { rejectValue: string }
>("asset/changeAssetStatus", async (payload, { rejectWithValue }) => {
  try {
    return await updateAssetStatus(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Assign Asset
// =======================

export const assignAssetToEmployee = createAsyncThunk<
  Awaited<ReturnType<typeof assignAsset>>,
  AssignAssetPayload,
  { rejectValue: string }
>("asset/assignAssetToEmployee", async (payload, { rejectWithValue }) => {
  try {
    return await assignAsset(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Return Asset
// =======================

export const returnAssetFromEmployee = createAsyncThunk<
  Awaited<ReturnType<typeof returnAsset>>,
  ReturnAssetPayload,
  { rejectValue: string }
>("asset/returnAssetFromEmployee", async (payload, { rejectWithValue }) => {
  try {
    return await returnAsset(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

// =======================
// Assignment History
// =======================

export const fetchAssignmentHistory = createAsyncThunk<
  AssetAssignment[],
  Parameters<typeof getAssignmentHistory>[0],
  { rejectValue: string }
>("asset/fetchAssignmentHistory", async (payload = {}, { rejectWithValue }) => {
  try {
    return await getAssignmentHistory(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const assetSlice = createSlice({
  name: "asset",
  initialState,

  reducers: {
    clearAssetError(state) {
      state.error = null;
    },

    clearSelectedAsset(state) {
      state.selected = null;
      state.history = [];
    },
  },

  extraReducers: (builder) => {
    builder
      // ---- fetchAssets ----
      .addCase(fetchAssets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchAssets.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload?.data ?? [];
        state.summary = action.payload?.summary ?? null;
        state.pagination = action.payload?.pagination ?? null;
      })

      .addCase(fetchAssets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? null;
      })

      // ---- fetchAssetById ----
      .addCase(fetchAssetById.pending, (state) => {
        state.selected = null; // purana asset na dikhe
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchAssetById.fulfilled, (state, action) => {
        state.loading = false;
        state.selected = action.payload;
      })

      .addCase(fetchAssetById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? null;
      })

      // ---- addAsset ----
      .addCase(addAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(addAsset.fulfilled, (state, action) => {
        state.saving = false;
        state.error = action.payload.warning;
      })

      .addCase(addAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- editAsset ----
      .addCase(editAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(editAsset.fulfilled, (state) => {
        state.saving = false;
      })

      .addCase(editAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- removeAsset ----
      .addCase(removeAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(removeAsset.fulfilled, (state, action) => {
        state.saving = false;
        state.list = state.list.filter((a) => a.id !== action.payload.id);
      })

      .addCase(removeAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- changeAssetStatus ----
      .addCase(changeAssetStatus.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(changeAssetStatus.fulfilled, (state) => {
        state.saving = false;
      })

      .addCase(changeAssetStatus.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- assignAssetToEmployee ----
      .addCase(assignAssetToEmployee.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(assignAssetToEmployee.fulfilled, (state) => {
        state.saving = false;
      })

      .addCase(assignAssetToEmployee.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- returnAssetFromEmployee ----
      .addCase(returnAssetFromEmployee.pending, (state) => {
        state.saving = true;
        state.error = null;
      })

      .addCase(returnAssetFromEmployee.fulfilled, (state) => {
        state.saving = false;
      })

      .addCase(returnAssetFromEmployee.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? null;
      })

      // ---- fetchAssignmentHistory ----
      .addCase(fetchAssignmentHistory.pending, (state) => {
        state.history = []; // purani history na dikhe
        state.historyLoading = true;
        state.error = null;
      })

      .addCase(fetchAssignmentHistory.fulfilled, (state, action) => {
        state.historyLoading = false;
        state.history = action.payload;
      })

      .addCase(fetchAssignmentHistory.rejected, (state, action) => {
        state.historyLoading = false;
        state.error = action.payload ?? null;
      });
  },
});

export const { clearAssetError, clearSelectedAsset } = assetSlice.actions;

export default assetSlice.reducer;
