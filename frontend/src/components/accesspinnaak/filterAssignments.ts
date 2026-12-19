import type {
  AssignmentFilters,
  EmployeeAssignmentEntry,
  SelectOption,
} from "./types";

export const emptyFilters: AssignmentFilters = {
  search: "",
  employee_ids: [],
  region_ids: [],
  zone_ids: [],
  city_ids: [],
};

export const hasActiveFilters = (f: AssignmentFilters) =>
  f.search.trim() !== "" ||
  f.employee_ids.length > 0 ||
  f.region_ids.length > 0 ||
  f.zone_ids.length > 0 ||
  f.city_ids.length > 0;

// Search: name, alias, id, department, role, manager, region, zone, city
const matchesSearch = (r: EmployeeAssignmentEntry, text: string) => {
  const q = text.trim().toLowerCase();
  if (!q) return true;
  return [
    String(r.employee_id),
    r.employeeName,
    r.alias_name,
    r.departmentName,
    r.subDepartmentName,
    r.roleName,
    r.manager_name,
    r.regionNames,
    r.zoneNames,
    r.cityNames,
  ].some((v) => (v || "").toLowerCase().includes(q));
};

// Selected ids me se koi bhi ek match ho to true (OR), filters aapas me AND
const overlaps = (selected: number[], rowIds: number[]) =>
  selected.length === 0 || rowIds.some((id) => selected.includes(id));

export function filterAssignments(
  rows: EmployeeAssignmentEntry[],
  f: AssignmentFilters,
): EmployeeAssignmentEntry[] {
  return rows.filter(
    (r) =>
      matchesSearch(r, f.search) &&
      overlaps(f.employee_ids, [Number(r.employee_id)]) &&
      overlaps(f.region_ids, r.region_ids) &&
      overlaps(f.zone_ids, r.zone_ids) &&
      overlaps(f.city_ids, r.city_ids),
  );
}

const byName = (a: SelectOption, b: SelectOption) =>
  a.name.localeCompare(b.name);

function collect(
  rows: EmployeeAssignmentEntry[],
  idsKey: "region_ids" | "zone_ids" | "city_ids",
  namesKey: "regionNameList" | "zoneNameList" | "cityNameList",
): SelectOption[] {
  const map = new Map<number, string>();
  rows.forEach((row) => {
    const ids = row[idsKey];
    const names = row[namesKey];
    ids.forEach((id, i) => {
      // ids aur names ki length same ho tabhi index se pair karo
      const label = names.length === ids.length ? names[i] : "";
      if (label) map.set(id, label);
      else if (!map.has(id)) map.set(id, `ID ${id}`);
    });
  });
  return Array.from(map, ([id, name]) => ({ id, name })).sort(byName);
}

export function buildFilterOptions(rows: EmployeeAssignmentEntry[]) {
  const employeeMap = new Map<number, string>();
  rows.forEach((r) => {
    const id = Number(r.employee_id);
    if (id) employeeMap.set(id, r.employeeName || `Employee #${id}`);
  });

  return {
    employees: Array.from(employeeMap, ([id, name]) => ({ id, name })).sort(
      byName,
    ),
    regions: collect(rows, "region_ids", "regionNameList"),
    zones: collect(rows, "zone_ids", "zoneNameList"),
    cities: collect(rows, "city_ids", "cityNameList"),
  };
}
