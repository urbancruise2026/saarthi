import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  createAccessControl,
  deleteAccessControl,
  getAllAccessControls,
  getAccessControlByEmployeeId,
  IAccessControl,
  updateAccessControl,
  getHierarchy,
} from "./accesscontrolApi";

import type {
  AccessControlListParams,
  EmployeeAssignmentForm,
  IHierarchyCountry,
  IPagination,
} from "./accesscontrolApi";

interface AccessControlState {
  accessControlList: IAccessControl[];
  selectedEmployeeAccess: IAccessControl | null;
  loading: boolean;
  createLoading: boolean;
  updateLoading: boolean;
  deleteLoading: boolean;
  error: string | null;
  successMessage: string | null;
  hierarchy: IHierarchyCountry[];
  hierarchyLoading: boolean;
  pagination: IPagination | null;
  listRequestId: string | null;
}

const initialState: AccessControlState = {
  accessControlList: [],
  selectedEmployeeAccess: null,
  loading: false,
  createLoading: false,
  updateLoading: false,
  deleteLoading: false,
  error: null,
  successMessage: null,
  hierarchy: [],
  hierarchyLoading: false,
  pagination: null,
  listRequestId: null,
};

// ==============================
// CREATE
// ==============================
export const createAccessControlThunk = createAsyncThunk<
  IAccessControl,
  EmployeeAssignmentForm,
  { rejectValue: string }
>("accessControl/create", async (payload, { rejectWithValue }) => {
  try {
    return await createAccessControl(payload);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to create access control",
    );
  }
});

// ==============================
// GET ALL
// ==============================
export const fetchAccessControlListThunk = createAsyncThunk<
  { data: IAccessControl[]; pagination: IPagination | null },
  AccessControlListParams,
  { rejectValue: string }
>("accessControl/fetchList", async (params, { rejectWithValue }) => {
  try {
    return await getAllAccessControls(params);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to fetch access control list",
    );
  }
});

// ==============================
// GET BY EMPLOYEE ID
// ==============================
export const fetchAccessControlByEmployeeThunk = createAsyncThunk<
  IAccessControl | null,
  number,
  { rejectValue: string }
>("accessControl/fetchByEmployee", async (employeeId, { rejectWithValue }) => {
  try {
    return await getAccessControlByEmployeeId(employeeId);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to fetch employee access control",
    );
  }
});

// ==============================
// UPDATE
// ==============================
interface UpdatePayload {
  id: number;
  payload: EmployeeAssignmentForm;
}

export const updateAccessControlThunk = createAsyncThunk<
  IAccessControl, // API should return updated object
  UpdatePayload,
  { rejectValue: string }
>("accessControl/update", async ({ id, payload }, { rejectWithValue }) => {
  try {
    const updated = await updateAccessControl(id, payload);
    return updated;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to update access control",
    );
  }
});

// ==============================
// DELETE
// ==============================
export const deleteAccessControlThunk = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>("accessControl/delete", async (id, { rejectWithValue }) => {
  try {
    await deleteAccessControl(id);
    return id;
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to delete access control",
    );
  }
});

export const fetchHierarchyThunk = createAsyncThunk<
  IHierarchyCountry[],
  number | undefined,
  { rejectValue: string }
>("accessControl/fetchHierarchy", async (countryId, { rejectWithValue }) => {
  try {
    return await getHierarchy(countryId);
  } catch (error: any) {
    return rejectWithValue(
      error?.response?.data?.message ||
        error?.message ||
        "Failed to fetch hierarchy",
    );
  }
});

// ==============================
// SLICE
// ==============================
const accessControlSlice = createSlice({
  name: "accessControl",
  initialState,
  reducers: {
    clearAccessControlError: (state) => {
      state.error = null;
    },
    clearAccessControlSuccessMessage: (state) => {
      state.successMessage = null;
    },
    clearSelectedEmployeeAccess: (state) => {
      state.selectedEmployeeAccess = null;
    },
    resetAccessControlState: (state) => {
      state.loading = false;
      state.createLoading = false;
      state.updateLoading = false;
      state.deleteLoading = false;
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // ── CREATE ─────────────────────────────────────
      .addCase(createAccessControlThunk.pending, (state) => {
        state.createLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(
        createAccessControlThunk.fulfilled,
        (state, action: PayloadAction<IAccessControl>) => {
          state.createLoading = false;
          state.accessControlList.unshift(action.payload);
          state.successMessage = "Access control created successfully";
        },
      )
      .addCase(createAccessControlThunk.rejected, (state, action) => {
        state.createLoading = false;
        state.error = action.payload || "Failed to create access control";
      })

      // ── GET ALL ────────────────────────────────────
      .addCase(fetchAccessControlListThunk.pending, (state, action) => {
        state.listRequestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccessControlListThunk.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return; // purana response ignore
        state.loading = false;
        state.accessControlList = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchAccessControlListThunk.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload || "Failed to fetch list";
        state.accessControlList = []; // purana data mat dikhao
        state.pagination = null;
      })

      // ── GET BY EMPLOYEE ────────────────────────────
      .addCase(fetchAccessControlByEmployeeThunk.pending, (state) => {
        state.selectedEmployeeAccess = null;
      })
      .addCase(
        fetchAccessControlByEmployeeThunk.fulfilled,
        (state, action: PayloadAction<IAccessControl | null>) => {
          state.selectedEmployeeAccess = action.payload;
        },
      )
      .addCase(fetchAccessControlByEmployeeThunk.rejected, (state) => {
        state.selectedEmployeeAccess = null;
      })

      // ── UPDATE ─────────────────────────────────────
      .addCase(updateAccessControlThunk.pending, (state) => {
        state.updateLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(
        updateAccessControlThunk.fulfilled,
        (state, action: PayloadAction<IAccessControl>) => {
          state.updateLoading = false;
          state.successMessage = "Access control updated successfully";

          const idx = state.accessControlList.findIndex(
            (x) => x.id === action.payload.id,
          );

          if (idx !== -1) {
            state.accessControlList[idx] = action.payload;
          }

          if (
            state.selectedEmployeeAccess &&
            state.selectedEmployeeAccess.id === action.payload.id
          ) {
            state.selectedEmployeeAccess = action.payload;
          }
        },
      )
      .addCase(updateAccessControlThunk.rejected, (state, action) => {
        state.updateLoading = false;
        state.error = action.payload || "Failed to update access control";
      })

      // ── DELETE ─────────────────────────────────────
      .addCase(deleteAccessControlThunk.pending, (state) => {
        state.deleteLoading = true;
        state.error = null;
      })
      .addCase(
        deleteAccessControlThunk.fulfilled,
        (state, action: PayloadAction<number>) => {
          state.deleteLoading = false;
          state.accessControlList = state.accessControlList.filter(
            (item) => item.id !== action.payload,
          );

          if (state.selectedEmployeeAccess?.id === action.payload) {
            state.selectedEmployeeAccess = null;
          }

          state.successMessage = "Access control deleted successfully";
        },
      )
      .addCase(deleteAccessControlThunk.rejected, (state, action) => {
        state.deleteLoading = false;
        state.error = action.payload || "Failed to delete access control";
      })
      // ── GET HIERARCHY ──────────────────────────────
      .addCase(fetchHierarchyThunk.pending, (state) => {
        state.hierarchyLoading = true;
        state.error = null;
      })
      .addCase(
        fetchHierarchyThunk.fulfilled,
        (state, action: PayloadAction<IHierarchyCountry[]>) => {
          state.hierarchyLoading = false;
          state.hierarchy = action.payload;
        },
      )
      .addCase(fetchHierarchyThunk.rejected, (state, action) => {
        state.hierarchyLoading = false;
        state.error = action.payload || "Failed to fetch hierarchy";
      });
  },
});

export const {
  clearAccessControlError,
  clearAccessControlSuccessMessage,
  clearSelectedEmployeeAccess,
  resetAccessControlState,
} = accessControlSlice.actions;

export default accessControlSlice.reducer;
