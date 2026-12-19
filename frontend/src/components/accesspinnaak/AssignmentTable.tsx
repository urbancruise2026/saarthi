import React from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SkeletonLoader } from "@/components/Loading";
import type { EmployeeAssignmentEntry } from "./types";

type Props = {
  rows: EmployeeAssignmentEntry[];
  loading: boolean;
  deleteLoading: boolean;
  isFiltered: boolean;
  onEdit: (item: EmployeeAssignmentEntry) => void;
  onDelete: (id: number) => void;
  footer?: React.ReactNode; // Pagination yahan card ke andar aata hai
};

const HEADERS = [
  "Employee",
  "Alias Name",
  "Department",
  "Sub Department",
  "Role",
  "Reporting Manager",
  "Region",
  "Zone",
  "City",
  "Actions",
];

const getInitials = (name?: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "NA";
};

const Dash = () => <span className="text-xs text-muted-foreground">—</span>;

export default function AssignmentTable({
  rows,
  loading,
  deleteLoading,
  isFiltered,
  onEdit,
  onDelete,
  footer,
}: Props) {
  const emptyRow = (content: React.ReactNode, center = true) => (
    <tr>
      <td
        colSpan={HEADERS.length}
        className={
          center ? "px-4 py-12 text-center text-muted-foreground" : "px-4 py-4"
        }
      >
        {content}
      </td>
    </tr>
  );

  return (
    <div className="stat-card overflow-hidden p-0">
      <div className="overflow-x-auto overflow-y-auto max-h-[580px]">
        <table className="w-full min-w-[1300px] text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-border bg-white shadow-sm">
              {HEADERS.map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-3 text-sm uppercase whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading
              ? emptyRow(<SkeletonLoader type="table" />, false)
              : rows.length === 0
                ? emptyRow(
                    isFiltered
                      ? "No assignments match the selected filters."
                      : "No employee assignments found.",
                  )
                : rows.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-muted/30">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold text-white"
                            style={{ background: "var(--gradient-primary)" }}
                          >
                            {getInitials(item.employeeName)}
                          </div>
                          <p className="font-medium">{item.employeeName}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {item.alias_name || <Dash />}
                      </td>
                      <td className="px-4 py-3.5">{item.departmentName}</td>
                      <td className="px-4 py-3.5">{item.subDepartmentName}</td>
                      <td className="px-4 py-3.5">{item.roleName}</td>
                      <td className="px-4 py-3.5">
                        {item.manager_name || (
                          <span className="text-xs text-muted-foreground">
                            N/A
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {item.regionNames || <Dash />}
                      </td>
                      <td className="px-4 py-3.5">
                        {item.zoneNames || <Dash />}
                      </td>
                      <td className="px-4 py-3.5 min-w-[260px]">
                        {item.cityNames || <Dash />}
                      </td>
                      <td className="px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              title="Actions"
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-purple-400 text-white hover:bg-purple-600 transition-colors focus:outline-none"
                            >
                              <MoreHorizontal size={18} />
                            </button>
                          </DropdownMenuTrigger>

                          <DropdownMenuContent
                            align="end"
                            className="w-44 p-1 bg-white border border-gray-100 shadow-lg rounded-xl"
                          >
                            <DropdownMenuItem
                              onClick={() => onEdit(item)}
                              className="cursor-pointer rounded-lg py-2 gap-2 focus:bg-blue-50 focus:text-blue-700"
                            >
                              <Pencil size={15} className="text-blue-500" />
                              Edit
                            </DropdownMenuItem>

                            <DropdownMenuItem
                              onClick={() => onDelete(item.id)}
                              disabled={deleteLoading}
                              className="cursor-pointer rounded-lg py-2 gap-2 text-red-600 focus:bg-red-50 focus:text-red-700"
                            >
                              <Trash2 size={15} />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
          </tbody>
        </table>
      </div>

      {footer}
    </div>
  );
}
