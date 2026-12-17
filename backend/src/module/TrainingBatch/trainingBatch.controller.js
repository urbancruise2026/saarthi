import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  getStaffOptions as getStaffOptionsFromDb,
  createBatchWithEmployees,
  getBatchById,
  getAllBatches,
  getBatchByStaffId,
  getBatchEmployees,
  updateBatchWithEmployees,
} from "./trainingBatch.model.js";

const DEPARTMENTS = { sales: ["presales", "telesales"] };
const FULL_ACCESS_ROLES = ["SUPER_ADMIN", "MANAGER"];

// ✅ Dropdown ke liye uc_staff list
const fetchStaffOptions = asyncHandler(async (req, res) => {
  const staff = await getStaffOptionsFromDb();
  return res
    .status(200)
    .json(new ApiResponse(200, staff || [], "Staff fetched successfully"));
});

const createBatch = asyncHandler(async (req, res) => {
  const department = String(req.body.department || "").toLowerCase();
  const subDepartment = String(req.body.subDepartment || "").toLowerCase();
  const batchName = String(req.body.batchName || "").trim();

  if (!DEPARTMENTS[department]?.includes(subDepartment)) {
    throw new ApiError(400, "Invalid department or sub department");
  }
  if (!batchName) throw new ApiError(400, "Batch name is required");

  if (!Array.isArray(req.body.staffIds) || req.body.staffIds.length === 0) {
    throw new ApiError(400, "Select at least one employee");
  }

  const staffIds = [...new Set(req.body.staffIds.map(Number))];
  if (staffIds.some((id) => !Number.isInteger(id) || id <= 0)) {
    throw new ApiError(400, "Invalid employee selected");
  }

  let insertId;
  try {
    insertId = await createBatchWithEmployees({
      department,
      subDepartment,
      batchName,
      staffIds,
    });
  } catch (error) {
    if (error.code === "INVALID_STAFF") {
      throw new ApiError(400, "Some selected employees are not valid");
    }
    throw error;
  }

  const batch = await getBatchById(insertId);

  return res
    .status(201)
    .json(new ApiResponse(201, batch, "Batch created successfully"));
});

// ✅ Get batches  ?department=sales&subDepartment=presales
const getBatches = asyncHandler(async (req, res) => {
  const department = req.query.department
    ? String(req.query.department).toLowerCase()
    : undefined;
  const subDepartment = req.query.subDepartment
    ? String(req.query.subDepartment).toLowerCase()
    : undefined;

  const batches = await getAllBatches({ department, subDepartment });

  return res
    .status(200)
    .json(new ApiResponse(200, batches || [], "Batches fetched successfully"));
});

const getMyBatch = asyncHandler(async (req, res) => {
  try {
    const staffId = Number(req.user?.staffId ?? req.user?.id);
    if (!Number.isInteger(staffId) || staffId <= 0) {
      throw new ApiError(401, "Unauthorized");
    }

    const department = req.query.department
      ? String(req.query.department).toLowerCase()
      : undefined;
    const subDepartment = req.query.subDepartment
      ? String(req.query.subDepartment).toLowerCase()
      : undefined;

    // SUPER_ADMIN / MANAGER: saare batches, assignment ki zarurat nahi
    if (FULL_ACCESS_ROLES.includes(req.user?.access_role)) {
      const allBatches = await getAllBatches({ department, subDepartment });

      const batches = await Promise.all(
        allBatches.map(async (batch) => {
          const employees = await getBatchEmployees(batch.id);
          return { ...batch, employees, employeesCount: employees.length };
        }),
      );

      return res
        .status(200)
        .json(
          new ApiResponse(200, { batches }, "Batches fetched successfully"),
        );
    }

    // Baaki users: sirf apna batch
    const batch = await getBatchByStaffId(staffId, {
      department,
      subDepartment,
    });
    if (!batch) throw new ApiError(404, "You are not assigned to any batch");

    const employees = await getBatchEmployees(batch.id);

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { ...batch, employees, employeesCount: employees.length },
          "Batch fetched successfully",
        ),
      );
  } catch (error) {
    console.error("getMyBatch ERROR =>", error.message, error.sqlMessage || "");
    throw error;
  }
});

const getEmployeesOfBatch = asyncHandler(async (req, res) => {
  const batchPk = Number(req.params.id);
  if (!Number.isInteger(batchPk) || batchPk <= 0) {
    throw new ApiError(400, "Invalid batch id");
  }
  const employees = await getBatchEmployees(batchPk);
  return res
    .status(200)
    .json(new ApiResponse(200, employees || [], "Batch employees fetched"));
});

const updateBatch = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, "Invalid batch id");
  }

  const department = String(req.body.department || "").toLowerCase();
  const subDepartment = String(req.body.subDepartment || "").toLowerCase();
  const batchName = String(req.body.batchName || "").trim();

  if (!DEPARTMENTS[department]?.includes(subDepartment)) {
    throw new ApiError(400, "Invalid department or sub department");
  }
  if (!batchName) throw new ApiError(400, "Batch name is required");

  if (!Array.isArray(req.body.staffIds) || req.body.staffIds.length === 0) {
    throw new ApiError(400, "Select at least one employee");
  }

  const staffIds = [...new Set(req.body.staffIds.map(Number))];
  if (staffIds.some((sid) => !Number.isInteger(sid) || sid <= 0)) {
    throw new ApiError(400, "Invalid employee selected");
  }

  try {
    await updateBatchWithEmployees({
      id,
      department,
      subDepartment,
      batchName,
      staffIds,
    });
  } catch (error) {
    if (error.code === "BATCH_NOT_FOUND") {
      throw new ApiError(404, "Batch not found");
    }
    if (error.code === "INVALID_STAFF") {
      throw new ApiError(400, "Some selected employees are not valid");
    }
    throw error;
  }

  const batch = await getBatchById(id);
  return res
    .status(200)
    .json(new ApiResponse(200, batch, "Batch updated successfully"));
});

export {
  fetchStaffOptions,
  createBatch,
  getBatches,
  getMyBatch,
  getEmployeesOfBatch,
  updateBatch,
};
