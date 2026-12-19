import React from "react";
import { Building2, MapPin, Search, User } from "lucide-react";
import type {
  AssignmentFilters as Filters,
  IdFilterKey,
  SelectOption,
} from "./types";
import FilterMultiSelect from "./FilterMultiSelect";

type Props = {
  filters: Filters;
  options: {
    employees: SelectOption[];
    regions: SelectOption[];
    zones: SelectOption[];
    cities: SelectOption[];
  };
  onChange: (key: IdFilterKey, ids: number[]) => void;
  onSearchChange: (text: string) => void;
  onClear: () => void;
  isFiltered: boolean;
  total: number;
  shown?: number; // ab use nahi hota (backend total hi dikhata hai), compatibility ke liye rakha
};

const iconCls = "h-4 w-4";

export default function AssignmentFilters({
  filters,
  options,
  onChange,
  onSearchChange,
  onClear,
  isFiltered,
  total,
}: Props) {
  return (
    <div className="stat-card">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, alias..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border-2 border-border border-purple-200 bg-white focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-purple-700"
          />
        </div>

        <FilterMultiSelect
          className="w-full sm:w-[190px]"
          placeholder="All Employees"
          icon={<User className={iconCls} />}
          chevron="updown"
          options={options.employees}
          selected={filters.employee_ids}
          onChange={(ids) => onChange("employee_ids", ids)}
        />
        <FilterMultiSelect
          className="w-full sm:w-[170px]"
          placeholder="All Regions"
          icon={<MapPin className={iconCls} />}
          options={options.regions}
          selected={filters.region_ids}
          onChange={(ids) => onChange("region_ids", ids)}
        />
        <FilterMultiSelect
          className="w-full sm:w-[150px]"
          placeholder="All Zones"
          options={options.zones}
          selected={filters.zone_ids}
          onChange={(ids) => onChange("zone_ids", ids)}
        />
        <FilterMultiSelect
          className="w-full sm:w-[160px]"
          placeholder="All Cities"
          icon={<Building2 className={iconCls} />}
          options={options.cities}
          selected={filters.city_ids}
          onChange={(ids) => onChange("city_ids", ids)}
        />

        <button
          type="button"
          onClick={onClear}
          disabled={!isFiltered}
          className="h-10 px-3 text-sm rounded-xl border-2 border-purple-200 text-purple-600 hover:bg-purple-50 hover:border-purple-300 transition-colors disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          Clear
        </button>
      </div>

      {isFiltered && (
        <p className="mt-3 text-xs text-muted-foreground">
          {total} assignments match the selected filters
        </p>
      )}
    </div>
  );
}
