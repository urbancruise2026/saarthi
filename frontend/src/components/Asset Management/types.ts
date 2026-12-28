// ---------- Asset Management ----------
export type AssetStatus = "assigned" | "available" | "maintenance";

export type AssetFormData = {
  name: string;
  category: string;
  serial: string;
  status: AssetStatus;
  branchId: string;
  warehouse: string;
  purchaseDate: string;
  value: string;
  seller: string;
  invoiceNo: string;
  warrantyTill: string;
  remarks: string;
};

export type AddAssetModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: AssetFormData) => Promise<void>; // fail hone par throw
  saving?: boolean;
};

export type Asset = {
  id: string; // database id
  code: string; // AST-0001
  name: string;
  category: string;
  serial: string;
  status: AssetStatus;
  assignedTo: string | null; // employee id
  purchaseDate: string; // YYYY-MM-DD
  value: number;
  seller: string;
  invoiceNo: string;
  department: string | null; // assigned employee ka department
  warrantyTill: string;
  remarks: string;
  branch?: string;
  branchId?: string;
  warehouse?: string | null;
  departmentId?: string; // assigned employee ka
  assignedToName?: string;
  condition?: string;
  assignedDate?: string;
};

export type AssetCondition = "New" | "Good" | "Damaged";

export interface AssetSummary {
  total: number;
  available: number;
  assigned: number;
  maintenance: number;
  totalValue: number;
}

export interface AssetPagination {
  page: number;
  limit: number;
  total: number;
}

export interface AssetListResponse {
  data: Asset[];
  summary: AssetSummary;
  pagination: AssetPagination;
}

export interface AssetAssignment {
  id: number;
  asset_id: number;
  asset_code: string | null;
  asset_name: string;
  employee_id: number;
  employee_name: string | null;
  assigned_date: string;
  returned_date: string | null;
  remarks: string | null;
}

export interface AssetFilters {
  search?: string;
  category?: string;
  department?: string;
  status?: AssetStatus | "All";
  branchId?: string | number;
  warehouse?: string;
  departmentId?: string | number;
  employeeId?: string | number;
  page?: number;
  limit?: number;
}

export interface UpdateAssetPayload {
  id: string;
  data: AssetFormData;
}

export interface UpdateAssetStatusPayload {
  id: string;
  status: "available" | "maintenance";
  remarks?: string | null;
}

export interface AssignAssetPayload {
  id: string;
  employeeId: string;
  assignedDate?: string;
  remarks?: string | null;
}

export interface ReturnAssetPayload {
  id: string;
  returnedDate?: string;
  status?: "available" | "maintenance";
  itemCondition?: AssetCondition | null;
  remarks?: string | null;
}

// ---- Redux state ----
export interface AssetState {
  list: Asset[];
  summary: AssetSummary | null;
  pagination: AssetPagination | null;
  selected: Asset | null;
  history: AssetAssignment[];
  loading: boolean;
  historyLoading: boolean;
  saving: boolean;
  error: string | null;
}

// ---- Backend ka common response (ApiResponse class) ----
export interface ApiResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
}

// ---- Branch ke hisaab se warehouse ----
// Key = branches table ki id. Apni id check karo: SELECT id, branch_name FROM branches;
export const WAREHOUSES: Record<string, string[]> = {
  "1": ["Office 1A", "Office 1B", "Office 1C", "Office 2A", "Office 2B"], // Delhi
  "2": ["Office A", "Office B"], // Mumbai
};
