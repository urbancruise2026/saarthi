export type EmployeeAssignmentEntry = {
  id: number;
  employee_id: number;
  employeeName: string;
  alias_name: string;
  department_id: number;
  departmentName: string;
  subDepartment_id: number;
  subDepartmentName: string;
  role_id: number;
  roleName: string;
  region_ids: number[];
  regionNameList: string[];
  regionNames: string;
  zone_ids: number[];
  zoneNameList: string[];
  zoneNames: string;
  city_ids: number[];
  cityNameList: string[];
  cityNames: string;
  manager_id: number | null;
  manager_name: string;
  country_id: number | null;
};

export type LocationVisibility = {
  showRegion: boolean;
  showZone: boolean;
  showCity: boolean;
};

export type SelectOption = { id: number; name: string };

export type AssignmentFilters = {
  search: string;
  employee_ids: number[];
  region_ids: number[];
  zone_ids: number[];
  city_ids: number[];
};

export type IdFilterKey = Exclude<keyof AssignmentFilters, "search">;
