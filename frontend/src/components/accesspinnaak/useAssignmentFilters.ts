import { useCallback, useState } from "react";
import type { AssignmentFilters, IdFilterKey } from "./types";
import { emptyFilters, hasActiveFilters } from "./filterAssignments";

/**
 * Sirf filter STATE sambhalta hai.
 * Data filtering aur dropdown options ab EmployeeManager se aate hain
 * (backend + employees/hierarchy lists).
 */
export function useAssignmentFilters() {
  const [filters, setFilters] = useState<AssignmentFilters>(emptyFilters);

  const setFilter = useCallback(
    (key: IdFilterKey, ids: number[]) =>
      setFilters((prev) => ({ ...prev, [key]: ids })),
    [],
  );

  const setSearch = useCallback(
    (search: string) => setFilters((prev) => ({ ...prev, search })),
    [],
  );

  const clearFilters = useCallback(() => setFilters(emptyFilters), []);

  return {
    filters,
    setFilter,
    setSearch,
    clearFilters,
    isFiltered: hasActiveFilters(filters),
  };
}
