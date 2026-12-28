import { isAxiosError } from "axios";
import axiosInstance from "@/utils/axiosInstance"; // apna actual path daalna
import type {
  ApiResponse,
  AssetStatus,
  AssetFormData,
  Asset,
  AssetCondition,
  AssetListResponse,
  AssetAssignment,
  AssetFilters,
  UpdateAssetPayload,
  UpdateAssetStatusPayload,
  AssignAssetPayload,
  ReturnAssetPayload,
} from "@/components/Asset Management/types";

// ---- Backend row (snake_case), sirf is file ke andar use hota hai ----
interface AssetRow {
  id: number;
  asset_code: string | null;
  name: string;
  category: string;
  serial_no: string | null;
  status: AssetStatus;
  item_condition: AssetCondition | null;
  branch_id: number | null;
  branch_name: string | null;
  warehouse: string | null;
  department_id: number | null;
  department: string | null;
  assigned_to: number | null;
  assigned_to_name: string | null;
  assigned_date: string | null;
  purchase_date: string;
  value: string | number; // MySQL DECIMAL string me aata hai
  seller: string | null;
  invoice_no: string | null;
  warranty_till: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

// Backend row -> UI Asset
const toAsset = (row: AssetRow): Asset => ({
  id: String(row.id),
  code: row.asset_code ?? String(row.id),
  branchId: row.branch_id != null ? String(row.branch_id) : undefined,
  assignedToName: row.assigned_to_name || undefined,
  name: row.name,
  category: row.category,
  serial: row.serial_no ?? "",
  status: row.status,
  assignedTo: row.assigned_to != null ? String(row.assigned_to) : null,
  purchaseDate: row.purchase_date,
  value: Number(row.value),
  seller: row.seller ?? "",
  invoiceNo: row.invoice_no ?? "",
  departmentId:
    row.department_id != null ? String(row.department_id) : undefined,
  department: row.department,
  warrantyTill: row.warranty_till ?? "",
  remarks: row.remarks ?? "",
  branch: row.branch_name ?? undefined,
  warehouse: row.warehouse ?? "",
  condition: row.item_condition ?? undefined,
  assignedDate: row.assigned_date ?? undefined,
});

// Form -> backend body (status alag API se jaata hai)
// branchId aur warehouse ...rest me chale jaate hain
const toPayload = ({ status, serial, value, ...rest }: AssetFormData) => ({
  ...rest,
  serialNo: serial,
  value: Number(value || 0),
});

// ---- Request types (backend camelCase leta hai) ----

// unknown error se readable message nikalta hai
export const getErrorMessage = (error: unknown): string => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong";
};

// Get asset list with filters
export const getAssets = async (
  filters: AssetFilters = {},
): Promise<AssetListResponse> => {
  try {
    const response = await axiosInstance.get<
      ApiResponse<Omit<AssetListResponse, "data"> & { data: AssetRow[] }>
    >("/assets", {
      params: filters,
    });

    if (response.data && response.data.success) {
      const result = response.data.data;
      return { ...result, data: result.data.map(toAsset) };
    } else {
      throw new Error(response.data.message || "Failed to fetch assets");
    }
  } catch (error) {
    console.error("Get Assets Error:", getErrorMessage(error));
    throw error;
  }
};

export const getAssetById = async (id: string) => {
  try {
    const response = await axiosInstance.get<ApiResponse<AssetRow>>(
      `/assets/${id}`,
    );

    if (response.data && response.data.success) {
      return toAsset(response.data.data);
    } else {
      throw new Error(response.data.message || "Failed to fetch asset");
    }
  } catch (error) {
    console.error("Get Asset Error:", getErrorMessage(error));
    throw error;
  }
};

// Create: pehle asset banta hai, phir zaroorat ho to maintenance me daalte hain
export const createAsset = async (form: AssetFormData) => {
  try {
    const response = await axiosInstance.post<
      ApiResponse<{ id: number; asset_code: string }>
    >("/assets", toPayload(form));

    if (!response.data?.success) {
      throw new Error(response.data?.message || "Failed to create asset");
    }

    const id = String(response.data.data.id);
    const assetCode = response.data.data.asset_code;
    let warning: string | null = null;

    try {
      if (form.status === "maintenance") {
        await updateAssetStatus({ id, status: "maintenance" });
      }
    } catch {
      // Asset ban chuka hai, isliye throw nahi karte (warna duplicate banega)
      warning = `${assetCode} created, but status could not be set`;
    }

    return { id, assetCode, warning };
  } catch (error) {
    console.error("Create Asset Error:", getErrorMessage(error));
    throw error;
  }
};

// Sirf details update hoti hain
export const updateAsset = async ({ id, data }: UpdateAssetPayload) => {
  try {
    const response = await axiosInstance.put<ApiResponse<{ id: number }>>(
      `/assets/${id}`,
      toPayload(data),
    );

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to update asset");
    }
  } catch (error) {
    console.error("Update Asset Error:", getErrorMessage(error));
    throw error;
  }
};

export const deleteAsset = async (id: string) => {
  try {
    const response = await axiosInstance.delete<ApiResponse<{ id: number }>>(
      `/assets/${id}`,
    );

    if (response.data && response.data.success) {
      return { id };
    } else {
      throw new Error(response.data.message || "Failed to delete asset");
    }
  } catch (error) {
    console.error("Delete Asset Error:", getErrorMessage(error));
    throw error;
  }
};

export const updateAssetStatus = async ({
  id,
  ...payload
}: UpdateAssetStatusPayload) => {
  try {
    const response = await axiosInstance.patch<
      ApiResponse<{ id: number; status: AssetStatus }>
    >(`/assets/${id}/status`, payload);

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to update status");
    }
  } catch (error) {
    console.error("Update Asset Status Error:", getErrorMessage(error));
    throw error;
  }
};

export const assignAsset = async ({ id, ...payload }: AssignAssetPayload) => {
  try {
    const response = await axiosInstance.post<
      ApiResponse<{ assignmentId: number; assetId: number; employeeId: number }>
    >(`/assets/${id}/assign`, payload);

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to assign asset");
    }
  } catch (error) {
    console.error("Assign Asset Error:", getErrorMessage(error));
    throw error;
  }
};

export const returnAsset = async ({ id, ...payload }: ReturnAssetPayload) => {
  try {
    const response = await axiosInstance.post<
      ApiResponse<{
        assetId: number;
        returnedFrom: number;
        status: AssetStatus;
      }>
    >(`/assets/${id}/return`, payload);

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to return asset");
    }
  } catch (error) {
    console.error("Return Asset Error:", getErrorMessage(error));
    throw error;
  }
};

export const getAssignmentHistory = async ({
  assetId,
  employeeId,
}: { assetId?: string; employeeId?: string } = {}) => {
  try {
    const response = await axiosInstance.get<ApiResponse<AssetAssignment[]>>(
      assetId ? `/assets/${assetId}/history` : "/assets/history",
      { params: { employeeId } },
    );

    if (response.data && response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to fetch history");
    }
  } catch (error) {
    console.error("Get Assignment History Error:", getErrorMessage(error));
    throw error;
  }
};
