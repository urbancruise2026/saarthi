import { getIO } from "../../socket/socket.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

import {
  insertUser,
  saveRefreshToken,
  updateUserManagerRoleDepartment,
  findUserByUUID,
  getUsersWithDepartment,
  getUsersByRole,
  allEmployee,
  updateUserById,
  getEmployeeByStatus,
  updateEmployeeStatus,
  findUserByUserName,
  findUserById,
  updatePasswordById,
  getReportingManagerWithDepartment,
  getHREmployees,
  getAllEmployeesWithShift,
  getEmployeeList,
  getActiveEmployeesGrouped,
  getActiveEmployeeCountByOffice,
  updateStaffActiveStatus,
} from "./user.model.js";

import {
  expireAllPasswords,
  generateEmployeeId,
  generateTempId,
  generateTokens,
  isPasswordCorrect,
  isPasswordExpired,
  isSamePassword,
  markPasswordChanged,
} from "./user.service.js";
import { clientInfo, logLoginEvent } from "./staff.repository.js";

const registerUser = asyncHandler(async (req, res) => {
  const {
    firstName,
    middleName,
    lastName,
    dateOfBirth,
    gender,
    maritalStatus,
    bloodGroup,
    personalEmail,
    mobile,
    alternateNumber,
    localRelation,
    localName,

    permanentAddress,
    permanentCity,
    permanentState,
    permanentPincode,

    currentAddress,
    currentCity,
    currentState,
    currentPincode,

    pfNumber,
    esicNumber,
    uanNumber,

    bankName,
    accountHolderName,
    accountNumber,
    ifscCode,
    branch,
    accountType,
    upiId,

    education,
    experience,

    fatherName,
    fatherRelation,
    fatherContact,
    fatherOccupation,

    motherName,
    motherRelation,
    motherContact,
    motherOccupation,

    spouseName,
    spouseRelation,
    spouseContact,
    spouseOccupation,

    siblingName,
    siblingRelation,
    siblingContact,
    siblingOccupation,

    hrPolicyAccepted,
    commitmentDeclarationAccepted,
    informationDeclarationAccepted,

    // ✅ DOCUMENT URLS (Frontend से आएंगे)
    aadhaarUploaded,
    panUploaded,
    resumeUploaded,
    currentAddressProofUploaded,
    permanentAddressProofUploaded,

    twelthCertificateUploaded,
    graduationCertificateUploaded,

    passportPhotoUploaded,
    qrCodeUploaded,
    signatureUploaded,
  } = req.body;

  // ✅ SAFE JSON PARSE
  let parsedEducation = null;
  let parsedExperience = null;

  try {
    parsedEducation = education ? JSON.parse(education) : null;
  } catch (err) {
    parsedEducation = null;
  }

  try {
    parsedExperience = experience ? JSON.parse(experience) : null;
  } catch (err) {
    parsedExperience = null;
  }

  // ✅ Insert into DB
  const newUser = await insertUser({
    firstName,
    middleName: middleName || null,
    lastName,

    dateOfBirth: dateOfBirth || null,
    gender: gender || null,
    maritalStatus: maritalStatus || null,
    bloodGroup: bloodGroup || null,

    personalEmail,
    mobile,
    alternateNumber: alternateNumber || null,
    localRelation: localRelation || null,
    localName: localName || null,

    permanentAddress: permanentAddress || null,
    permanentCity: permanentCity || null,
    permanentState: permanentState || null,
    permanentPincode: permanentPincode || null,

    currentAddress: currentAddress || null,
    currentCity: currentCity || null,
    currentState: currentState || null,
    currentPincode: currentPincode || null,

    pfNumber: pfNumber || null,
    esicNumber: esicNumber || null,
    uanNumber: uanNumber || null,

    bankName: bankName || null,
    accountHolderName: accountHolderName || null,
    accountNumber: accountNumber || null,
    ifscCode: ifscCode || null,
    branch: branch || null,
    accountType: accountType || null,
    upiId: upiId || null,

    education: parsedEducation,
    experience: parsedExperience,

    fatherName: fatherName || null,
    fatherRelation: fatherRelation || null,
    fatherContact: fatherContact || null,
    fatherOccupation: fatherOccupation || null,

    motherName: motherName || null,
    motherRelation: motherRelation || null,
    motherContact: motherContact || null,
    motherOccupation: motherOccupation || null,

    spouseName: spouseName || null,
    spouseRelation: spouseRelation || null,
    spouseContact: spouseContact || null,
    spouseOccupation: spouseOccupation || null,

    siblingName: siblingName || null,
    siblingRelation: siblingRelation || null,
    siblingContact: siblingContact || null,
    siblingOccupation: siblingOccupation || null,

    hrPolicyAccepted: hrPolicyAccepted || null,
    commitmentDeclarationAccepted: commitmentDeclarationAccepted || null,
    informationDeclarationAccepted: informationDeclarationAccepted || null,

    // ✅ DIRECT URL SAVE
    aadhaarUploaded: aadhaarUploaded || null,
    panUploaded: panUploaded || null,
    resumeUploaded: resumeUploaded || null,
    currentAddressProofUploaded: currentAddressProofUploaded || null,
    permanentAddressProofUploaded: permanentAddressProofUploaded || null,

    twelthCertificateUploaded: twelthCertificateUploaded || null,
    graduationCertificateUploaded: graduationCertificateUploaded || null,

    passportPhotoUploaded: passportPhotoUploaded || null,
    qrCodeUploaded: qrCodeUploaded || null,
    signatureUploaded: signatureUploaded || null,
  });

  if (!newUser) {
    throw new ApiError(500, "User creation failed");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, newUser, "User registered successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    throw new ApiError(400, "Username and password are required");
  }

  const client = clientInfo(req);
  const user = await findUserByUserName(username);
  if (!user) {
    await logLoginEvent({
      username,
      eventType: "login_failed",
      failureReason: "user_not_found",
      ...client,
    });
    throw new ApiError(404, "User does not exist");
  }
  if (Number(user.is_active) !== 1) {
    await logLoginEvent({
      staffId: user.id,
      username,
      eventType: "login_failed",
      failureReason: "inactive",
      ...client,
    });
    throw new ApiError(403, "Your account is inactive. Please contact admin.");
  }

  const validPassword = await isPasswordCorrect(password, user.password);
  if (!validPassword) {
    await logLoginEvent({
      staffId: user.id,
      username,
      eventType: "login_failed",
      failureReason: "invalid_password",
      ...client,
    });
    throw new ApiError(401, "Invalid credentials");
  }

  const { accessToken, refreshToken } = generateTokens(user.id);
  const sessionId = await saveRefreshToken(user.id, refreshToken, client);
  await logLoginEvent({
    staffId: user.id,
    sessionId,
    username,
    eventType: "login_success",
    ...client,
  });

  const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "None",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };

  const fullUser = await findUserById(user.id);
  if (fullUser) {
    delete fullUser.password; // 👈 hash response mein nahi jayega
  }
  const passwordExpired = await isPasswordExpired(user.id);

  res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        {
          user: fullUser,
          accessToken,
          refreshToken,
          passwordExpired,
        },
        "User logged in successfully",
      ),
    );
});
const getCurrentUser = asyncHandler(async (req, res) => {
  const id = req.user.id;

  const currentUser = await findUserById(id);

  if (!currentUser) {
    throw new ApiError(404, "Current user not found");
  }

  // 👇 naya: password aur refreshToken response se bahar
  const { password, refreshToken, ...safeUser } = currentUser;

  const passwordExpired = await isPasswordExpired(id);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { ...safeUser, passwordExpired },
        "Current user fetched successfully",
      ),
    );
});

const updateUserRoleManagerDepartment = asyncHandler(async (req, res) => {
  const { uuid } = req.params;
  const { manager_id, role_id, department_id } = req.body; // 🔹 Added department_id

  // Find user by UUID
  const user = await findUserById(uuid);
  if (!user) {
    throw new ApiError(404, "User not found by uuid");
  }

  // Update user
  const updated = await updateUserManagerRoleDepartment({
    user_id: user.id,
    manager_id,
    role_id,
    department_id, // 🔹 Added department_id
  });

  if (!updated) {
    throw new ApiError(404, "User not found or not updated");
  }

  // Get updated user details
  const updatedUser = await findUserById(user.id);

  return res
    .status(200)
    .json(new ApiResponse(200, updatedUser, "User updated successfully"));
});

const getAllUsersWithDepartment = asyncHandler(async (req, res) => {
  const users = await getUsersWithDepartment();

  return res
    .status(200)
    .json(new ApiResponse(200, users, "Users fetched successfully"));
});

const getUserDetailsByRole = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, "Role ID is required");
  }

  const roleId = Number(id);

  if (isNaN(roleId)) {
    throw new ApiError(400, "Invalid Role ID");
  }

  const users = await getUsersByRole(roleId);

  return res
    .status(200)
    .json(new ApiResponse(200, users, "User details fetched by role"));
});

const getAllEmployee = asyncHandler(async (req, res) => {
  const { page, limit, search, branchId, departmentId, employeeId, status } =
    req.query;

  const filters = {
    search,
    branchId,
    departmentId,
    employeeId,
    // "pending,approved" ya single "pending" dono chalega
    status: status ? String(status).split(",").filter(Boolean) : [],
  };

  const employee = await allEmployee(page, limit, filters);

  const parsedEmployees = employee.employees.map((emp) => ({
    ...emp,
    education: emp.education ? JSON.parse(emp.education) : [],
    experience: emp.experience ? JSON.parse(emp.experience) : [],
  }));
  console.log("parsedEmployees", parsedEmployees);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { ...employee, employees: parsedEmployees },
        "All Employee fetched successfully",
      ),
    );
});

// controller
const updateUserByIdController = asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const updateData = req.body;

  if (!userId) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "User ID is required"));
  }
  const TEMP_ID_TYPES = ["Probation", "Intern", "Contractual"];

  // ✅ Full-time → employeeId generate karo
  if (updateData.employmentType === "Full-time") {
    const generatedEmployeeId = await generateEmployeeId(
      updateData.branchOffice_id,
      userId,
    );

    // ✅ force string
    updateData.employeeId =
      typeof generatedEmployeeId === "object"
        ? generatedEmployeeId.employeeId
        : generatedEmployeeId;

    console.log(
      "[update] Employee ID:",
      updateData.employeeId,
      typeof updateData.employeeId,
    );
  }

  if (updateData.employmentType === "Full-time") {
    const generatedEmployeeId = await generateEmployeeId(
      updateData.branchOffice_id,
      userId,
    );

    // ✅ force string
    updateData.employeeId =
      typeof generatedEmployeeId === "object"
        ? generatedEmployeeId.employeeId
        : generatedEmployeeId;
  }

  if (TEMP_ID_TYPES.includes(updateData.employmentType)) {
    const generatedTempId = await generateTempId(userId);

    updateData.tempId = generatedTempId;
  }

  const updatedUser = await updateUserById(userId, updateData);

  const io = getIO();
  io.emit("employeeUpdated", updatedUser);

  return res
    .status(200)
    .json(new ApiResponse(200, updatedUser, "User updated successfully"));
});

const getEmployeeBYStatus = asyncHandler(async (req, res) => {
  let { page, status } = req.query;

  // Page validation
  page = parseInt(page);
  if (isNaN(page) || page < 1) {
    page = 1;
  }

  const employee = await getEmployeeByStatus(page, status);

  return res
    .status(200)
    .json(new ApiResponse(200, employee, "Employees fetched successfully"));
});

const getEmployeePandingStatus = asyncHandler(async (req, res) => {
  let { page } = req.query;

  // Page validation
  page = parseInt(page);
  if (isNaN(page) || page < 1) {
    page = 1;
  }
  if (!status) {
    throw new ApiError(" Status are invailed");
  }

  const employee = await getEmployeeByStatus(page, "pending");

  return res
    .status(200)
    .json(new ApiResponse(200, employee, "Employees fetched successfully"));
});

const updateEmployeeStatusController = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!id) {
    throw new ApiError(400, "Employee ID is required");
  }

  if (!status) {
    throw new ApiError(400, "Status is required");
  }

  const result = await updateEmployeeStatus(id, status);

  const io = getIO();
  io.emit("employeeStatusUpdated", result);

  return res
    .status(200)
    .json(new ApiResponse(200, result, "Status updated successfully"));
});

const getSingaleUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id) {
    throw new ApiError(404, " ID is Invailed");
  }
  const currentUser = await findUserByUUID(id);

  if (!currentUser) {
    throw new ApiError(404, "Current user not found");
  }

  res
    .status(200)
    .json(
      new ApiResponse(200, currentUser, "Current user fetched successfully"),
    );
});

const changePassword = asyncHandler(async (req, res) => {
  const id = req.user?.staff_id ?? req.user?.staffId ?? req.user?.id;
  const { newPassword, confirmPassword } = req.body;

  if (!id) {
    throw new ApiError(401, "Unauthorized");
  }
  if (!newPassword || !confirmPassword) {
    throw new ApiError(400, "New password and confirm password are required");
  }
  if (newPassword !== confirmPassword) {
    throw new ApiError(400, "Passwords do not match");
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters");
  }

  const user = await findUserById(id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // 👇 same password check
  if (await isSamePassword(id, newPassword)) {
    throw new ApiError(400, "New password must be different from old password");
  }

  const result = await updatePasswordById(id, newPassword);
  if (!result || result.affectedRows === 0) {
    throw new ApiError(500, "Password update failed");
  }

  await markPasswordChanged(id);

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Password changed successfully"));
});

const getAllReportingManagerWithDepartment = asyncHandler(async (req, res) => {
  const { departmentName } = req.params;
  const users = await getReportingManagerWithDepartment(departmentName);

  return res
    .status(200)
    .json(new ApiResponse(200, users, "Users fetched successfully"));
});

const getHREmployeesController = asyncHandler(async (req, res) => {
  const employees = await getHREmployees();

  return res
    .status(200)
    .json(new ApiResponse(200, employees, "HR Employees fetched successfully"));
});

const getAllEmployeesWithShiftController = asyncHandler(async (req, res) => {
  const employees = await getAllEmployeesWithShift();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        employees,
        "Employees with department and shift timing fetched successfully",
      ),
    );
});

export const getEmployees = asyncHandler(async (req, res) => {
  const { branchId } = req.query;

  const employees = await getEmployeeList(branchId);

  if (!employees || employees.length === 0) {
    throw new ApiError(404, "Employees not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, employees, "Employee list fetched successfully"),
    );
});

const getActiveEmployeesGroupedController = asyncHandler(async (req, res) => {
  const { branchId } = req.query;
  const data = await getActiveEmployeesGrouped(
    branchId ? Number(branchId) : null,
  );

  return res
    .status(200)
    .json(new ApiResponse(200, data, "Active employees fetched successfully"));
});

const getActiveEmployeeCountByOfficeController = asyncHandler(
  async (req, res) => {
    const data = await getActiveEmployeeCountByOffice();

    return res
      .status(200)
      .json(new ApiResponse(200, data, "Office wise count fetched"));
  },
);

const toggleEmployeeActive = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  if (
    is_active === undefined ||
    ![0, 1, true, false, "0", "1"].includes(is_active)
  ) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "is_active must be 0 or 1"));
  }

  const active = Number(is_active) === 1 || is_active === true;

  // Khud ko deactivate karne se rokna (req.user ka shape apne hisaab se adjust karo)
  if (!active && req.user && Number(req.user.id) === Number(id)) {
    return res
      .status(400)
      .json(new ApiResponse(400, null, "You cannot deactivate yourself"));
  }

  const result = await updateStaffActiveStatus(id, active);

  if (!result.affectedRows) {
    return res
      .status(404)
      .json(new ApiResponse(404, null, "Employee not found"));
  }

  // Optional: inactive hote hi uske saare login sessions band kar do
  // if (!active) await revokeSessions(Number(id), null, "deactivated");

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { id: Number(id), is_active: active ? 1 : 0 },
        active ? "Employee activated" : "Employee deactivated",
      ),
    );
});

// export const exportAllEmployeeDetails = asyncHandler(async (req, res) => {
//   const query = `
//     SELECT
//       s.id,
//       s.uuid,
//       s.employee_id,
//       s.emp_code,
//       s.temp_id,
//       s.first_name,
//       s.middle_name,
//       s.last_name,
//       s.alias_name,
//       s.short_name,
//       s.date_of_birth,
//       s.gender,
//       s.marital_status,
//       s.blood_group,
//       s.role_id,
//       s.department_id,
//       s.sub_department_id,
//       s.manager_id,
//       s.ho_id,
//       s.is_active,
//       s.onboarding_status,
//       s.created_at,
//       s.updated_at,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'address_type', a.address_type,
//           'address', a.address,
//           'city', a.city,
//           'state', a.state,
//           'pincode', a.pincode
//         ))
//         FROM uc_staff_addresses a
//         WHERE a.staff_id = s.id
//       ), JSON_ARRAY()) AS addresses,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'bank_name', b.bank_name,
//           'account_holder_name', b.account_holder_name,
//           'account_number', b.account_number,
//           'ifsc_code', b.ifsc_code,
//           'branch', b.branch,
//           'account_type', b.account_type,
//           'upi_id', b.upi_id
//         ))
//         FROM uc_staff_bank_accounts b
//         WHERE b.staff_id = s.id
//       ), JSON_ARRAY()) AS bank_accounts,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'ctc', c.ctc,
//           'basic_salary', c.basic_salary
//         ))
//         FROM uc_staff_compensation c
//         WHERE c.staff_id = s.id
//       ), JSON_ARRAY()) AS compensation,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'personal_email', c.personal_email,
//           'mobile', c.mobile,
//           'alternate_number', c.alternate_number,
//           'office_email', c.office_email,
//           'office_number', c.office_number,
//           'local_contact_name', c.local_contact_name,
//           'local_contact_relation', c.local_contact_relation
//         ))
//         FROM uc_staff_contacts c
//         WHERE c.staff_id = s.id
//       ), JSON_ARRAY()) AS contacts,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'hr_policy_accepted', d.hr_policy_accepted,
//           'commitment_declaration_accepted', d.commitment_declaration_accepted,
//           'information_declaration_accepted', d.information_declaration_accepted,
//           'form_link', d.form_link
//         ))
//         FROM uc_staff_declarations d
//         WHERE d.staff_id = s.id
//       ), JSON_ARRAY()) AS declarations,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'doc_type', d.doc_type,
//           'file_url', d.file_url
//         ))
//         FROM uc_staff_documents d
//         WHERE d.staff_id = s.id
//       ), JSON_ARRAY()) AS documents,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'qualification_type', e.qualification_type,
//           'qualification', e.qualification,
//           'school_name', e.school_name,
//           'institute', e.institute,
//           'university', e.university,
//           'board', e.board,
//           'location', e.location,
//           'city', e.city,
//           'year_of_passing', e.year_of_passing,
//           'cgpa', e.cgpa,
//           'pursuing', e.pursuing,
//           'pursuing_course', e.pursuing_course,
//           'current_year', e.current_year,
//           'current_status', e.current_status,
//           'education_left', e.education_left,
//           'vocational_course', e.vocational_course
//         ))
//         FROM uc_staff_education e
//         WHERE e.staff_id = s.id
//       ), JSON_ARRAY()) AS education,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'branch_id', e.branch_id,
//           'company_name', e.company_name,
//           'work_location', e.work_location,
//           'zone_name', e.zone_name,
//           'grade', e.grade,
//           'designation', e.designation,
//           'employment_type', e.employment_type,
//           'employee_type', e.employee_type,
//           'employee_status', e.employee_status,
//           'joining_date', e.joining_date,
//           'confirmation_date', e.confirmation_date,
//           'probation_tenure', e.probation_tenure,
//           'notice_period', e.notice_period,
//           'hr_manager', e.hr_manager,
//           'work_shift', e.work_shift,
//           'shift_timing', e.shift_timing,
//           'weekly_off', e.weekly_off
//         ))
//         FROM uc_staff_employment e
//         WHERE e.staff_id = s.id
//       ), JSON_ARRAY()) AS employment,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'previous_company', e.previous_company,
//           'job_title', e.job_title,
//           'duration', e.duration,
//           'joining_date', e.joining_date,
//           'relieving_date', e.relieving_date,
//           'last_salary', e.last_salary,
//           'reason_for_leaving', e.reason_for_leaving,
//           'reference_name', e.reference_name,
//           'reference_role', e.reference_role,
//           'reference_contact', e.reference_contact,
//           'offer_letter_url', e.offer_letter_url,
//           'experience_letter_url', e.experience_letter_url,
//           'salary_slip_url', e.salary_slip_url,
//           'bank_statement_url', e.bank_statement_url
//         ))
//         FROM uc_staff_experience e
//         WHERE e.staff_id = s.id
//       ), JSON_ARRAY()) AS experience,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'member_type', f.member_type,
//           'name', f.name,
//           'relation', f.relation,
//           'contact', f.contact,
//           'occupation', f.occupation
//         ))
//         FROM uc_staff_family_members f
//         WHERE f.staff_id = s.id
//       ), JSON_ARRAY()) AS family_members,

//       COALESCE((
//         SELECT JSON_ARRAYAGG(JSON_OBJECT(
//           'pf_number', st.pf_number,
//           'esic_number', st.esic_number,
//           'uan_number', st.uan_number
//         ))
//         FROM uc_staff_statutory st
//         WHERE st.staff_id = s.id
//       ), JSON_ARRAY()) AS statutory

//     FROM uc_staff s
//     ORDER BY s.id DESC
//   `;

//   const [employees] = await pool.query(query);

//   const jsonFields = [
//     "addresses",
//     "bank_accounts",
//     "compensation",
//     "contacts",
//     "declarations",
//     "documents",
//     "education",
//     "employment",
//     "experience",
//     "family_members",
//     "statutory",
//   ];

//   const formattedEmployees = employees.map((employee) => {
//     const formattedEmployee = { ...employee };

//     for (const field of jsonFields) {
//       const value = formattedEmployee[field];

//       if (typeof value === "string") {
//         try {
//           formattedEmployee[field] = JSON.parse(value);
//         } catch {
//           formattedEmployee[field] = [];
//         }
//       } else if (value == null) {
//         formattedEmployee[field] = [];
//       }
//     }

//     return formattedEmployee;
//   });

//   return res.status(200).json(
//     new ApiResponse(
//       200,
//       {
//         totalEmployees: formattedEmployees.length,
//         employees: formattedEmployees,
//       },
//       "Complete employee details fetched successfully",
//     ),
//   );
// });

const expireAllPasswordsController = asyncHandler(async (req, res) => {
  const admin = await findUserById(req.user.id);
  if (admin?.access_role !== "SUPER_ADMIN") {
    throw new ApiError(403, "Only Super Admin can do this");
  }

  // galti se hit na ho jaye
  if (req.body?.confirm !== "EXPIRE_ALL") {
    throw new ApiError(400, "Confirmation required");
  }

  const count = await expireAllPasswords();

  return res
    .status(200)
    .json(new ApiResponse(200, { count }, "All passwords expired"));
});

export {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserRoleManagerDepartment,
  getAllUsersWithDepartment,
  getUserDetailsByRole,
  getAllEmployee,
  updateUserByIdController,
  getEmployeeBYStatus,
  updateEmployeeStatusController,
  getSingaleUser,
  changePassword,
  getAllReportingManagerWithDepartment,
  getHREmployeesController,
  getAllEmployeesWithShiftController,
  getActiveEmployeesGroupedController,
  getActiveEmployeeCountByOfficeController,
  toggleEmployeeActive,
  expireAllPasswordsController,
};
