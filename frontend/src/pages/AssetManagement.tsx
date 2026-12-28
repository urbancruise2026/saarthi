"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchEmployeesThunk } from "@/redux/features/userSlice";
import { fetchDepartments } from "@/redux/features/department/departmentSlice";
import {
  addAsset,
  assignAssetToEmployee,
  changeAssetStatus,
  clearAssetError,
  fetchAssets,
  removeAsset,
  returnAssetFromEmployee,
} from "@/redux/features/Asset Management/AssetManagementSlice";
import type {
  Asset,
  AssetFormData,
  AssetStatus,
  AssignAssetPayload,
} from "@/components/Asset Management/types";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import DepartmentFilter from "@/components/FilterComponent/DepartmentFilter";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import {
  Armchair,
  BarChart3,
  Box,
  CircleCheck,
  Eye,
  FileOutput,
  Laptop,
  Monitor,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Trash2,
  Undo2,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination } from "@/components/Pagination/Pagination";
import AddAssetModal from "@/components/Asset Management/AddAssetModal";
import AssignAssetModal from "@/components/Asset Management/AssignAssetModal";
import AssetDetailsModal from "@/components/Asset Management/AssetDetailsModal";
import HistoryTab from "@/components/Asset Management/HistoryTab";
import MaintenanceTab from "@/components/Asset Management/MaintenanceTab";
import TransferTab from "@/components/Asset Management/TransferTab";
import ReportsTab from "@/components/Asset Management/ReportsTab";

// Baaki slices se sirf itne fields chahiye
interface EmployeeRow {
  id: number | string;
  employeeId?: string;
  status?: string;
  is_active?: number;
  firstName?: string;
  first_name?: string;
  lastName?: string;
  last_name?: string;
  department_id?: number;
  departmentId?: number;
}

interface OtherSlices {
  user?: { employees?: EmployeeRow[] };
}

const STATUS = {
  assigned: { label: "Assigned", cls: "bg-emerald-50 text-emerald-700" },
  available: { label: "Available", cls: "bg-violet-50 text-violet-700" },
  maintenance: { label: "Under Repair", cls: "bg-orange-50 text-orange-600" },
} satisfies Record<AssetStatus, { label: string; cls: string }>;

const TABS = [
  { name: "Asset Register", icon: Box },
  { name: "Assignment History", icon: Users },
  { name: "Maintenance", icon: Wrench },
  { name: "Transfer", icon: FileOutput },
  { name: "Reports", icon: BarChart3 },
];

const HEADERS = [
  "#",
  "Asset Details",
  "Category",
  "Serial No.",
  "Assigned To",
  "Branch",
  "Warehouse",
  "Status",
  "Condition",
  "Purchase Date",
  "Actions",
];

const EMPTY = {
  q: "",
  category: "all",
  status: "all",
  branch: "all",
  department: "all",
  employee: "all",
};
const control =
  "h-10 rounded-xl border-2 border-red-200 bg-white text-sm text-red-700 shadow-sm hover:bg-red-50 hover:border-red-300 hover:text-red-700 focus:ring-2 focus:ring-red-300 focus-visible:ring-red-300";
const primaryBtn = "h-10 rounded-xl bg-red-600 text-white hover:bg-red-700";
const menuItem = "cursor-pointer gap-3 py-2";

// Backend ek request me max 500 deta hai
const FETCH_PARAMS = { limit: 500 };

const iconFor = (category: string) =>
  /laptop/i.test(category)
    ? Laptop
    : /mobile|phone/i.test(category)
      ? Smartphone
      : /chair|furniture/i.test(category)
        ? Armchair
        : /monitor/i.test(category)
          ? Monitor
          : Box;

const showDate = (d: string) => (d ? d.split("-").reverse().join("-") : "—");

const fullName = (e: EmployeeRow) =>
  `${e.firstName || e.first_name || ""} ${e.lastName || e.last_name || ""}`.trim();

const Pill = ({
  cls,
  dot,
  children,
}: {
  cls: string;
  dot?: boolean;
  children: React.ReactNode;
}) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${cls}`}
  >
    {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
    {children}
  </span>
);

export default function AssetManagement() {
  const dispatch = useAppDispatch();

  const {
    list: assets,
    summary,
    loading,
    saving,
    error,
  } = useAppSelector((s) => s.asset);
  const allEmployees = useAppSelector(
    (s) => (s as unknown as OtherSlices).user?.employees,
  );
  const employees = (allEmployees ?? []).filter(
    (e) => e.status === "approved" || e.is_active === 1,
  );

  useEffect(() => {
    dispatch(fetchEmployeesThunk());
    dispatch(fetchDepartments());
    dispatch(fetchAssets(FETCH_PARAMS));
  }, [dispatch]);

  // List load / action ke errors ka toast
  useEffect(() => {
    if (error) toast.error(error, { id: "asset-error" });
  }, [error]);

  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [openModal, setOpenModal] = useState(false);
  const [assignId, setAssignId] = useState<string | null>(null); // null = band
  const [viewing, setViewing] = useState<Asset | null>(null);
  const [notice, setNotice] = useState("");

  const findEmployee = (id: string | null) =>
    id
      ? employees.find((e) => String(e.id) === id || e.employeeId === id)
      : undefined;

  const getEmployeeName = (a: Asset) => {
    if (!a.assignedTo) return "-";
    const emp = findEmployee(a.assignedTo);
    return a.assignedToName || (emp && fullName(emp)) || a.assignedTo;
  };

  const employeeOptions = employees.map((e) => ({
    id: String(e.id),
    name: fullName(e) || `Employee #${e.id}`,
  }));

  // ---- Actions ----
  // Har change ke baad list aur counts dobara fetch hote hain
  const refresh = () => dispatch(fetchAssets(FETCH_PARAMS));

  const handleAddAsset = async (data: AssetFormData) => {
    setNotice("");
    const result = await dispatch(addAsset(data)).unwrap();
    if (result.warning) {
      setNotice(result.warning);
      toast.warning(result.warning);
    } else {
      toast.success(`${result.assetCode} add ho gaya`);
    }
    refresh();
  };

  const handleAssign = async (payload: AssignAssetPayload) => {
    await dispatch(assignAssetToEmployee(payload)).unwrap();
    setAssignId(null);
    toast.success("Asset assign ho gaya");
    refresh();
  };

  // Error slice me store hota hai aur upar banner me dikhta hai
  const handleReturn = async (id: string) => {
    const result = await dispatch(returnAssetFromEmployee({ id }));
    if (returnAssetFromEmployee.fulfilled.match(result)) {
      toast.success("Asset return ho gaya");
      refresh();
    } else {
      toast.error(result.payload ?? "Asset return nahi hua", {
        id: "asset-error",
      });
    }
  };

  const handleStatus = async (
    id: string,
    status: "available" | "maintenance",
  ) => {
    const result = await dispatch(changeAssetStatus({ id, status }));
    if (changeAssetStatus.fulfilled.match(result)) {
      toast.success("Status update ho gaya");
      refresh();
    } else {
      toast.error(result.payload ?? "Status update nahi hua", {
        id: "asset-error",
      });
    }
  };

  const handleDelete = async (a: Asset) => {
    const ok = window.confirm(
      `${a.name} (${a.code}) delete karna hai? Iski history bhi delete hogi.`,
    );
    if (!ok) return;

    const result = await dispatch(removeAsset(a.id));
    if (removeAsset.fulfilled.match(result)) {
      toast.success("Asset delete ho gaya");
      refresh();
    } else {
      toast.error(result.payload ?? "Asset delete nahi hua", {
        id: "asset-error",
      });
    }
  };

  // ---- Filters ----
  // Branch = asset kis office me hai
  const matchBranch = (a: Asset, id: string) => String(a.branchId) === id;

  // Department = jis employee ke paas asset hai uska department
  const matchDepartment = (a: Asset, id: string) => {
    const emp = findEmployee(a.assignedTo);
    return (
      String(a.departmentId ?? emp?.department_id ?? emp?.departmentId) === id
    );
  };

  const matchEmployee = (a: Asset, id: string) => {
    const emp = findEmployee(a.assignedTo);
    return (
      a.assignedTo === id || String(emp?.id) === id || emp?.employeeId === id
    );
  };

  const f = filters; // select karte hi filter lagta hai
  const rows = assets.filter(
    (a) =>
      `${a.name} ${a.code} ${a.serial} ${a.category} ${a.warehouse ?? ""} ${getEmployeeName(a)}`
        .toLowerCase()
        .includes(f.q.trim().toLowerCase()) &&
      (f.category === "all" || a.category === f.category) &&
      (f.status === "all" || a.status === f.status) &&
      (f.branch === "all" || matchBranch(a, f.branch)) &&
      (f.department === "all" || matchDepartment(a, f.department)) &&
      (f.employee === "all" || matchEmployee(a, f.employee)),
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / limit));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * limit;
  const visible = rows.slice(start, start + limit);

  const stats = [
    {
      label: "Total Assets",
      value: summary?.total ?? 0,
      note: "All registered assets",
      icon: Box,
      card: "border-l-red-600",
      color: "text-red-600",
    },
    {
      label: "Assigned Assets",
      value: summary?.assigned ?? 0,
      note: "Currently in use",
      icon: Users,
      card: "border-l-emerald-500",
      color: "text-emerald-600",
    },
    {
      label: "Available Assets",
      value: summary?.available ?? 0,
      note: "Ready to assign",
      icon: CircleCheck,
      card: "border-l-violet-500",
      color: "text-violet-600",
    },
    {
      label: "Under Repair",
      value: summary?.maintenance ?? 0,
      note: "Maintenance required",
      icon: Wrench,
      card: "border-l-orange-400",
      color: "text-orange-500",
    },
  ];

  const update = (changes: Partial<typeof EMPTY>) => {
    setFilters((prev) => ({ ...prev, ...changes }));
    setPage(1);
  };

  const dropdown = (
    key: "category" | "status",
    all: string,
    options: { value: string; label: string }[],
  ) => (
    <Select value={filters[key]} onValueChange={(v) => update({ [key]: v })}>
      <SelectTrigger aria-label={all} className={`${control} w-full sm:w-36`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const unique = (list: (string | undefined)[]) =>
    Array.from(new Set(list.filter(Boolean) as string[])).map((v) => ({
      value: v,
      label: v,
    }));

  return (
    <div className="space-y-5 text-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Asset Management</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading ? "Loading..." : `${rows.length} assets found`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setAssignId("")}
            className={control}
          >
            <Users className="mr-2 h-4 w-4" /> Assign Asset
          </Button>
          <Button onClick={() => setOpenModal(true)} className={primaryBtn}>
            <Plus className="mr-2 h-4 w-4" /> Add Asset
          </Button>
        </div>
      </div>

      {(error || notice) && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <span>{error || notice}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              dispatch(clearAssetError());
              setNotice("");
            }}
          >
            Close
          </Button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon, card, color }) => (
          <div
            key={label}
            className={`flex gap-4 rounded-xl border border-l-4 bg-white p-4 shadow-sm ${card}`}
          >
            <Icon className={`h-10 w-10 ${color}`} />
            <div>
              <p className="text-sm font-medium">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-slate-600">{note}</p>
            </div>
          </div>
        ))}
      </div>

      <Tabs defaultValue={TABS[0].name} className="space-y-3">
        <TabsList className="h-auto max-w-full justify-start gap-2 overflow-x-auto bg-transparent p-0">
          {TABS.map(({ name, icon: Icon }) => (
            <TabsTrigger
              key={name}
              value={name}
              className="gap-2 rounded-xl border-2 border-red-200 bg-white px-4 py-2 text-red-700 data-[state=active]:bg-red-600 data-[state=active]:text-white"
            >
              <Icon className="h-4 w-4" /> {name}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={TABS[0].name} className="space-y-3">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-white p-5 shadow-sm">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-red-400" />
              <Input
                value={filters.q}
                onChange={(e) => update({ q: e.target.value })}
                placeholder="Search by asset name, ID, or employee..."
                className={`${control} pl-9 placeholder:text-red-700`}
              />
            </div>
            {dropdown(
              "category",
              "All Categories",
              unique(assets.map((a) => a.category)),
            )}
            {dropdown(
              "status",
              "All Status",
              Object.entries(STATUS).map(([value, s]) => ({
                value,
                label: s.label,
              })),
            )}
            <BranchFilter
              value={filters.branch}
              // branch badli to purana employee invalid
              onChange={(v: string) => update({ branch: v, employee: "all" })}
              className={control}
            />
            <DepartmentFilter
              value={filters.department}
              onChange={(v: string) =>
                update({ department: v, employee: "all" })
              }
              className={control}
            />
            <EmployeeFilter
              value={filters.employee}
              onChange={(v: string) => update({ employee: v })}
              branchId={filters.branch}
              className={control}
            />
            <Button
              type="button"
              variant="outline"
              className={control}
              onClick={() => update(EMPTY)}
            >
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <Table className="min-w-[1100px]">
              <TableHeader className="bg-white">
                <TableRow>
                  {HEADERS.map((h) => (
                    <TableHead
                      key={h}
                      className="whitespace-nowrap py-3 font-semibold uppercase text-slate-900"
                    >
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={HEADERS.length}
                      className="py-12 text-center text-slate-500"
                    >
                      {loading
                        ? "Loading assets..."
                        : assets.length === 0
                          ? 'No assets added yet. Click "Add Asset" to get started.'
                          : "No assets match your search or filter."}
                    </TableCell>
                  </TableRow>
                )}
                {visible.map((a, i) => {
                  const Icon = iconFor(a.category);
                  return (
                    <TableRow
                      key={a.id}
                      className="[&>td]:py-4 hover:bg-red-50/40"
                    >
                      <TableCell>{start + i + 1}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500 text-white">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="whitespace-nowrap font-semibold">
                              {a.name}
                            </p>
                            <p className="text-xs text-slate-500">{a.code}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Pill
                          cls={
                            /mobile|phone/i.test(a.category)
                              ? "bg-violet-100 text-violet-700"
                              : "bg-red-100 text-red-700"
                          }
                        >
                          {a.category}
                        </Pill>
                      </TableCell>
                      <TableCell>{a.serial || "-"}</TableCell>
                      <TableCell>{getEmployeeName(a)}</TableCell>
                      <TableCell>{a.branch || "-"}</TableCell>
                      <TableCell>{a.warehouse || "-"}</TableCell>
                      <TableCell>
                        <Pill dot cls={STATUS[a.status].cls}>
                          {STATUS[a.status].label}
                        </Pill>
                      </TableCell>
                      <TableCell>
                        {a.condition ? (
                          <Pill
                            cls={
                              a.condition === "Damaged"
                                ? "bg-orange-100 text-orange-700"
                                : "bg-emerald-50 text-emerald-700"
                            }
                          >
                            {a.condition}
                          </Pill>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {showDate(a.purchaseDate)}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label="Actions"
                              disabled={saving}
                              className="h-9 w-9 rounded-lg border-0 bg-red-400 text-white hover:bg-red-600 hover:text-white"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-52 rounded-xl bg-white p-2"
                          >
                            <DropdownMenuItem
                              className={menuItem}
                              onSelect={() => setViewing(a)}
                            >
                              <Eye className="h-4 w-4 text-emerald-600" /> View
                              Details
                            </DropdownMenuItem>
                            {a.status === "available" && (
                              <>
                                <DropdownMenuItem
                                  className={menuItem}
                                  onSelect={() => setAssignId(a.id)}
                                >
                                  <UserPlus className="h-4 w-4 text-blue-600" />
                                  Assign
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className={menuItem}
                                  onSelect={() =>
                                    handleStatus(a.id, "maintenance")
                                  }
                                >
                                  <Wrench className="h-4 w-4 text-orange-500" />
                                  Send to Repair
                                </DropdownMenuItem>
                              </>
                            )}
                            {a.status === "assigned" && (
                              <DropdownMenuItem
                                className={menuItem}
                                onSelect={() => handleReturn(a.id)}
                              >
                                <Undo2 className="h-4 w-4 text-blue-600" />
                                Return
                              </DropdownMenuItem>
                            )}
                            {a.status === "maintenance" && (
                              <DropdownMenuItem
                                className={menuItem}
                                onSelect={() => handleStatus(a.id, "available")}
                              >
                                <CircleCheck className="h-4 w-4 text-emerald-600" />
                                Mark Available
                              </DropdownMenuItem>
                            )}
                            {/* Assigned asset backend delete nahi karta */}
                            {a.status !== "assigned" && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className={`${menuItem} text-red-600 focus:text-red-600`}
                                  onSelect={() => handleDelete(a)}
                                >
                                  <Trash2 className="h-4 w-4" /> Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            total={rows.length}
            limit={limit}
            hasPrevPage={currentPage > 1}
            hasNextPage={currentPage < totalPages}
            onPageChange={setPage}
            onLimitChange={(n: number) => {
              setLimit(n);
              setPage(1);
            }}
          />
        </TabsContent>

        <TabsContent value="Assignment History">
          <HistoryTab />
        </TabsContent>
        <TabsContent value="Maintenance">
          <MaintenanceTab assets={assets} saving={saving} refresh={refresh} />
        </TabsContent>
        <TabsContent value="Transfer">
          <TransferTab assets={assets} saving={saving} refresh={refresh} />
        </TabsContent>
        <TabsContent value="Reports">
          <ReportsTab assets={assets} />
        </TabsContent>
      </Tabs>

      {/* Details */}
      {viewing && (
        <AssetDetailsModal
          asset={viewing}
          assignedName={getEmployeeName(viewing)}
          saving={saving}
          onClose={() => setViewing(null)}
          onAssign={() => {
            setAssignId(viewing.id);
            setViewing(null);
          }}
          onReturn={() => {
            handleReturn(viewing.id);
            setViewing(null);
          }}
          onStatus={(status) => {
            handleStatus(viewing.id, status);
            setViewing(null);
          }}
        />
      )}

      {assignId !== null && (
        <AssignAssetModal
          assets={assets}
          assetId={assignId}
          employees={employeeOptions}
          saving={saving}
          onClose={() => setAssignId(null)}
          onSave={handleAssign}
        />
      )}

      <AddAssetModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSubmit={handleAddAsset}
        saving={saving}
      />
    </div>
  );
}
