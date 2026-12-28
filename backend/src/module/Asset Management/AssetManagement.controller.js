import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { applyRoleBasedFilters } from "../../utils/applyRoleBasedFilters.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  EDITABLE_COLUMNS,
  assignAsset,
  createAsset,
  deleteAsset,
  getAssetById,
  getAssets,
  getAssignmentHistory,
  returnAsset,
  updateAsset,
  updateAssetStatus,
} from "./AssetManagement.model.js";

// Kaun asset add / edit / assign / delete kar sakta hai
const ASSET_ADMIN_ROLES = ["SUPER_ADMIN"];

const CONDITIONS = ["New", "Good", "Damaged"];
const STATUSES = ["available", "assigned", "maintenance"];
const REQUIRED_FIELDS = ["name", "category", "purchaseDate"];

// ---------- Helpers ----------

const assertAdmin = (req) => {
  if (!ASSET_ADMIN_ROLES.includes(req.user?.access_role)) {
    throw new ApiError(403, "You are not authorized to run this action");
  }
};

const parseId = (value, label = "asset id") => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, `Valid ${label} is required`);
  }
  return id;
};

const todayIST = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );

const assertDate = (value, label) => {
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;

  if (!valid) throw new ApiError(400, `${label} must be YYYY-MM-DD`);
};

const assertCondition = (value) => {
  if (value && !CONDITIONS.includes(value)) {
    throw new ApiError(
      400,
      `itemCondition must be one of: ${CONDITIONS.join(", ")}`,
    );
  }
};

// Body se sirf allowed fields uthao aur validate karo
const pickAssetData = (body = {}) => {
  const data = {};

  for (const key of Object.keys(EDITABLE_COLUMNS)) {
    if (body[key] === undefined) continue;

    let value = body[key];
    if (typeof value === "string") value = value.trim();
    data[key] = value === "" ? null : value;
  }

  for (const key of [...REQUIRED_FIELDS, "value"]) {
    if (data[key] === null) {
      throw new ApiError(400, `${key} cannot be empty`);
    }
  }

  if (data.purchaseDate) assertDate(data.purchaseDate, "purchaseDate");
  if (data.warrantyTill) assertDate(data.warrantyTill, "warrantyTill");
  assertCondition(data.itemCondition);

  if (data.value !== undefined && !(Number(data.value) >= 0)) {
    throw new ApiError(400, "value must be a positive number");
  }

  return data;
};

const buildRoleFilters = (req, base = {}) => {
  const filters = { ...base };
  applyRoleBasedFilters(filters, req);
  return filters;
};

// ---------- Controllers ----------

const createAssetController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const data = pickAssetData(req.body);
  console.log("data", data);
  if (REQUIRED_FIELDS.some((key) => !data[key])) {
    throw new ApiError(400, "name, category and purchaseDate are required");
  }

  const result = await createAsset(data);

  return res
    .status(201)
    .json(new ApiResponse(201, result, "Asset created successfully"));
});

const getAssetsController = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    department,
    status,
    branchId,
    warehouse,
    departmentId,
    employeeId,
    page,
    limit,
  } = req.query;

  if (status && status !== "All" && !STATUSES.includes(status)) {
    throw new ApiError(400, `status must be one of: ${STATUSES.join(", ")}`);
  }

  const filters = buildRoleFilters(req, {
    search,
    category,
    department,
    branchId,
    warehouse,
    departmentId,
    employeeId,
    page,
    limit,
    status: status === "All" ? undefined : status,
  });

  const result = await getAssets(filters);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Assets fetched successfully"));
});

const getAssetByIdController = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const asset = await getAssetById(buildRoleFilters(req, { id }));

  if (!asset) throw new ApiError(404, "Asset not found");

  return res
    .status(200)
    .json(new ApiResponse(200, asset, "Asset fetched successfully"));
});

const updateAssetController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const id = parseId(req.params.id);
  const data = pickAssetData(req.body);

  if (!Object.keys(data).length) {
    throw new ApiError(400, "No valid fields to update");
  }

  const result = await updateAsset(id, data);

  if (result.affectedRows === 0) throw new ApiError(404, "Asset not found");

  return res
    .status(200)
    .json(new ApiResponse(200, { id, ...data }, "Asset updated successfully"));
});

const updateAssetStatusController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const id = parseId(req.params.id);
  const { status, remarks } = req.body;

  if (!["available", "maintenance"].includes(status)) {
    throw new ApiError(400, "status must be available or maintenance");
  }

  const result = await updateAssetStatus({
    id,
    status,
    remarks: remarks?.trim() || null,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Asset status updated successfully"));
});

const assignAssetController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const id = parseId(req.params.id);
  const employeeId = parseId(req.body.employeeId, "employeeId");
  const assignedDate = req.body.assignedDate || todayIST();

  assertDate(assignedDate, "assignedDate");

  const result = await assignAsset({
    id,
    employeeId,
    assignedDate,
    remarks: req.body.remarks?.trim() || null,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Asset assigned successfully"));
});

const returnAssetController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const id = parseId(req.params.id);
  const { itemCondition, remarks, status = "available" } = req.body;
  const returnedDate = req.body.returnedDate || todayIST();

  assertDate(returnedDate, "returnedDate");
  assertCondition(itemCondition);

  if (!["available", "maintenance"].includes(status)) {
    throw new ApiError(400, "status must be available or maintenance");
  }

  const result = await returnAsset({
    id,
    returnedDate,
    status,
    itemCondition: itemCondition || null,
    remarks: remarks?.trim() || null,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Asset returned successfully"));
});

const getAssignmentHistoryController = asyncHandler(async (req, res) => {
  // /history => saari history, /:id/history => ek asset ki
  const assetId = req.params.id ? parseId(req.params.id) : undefined;

  const filters = buildRoleFilters(req, {
    employeeId: req.query.employeeId,
  });

  // Manager / HOD / Zonal / Branch scope: sirf wahi asset jo scope me ho
  const isScoped = ["managerId", "hodId", "zonalHeadId", "branchId"].some(
    (key) => filters[key],
  );

  if (isScoped) {
    if (!assetId) {
      throw new ApiError(403, "Please open history from a specific asset");
    }

    const asset = await getAssetById({ ...filters, id: assetId });
    if (!asset) throw new ApiError(404, "Asset not found");
  }

  const history = await getAssignmentHistory({
    assetId,
    employeeId: filters.employeeId,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(200, history, "Assignment history fetched successfully"),
    );
});

const deleteAssetController = asyncHandler(async (req, res) => {
  assertAdmin(req);
  const result = await deleteAsset(parseId(req.params.id));

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Asset deleted successfully"));
});

export {
  createAssetController,
  getAssetsController,
  getAssetByIdController,
  updateAssetController,
  updateAssetStatusController,
  assignAssetController,
  returnAssetController,
  getAssignmentHistoryController,
  deleteAssetController,
};
