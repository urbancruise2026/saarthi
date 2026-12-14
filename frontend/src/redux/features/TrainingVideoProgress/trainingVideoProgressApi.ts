import axiosInstance from "@/utils/axiosInstance";

export interface ProgressSummaryItem {
  moduleId: number;
  moduleKey: string | null;
  completedPasses: number;
  startedPasses: number;
}

export interface ProgressSummary {
  requiredPasses: number;
  items: ProgressSummaryItem[];
}

export interface ProgressReportRow {
  pass_id: number;
  employee_id: number;
  employee: string;
  module_id: number;
  video: string;
  pass_no: number;
  total_sec: number;
  watched_sec: number;
  watched_pct: number;
  not_watched_sec: number;
  skip_count: number;
  forward_jump_sec: number;
  seek_back_count: number;
  time_spent_sec: number;
  max_speed: number;
  completed_at: string | null;
  completed: 0 | 1;
  file_name: string | null;
  real_skipped_sec: number;
  muted_sec: number;
  watched_ranges: string | null;
}

export interface ReportFilters {
  employeeId?: number;
  moduleId?: number;
  passNo?: number;
  completed?: 0 | 1;
  limit?: number;
  offset?: number;
  employeeIds?: string; // "1,2,3"
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const getMyProgressSummary = async (params: {
  department: string;
  subDepartment: string;
}): Promise<ProgressSummary> => {
  const res = await axiosInstance.get<ApiResponse<ProgressSummary>>(
    "/training-modules/progress/me",
    { params },
  );
  if (res.data.success && res.data.data) return res.data.data;
  throw new Error(res.data.message || "Failed to fetch progress");
};

export const getProgressReport = async (
  params: ReportFilters,
): Promise<ProgressReportRow[]> => {
  const res = await axiosInstance.get<ApiResponse<ProgressReportRow[]>>(
    "/training-modules/progress/report",
    { params },
  );
  if (res.data.success) return res.data.data ?? [];
  throw new Error(res.data.message || "Failed to fetch report");
};
