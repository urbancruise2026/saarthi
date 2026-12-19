import type { EmployeeAssignmentEntry } from "./types";

export const getEmployeeFullName = (emp: any) => {
  const first = emp?.firstName || emp?.first_name || "";
  const last = emp?.lastName || emp?.last_name || "";
  return `${first} ${last}`.trim();
};

const toNameList = (names: any, fallback: any, keys: string[]): string[] => {
  if (names) return Array.isArray(names) ? names : String(names).split(",");
  if (Array.isArray(fallback)) {
    return fallback
      .map((x: any) => keys.map((k) => x?.[k]).find(Boolean))
      .filter(Boolean);
  }
  return [];
};

// Redux list -> table rows
export function mapAssignments(
  accessControlList: any[],
  employees: any[],
  departments: any[],
): EmployeeAssignmentEntry[] {
  const getDepartmentName = (id: number | null) => {
    if (!id) return "";
    const d = departments.find((x: any) => Number(x.id) === Number(id));
    return d?.department_name || d?.name || "";
  };

  return (accessControlList || []).map((item: any) => {
    const employee = employees.find(
      (emp: any) => Number(emp.id) === Number(item.employee_id),
    );
    const regionNameList = toNameList(item.region_names, item.regions, [
      "region_name",
      "name",
    ]);
    const zoneNameList = toNameList(item.zone_names, item.zones, [
      "zone_name",
      "name",
    ]);
    const cityNameList = toNameList(item.city_names, item.cities, [
      "city_name",
      "name",
    ]);

    return {
      id: item.id,
      employee_id: item.employee_id,
      employeeName:
        item.employee_name ||
        item.employeeName ||
        getEmployeeFullName(employee),
      alias_name: item.alias_name || "",
      department_id: item.department_id,
      departmentName:
        item.department_name ||
        item.departmentName ||
        getDepartmentName(item.department_id),
      subDepartment_id: item.subdepartment_id || item.subDepartment_id,
      subDepartmentName:
        item.subdepartment_name ||
        item.subDepartmentName ||
        item.sub_department_name ||
        "",
      role_id: item.role_id,
      roleName: item.role_name || item.roleName || "",
      region_ids: item.region_ids || [],
      regionNameList,
      regionNames: regionNameList.join(", "),
      zone_ids: item.zone_ids || [],
      zoneNameList,
      zoneNames: zoneNameList.join(", "),
      city_ids: item.city_ids || [],
      cityNameList,
      cityNames: cityNameList.join(", "),
      manager_id: item.reporting_manager_id ?? item.manager_id ?? null,
      manager_name: item.manager_name || item.reporting_manager_name || "",
      country_id: item.country_id ?? null,
    };
  });
}
