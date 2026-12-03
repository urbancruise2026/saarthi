import axiosInstance from "@/utils/axiosInstance";

// axiosInstance.baseURL = ".../api/v1" hona chahiye
const BASE_URL = "/batch";
const STAFF_URL = `${BASE_URL}/staff`;

/* ============================ Types ============================ */
export interface BatchStaff {
  id: number | string;
  name: string;
}
export interface MyBatch extends Batch {
  startDate: string | null;
  employees: BatchStaff[];
}
export interface Batch {
  id: number;
  uuid: string;
  batchId: string; // UC-Batch-01, UC-Batch-02 ...
  batchName: string;
  department: string;
  subDepartment: string;
  employeesCount: number;
  createdAt: string;
}

export interface BatchListParams {
  department?: string;
  subDepartment?: string;
}

export interface CreateBatchPayload {
  department: string;
  subDepartment: string;
  batchName: string;
  staffIds: (number | string)[];
}

// COUNT(*) kabhi string me aa sakta hai, isliye number me convert
const normalize = (b: any): Batch => ({
  ...b,
  employeesCount: Number(b.employeesCount ?? 0),
});

/* =========================== STAFF =========================== */

// Dropdown ke liye uc_staff_profile list
export const getBatchStaff = async (): Promise<BatchStaff[]> => {
  const response = await axiosInstance.get(STAFF_URL);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch staff");
  }
  return response.data.data ?? [];
};

/* =========================== BATCHES =========================== */

// Saare batches (optional filter: department, subDepartment)
export const getBatches = async (
  params?: BatchListParams,
): Promise<Batch[]> => {
  const response = await axiosInstance.get(BASE_URL, { params });
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch batches");
  }
  return (response.data.data ?? []).map(normalize);
};

// Batch create (Batch ID backend khud banata hai: UC-Batch-01, 02...)
export const createBatchApi = async (
  payload: CreateBatchPayload,
): Promise<Batch> => {
  const response = await axiosInstance.post(BASE_URL, payload);
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Failed to create batch");
  }
  return normalize(response.data.data);
};

export const getMyBatch = async (
  params?: BatchListParams,
): Promise<MyBatch> => {
  const response = await axiosInstance.get(`${BASE_URL}/my-batch`, { params });
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Failed to fetch your batch");
  }
  const b = response.data.data;
  return { ...b, employeesCount: Number(b.employeesCount ?? 0) };
};

export const updateBatchApi = async (
  id: number,
  payload: CreateBatchPayload,
): Promise<Batch> => {
  const response = await axiosInstance.put(`${BASE_URL}/${id}`, payload);
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || "Failed to update batch");
  }
  return normalize(response.data.data);
};

// Ek batch ke saare employees
export const getEmployeesByBatch = async (
  batchPk: number,
): Promise<BatchStaff[]> => {
  const response = await axiosInstance.get(`${BASE_URL}/${batchPk}/employees`);
  if (!response.data.success) {
    throw new Error(response.data.message || "Failed to fetch batch employees");
  }
  return response.data.data ?? [];
};
