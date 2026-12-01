import { AxiosError } from "axios";
import axiosInstance from "@/utils/axiosInstance";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  statusCode?: number;
}

export interface IActiveEmployee {
  id: number;
  employeeId: string | null;
  full_name: string;
  role_name: string | null;
  branchOffice_id: number | null;
  branch_name: string | null;
}

export interface IActiveSubDepartment {
  subDepartment_id: number | null;
  subDepartment_name: string;
  employees: IActiveEmployee[];
}

export interface IActiveDepartment {
  department_id: number | null;
  department_name: string;
  subDepartments: IActiveSubDepartment[];
}

export interface IOfficeCount {
  branch_id: number;
  branch_name: string;
  total: number;
}

export interface IOfficeCountSummary {
  total: number;
  offices: IOfficeCount[];
}

export const getActiveEmployeesGrouped = async (
  branchId?: number,
): Promise<IActiveDepartment[]> => {
  try {
    const response = await axiosInstance.get<ApiResponse<IActiveDepartment[]>>(
      `/user/active-grouped`,
      { params: branchId ? { branchId } : {} },
    );

    const body = response.data;

    // Backend ApiResponse(statusCode, data, message) bhejta hai,
    // isliye success ya statusCode dono check kiye hain.
    const ok =
      body.success ??
      (typeof body.statusCode === "number" &&
        body.statusCode >= 200 &&
        body.statusCode < 300);

    if (ok && Array.isArray(body.data)) {
      return body.data;
    }
    return [];
  } catch (error) {
    const err = error as AxiosError<ApiResponse<null>>;
    console.error(
      "GetActiveEmployees Error:",
      err.response?.data?.message || err.message,
    );
    throw err;
  }
};

export const getActiveEmployeeCountByOffice =
  async (): Promise<IOfficeCountSummary> => {
    try {
      const response =
        await axiosInstance.get<ApiResponse<IOfficeCountSummary>>(
          `/user/active-count`,
        );
      return response.data.data ?? { total: 0, offices: [] };
    } catch (error) {
      const err = error as AxiosError<ApiResponse<null>>;
      console.error(
        "GetOfficeCount Error:",
        err.response?.data?.message || err.message,
      );
      throw err;
    }
  };
