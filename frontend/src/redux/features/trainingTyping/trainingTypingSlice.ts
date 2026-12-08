import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  addTypingScores,
  fetchTypingScores,
  deleteTypingScore,
  saveMyTypingScore,
  type SavedTypingEntry,
  type FetchTypingParams,
  type SaveMyTypingPayload,
  fetchTrackTypingScores,
} from "./trainingTypingApi";

type SubmitPayload = Parameters<typeof addTypingScores>[0];

interface TypingState {
  // submit (HR manual entry)
  saving: boolean;
  saveError: string | null;
  savedCount: number;

  // auto save (employee ka typing test result)
  autoSaving: boolean;
  autoSaveError: string | null;
  lastAutoSaved: { score: number; accuracy: number } | null;
  // track table (HR)
  trackScores: SavedTypingEntry[];
  trackFetching: boolean;
  // fetch
  scores: SavedTypingEntry[];
  fetching: boolean;
  fetchError: string | null;
  training_day?: number;
  // delete
  deleting: boolean;
  deleteError: string | null;
}

const initialState: TypingState = {
  saving: false,
  saveError: null,
  savedCount: 0,

  autoSaving: false,
  autoSaveError: null,
  lastAutoSaved: null,
  trackScores: [],
  trackFetching: false,
  scores: [],
  fetching: false,
  fetchError: null,

  deleting: false,
  deleteError: null,
};

const getErrorMessage = (err: any, fallback: string) =>
  err?.response?.data?.message || err?.message || fallback;

// Scores submit (manual)
export const submitTypingScores = createAsyncThunk<
  { count: number },
  SubmitPayload,
  { rejectValue: string }
>("typing/submit", async (payload, { rejectWithValue }) => {
  try {
    const res = await addTypingScores(payload);
    // backend data na bheje to bhi count mil jaye
    return res ?? { count: payload.entries.length };
  } catch (err: any) {
    return rejectWithValue(
      getErrorMessage(err, "Failed to save typing scores"),
    );
  }
});

// Employee ka typing test score automatic save
export const saveMyTypingResult = createAsyncThunk<
  { score: number; accuracy: number },
  SaveMyTypingPayload,
  { rejectValue: string }
>("typing/saveMine", async (payload, { rejectWithValue }) => {
  try {
    return await saveMyTypingScore(payload);
  } catch (err: any) {
    return rejectWithValue(getErrorMessage(err, "Failed to save typing score"));
  }
});

// Scores fetch
export const getTypingScores = createAsyncThunk<
  SavedTypingEntry[],
  FetchTypingParams,
  { rejectValue: string }
>("typing/fetch", async (params, { rejectWithValue }) => {
  try {
    return await fetchTypingScores(params);
  } catch (err: any) {
    return rejectWithValue(
      getErrorMessage(err, "Failed to fetch typing scores"),
    );
  }
});

// Score delete
export const removeTypingScore = createAsyncThunk<
  number,
  number,
  { rejectValue: string }
>("typing/delete", async (id, { rejectWithValue }) => {
  try {
    return await deleteTypingScore(id);
  } catch (err: any) {
    return rejectWithValue(getErrorMessage(err, "Failed to delete score"));
  }
});

export const getTrackTypingScores = createAsyncThunk<
  SavedTypingEntry[],
  { subDepartment: string; employeeIds: (string | number)[] },
  { rejectValue: string }
>("typing/track", async (params, { rejectWithValue }) => {
  try {
    return await fetchTrackTypingScores(params);
  } catch (err: any) {
    return rejectWithValue(
      getErrorMessage(err, "Failed to fetch typing scores"),
    );
  }
});
const typingSlice = createSlice({
  name: "typing",
  initialState,
  reducers: {
    // sirf submit ka state reset
    resetTypingSave: (state) => {
      state.saving = false;
      state.saveError = null;
      state.savedCount = 0;
    },
    // auto save ka state reset (naya test shuru hone par)
    resetMyTypingSave: (state) => {
      state.autoSaving = false;
      state.autoSaveError = null;
      state.lastAutoSaved = null;
    },
    // popup band hone par purana data saaf
    clearTypingScores: (state) => {
      state.scores = [];
      state.fetchError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // submit
      .addCase(submitTypingScores.pending, (state) => {
        state.saving = true;
        state.saveError = null;
      })
      .addCase(submitTypingScores.fulfilled, (state, action) => {
        state.saving = false;
        state.savedCount = action.payload?.count ?? 0;
      })
      .addCase(submitTypingScores.rejected, (state, action) => {
        state.saving = false;
        state.saveError = action.payload ?? "Something went wrong";
      })

      // auto save
      .addCase(saveMyTypingResult.pending, (state) => {
        state.autoSaving = true;
        state.autoSaveError = null;
      })
      .addCase(saveMyTypingResult.fulfilled, (state, action) => {
        state.autoSaving = false;
        state.lastAutoSaved = action.payload;
      })
      .addCase(saveMyTypingResult.rejected, (state, action) => {
        state.autoSaving = false;
        state.autoSaveError = action.payload ?? "Something went wrong";
      })

      // fetch
      .addCase(getTypingScores.pending, (state) => {
        state.fetching = true;
        state.fetchError = null;
      })
      .addCase(getTypingScores.fulfilled, (state, action) => {
        state.fetching = false;
        state.scores = action.payload ?? [];
      })
      .addCase(getTypingScores.rejected, (state, action) => {
        state.fetching = false;
        state.fetchError = action.payload ?? "Something went wrong";
      })

      // delete
      .addCase(removeTypingScore.pending, (state) => {
        state.deleting = true;
        state.deleteError = null;
      })
      .addCase(removeTypingScore.fulfilled, (state, action) => {
        state.deleting = false;
        state.scores = state.scores.filter(
          (s) => Number(s.id) !== Number(action.payload),
        );
      })
      .addCase(removeTypingScore.rejected, (state, action) => {
        state.deleting = false;
        state.deleteError = action.payload ?? "Something went wrong";
      })
      .addCase(getTrackTypingScores.pending, (state) => {
        state.trackFetching = true;
      })
      .addCase(getTrackTypingScores.fulfilled, (state, action) => {
        state.trackFetching = false;
        state.trackScores = action.payload ?? [];
      })
      .addCase(getTrackTypingScores.rejected, (state) => {
        state.trackFetching = false;
        state.trackScores = [];
      });
  },
});

export const { resetTypingSave, resetMyTypingSave, clearTypingScores } =
  typingSlice.actions;
export default typingSlice.reducer;
