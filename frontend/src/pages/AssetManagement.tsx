"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchEmployeesThunk } from "@/redux/features/userSlice";
import { fetchDepartments } from "@/redux/features/department/departmentSlice";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import DepartmentFilter from "@/components/FilterComponent/DepartmentFilter";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import {
  Armchair,
  BarChart3,
  Box,
  CircleCheck,
  FileOutput,
  Filter,
  Laptop,
  Monitor,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Users,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import type { Asset, AssetStatus, AssetFormData } from "@/types";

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
  const { departments = [] } = useAppSelector((s: any) => s.department || {});

  useEffect(() => {
    dispatch(fetchEmployeesThunk());
    dispatch(fetchDepartments());
  }, [dispatch]);

  const employees = useAppSelector((s: any) =>
    (s.employees?.employees || s.user?.employees || []).filter(
      (e: any) => e.status === "approved" || e.is_active === 1,
    ),
  );

  const [assets, setAssets] = useState<Asset[]>([]);
  const [draft, setDraft] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [openModal, setOpenModal] = useState(false);
  const [assignId, setAssignId] = useState<string | null>(null); // null = band
  const [viewing, setViewing] = useState<Asset | null>(null);

  const findEmployee = (id: string | null) =>
    id
      ? employees.find(
          (e: any) => e.id?.toString() === id || e.employeeId === id,
        )
      : undefined;

  const getEmployeeName = (id: string | null) => {
    if (!id) return "-";
    const emp = findEmployee(id);
    if (!emp) return id;
    return (
      `${emp.firstName || emp.first_name || ""} ${emp.lastName || emp.last_name || ""}`.trim() ||
      id
    );
  };

  const employeeOptions = employees.map((e: any) => ({
    id: e.id?.toString() || e.employeeId,
    name:
      `${e.firstName || e.first_name || ""} ${e.lastName || e.last_name || ""}`.trim() ||
      `Employee #${e.id}`,
  }));

  const handleAddAsset = (data: AssetFormData) => {
    const extra = data as AssetFormData & {
      branch?: string;
      condition?: string;
    };
    setAssets((prev) => [
      ...prev,
      {
        id: `AST-${String(prev.length + 1).padStart(4, "0")}`,
        name: data.name,
        category: data.category,
        serial: data.serial,
        status: data.status,
        assignedTo: data.status === "assigned" ? data.assignedTo || null : null,
        purchaseDate: data.purchaseDate,
        value: Number(data.value) || 0,
        seller: data.seller,
        invoiceNo: data.invoiceNo,
        department: data.department,
        warrantyTill: data.warrantyTill,
        remarks: data.remarks,
        branch: extra.branch,
        condition: extra.condition,
      },
    ]);
  };

  // Branch/department asset se, warna assigned employee se match hota hai
  const matchBranch = (a: Asset, id: string) => {
    const emp = findEmployee(a.assignedTo);
    return (
      String(a.branch) === id || String(emp?.branch_id ?? emp?.branchId) === id
    );
  };

  const matchDepartment = (a: Asset, id: string) => {
    const emp = findEmployee(a.assignedTo);
    const dept = departments.find((d: any) => String(d.id) === id);
    const name = dept?.department_name || dept?.name;
    return (
      a.department === id ||
      (!!name && a.department === name) ||
      String(emp?.department_id ?? emp?.departmentId) === id
    );
  };

  const matchEmployee = (a: Asset, id: string) => {
    const emp = findEmployee(a.assignedTo);
    return a.assignedTo === id || String(emp?.id) === id;
  };

  const rows = assets.filter((a) => {
    const f = applied;
    return (
      `${a.name} ${a.id} ${a.serial} ${a.category} ${getEmployeeName(a.assignedTo)}`
        .toLowerCase()
        .includes(f.q.trim().toLowerCase()) &&
      (f.category === "all" || a.category === f.category) &&
      (f.status === "all" || a.status === f.status) &&
      (f.branch === "all" || matchBranch(a, f.branch)) &&
      (f.department === "all" || matchDepartment(a, f.department)) &&
      (f.employee === "all" || matchEmployee(a, f.employee))
    );
  });
  const totalPages = Math.max(1, Math.ceil(rows.length / limit));
  const start = (page - 1) * limit;
  const visible = rows.slice(start, start + limit);

  const count = (s: AssetStatus) => assets.filter((a) => a.status === s).length;
  const stats = [
    {
      label: "Total Assets",
      value: assets.length,
      note: "All registered assets",
      icon: Box,
      card: "border-l-red-600",
      color: "text-red-600",
    },
    {
      label: "Assigned Assets",
      value: count("assigned"),
      note: "Currently in use",
      icon: Users,
      card: "border-l-emerald-500",
      color: "text-emerald-600",
    },
    {
      label: "Available Assets",
      value: count("available"),
      note: "Ready to assign",
      icon: CircleCheck,
      card: "border-l-violet-500",
      color: "text-violet-600",
    },
    {
      label: "Under Repair",
      value: count("maintenance"),
      note: "Maintenance required",
      icon: Wrench,
      card: "border-l-orange-400",
      color: "text-orange-500",
    },
  ];

  const set = (key: keyof typeof EMPTY, value: string) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const dropdown = (
    key: "category" | "status",
    all: string,
    options: { value: string; label: string }[],
  ) => (
    <Select value={draft[key]} onValueChange={(v) => set(key, v)}>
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
            {rows.length} assets found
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setApplied(draft);
              setPage(1);
            }}
            className="flex flex-wrap items-center gap-3 rounded-2xl border bg-white p-5 shadow-sm"
          >
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-red-400" />
              <Input
                value={draft.q}
                onChange={(e) => set("q", e.target.value)}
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
              value={draft.branch}
              // branch badli to purana employee invalid
              onChange={(v: string) =>
                setDraft((d) => ({ ...d, branch: v, employee: "all" }))
              }
              className={control}
            />
            <DepartmentFilter
              value={draft.department}
              onChange={(v: string) => set("department", v)}
              className={control}
            />
            <EmployeeFilter
              value={draft.employee}
              onChange={(v: string) => set("employee", v)}
              branchId={draft.branch}
              className={control}
            />
            <Button
              type="button"
              variant="outline"
              className={control}
              onClick={() => {
                setDraft(EMPTY);
                setApplied(EMPTY);
                setPage(1);
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button type="submit" className={primaryBtn}>
              <Filter className="mr-2 h-4 w-4" /> Filter
            </Button>
          </form>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <Table className="min-w-[1000px]">
              <TableHeader className="bg-white">
                <TableRow>
                  {[
                    "#",
                    "Asset Details",
                    "Category",
                    "Serial No.",
                    "Assigned To",
                    "Branch",
                    "Status",
                    "Condition",
                    "Purchase Date",
                    "Actions",
                  ].map((h) => (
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
                      colSpan={10}
                      className="py-12 text-center text-slate-500"
                    >
                      {assets.length === 0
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
                            <p className="text-xs text-slate-500">{a.id}</p>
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
                      <TableCell>{getEmployeeName(a.assignedTo)}</TableCell>
                      <TableCell>{a.branch || "-"}</TableCell>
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
                              className="h-9 w-9 rounded-lg border-0 bg-red-400 text-white hover:bg-red-600 hover:text-white"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white">
                            {a.status === "available" && (
                              <DropdownMenuItem
                                onSelect={() => setAssignId(a.id)}
                              >
                                Assign
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onSelect={() => setViewing(a)}>
                              View details
                            </DropdownMenuItem>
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
            currentPage={page}
            totalPages={totalPages}
            total={rows.length}
            limit={limit}
            hasPrevPage={page > 1}
            hasNextPage={page < totalPages}
            onPageChange={setPage}
            onLimitChange={(n: number) => {
              setLimit(n);
              setPage(1);
            }}
          />
        </TabsContent>

        {TABS.slice(1).map(({ name }) => (
          <TabsContent
            key={name}
            value={name}
            className="rounded-xl border bg-white p-10 text-center text-slate-500"
          >
            {name} abhi banana baaki hai.
          </TabsContent>
        ))}
      </Tabs>

      {/* Details */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent aria-describedby={undefined} className="bg-white">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["Department", viewing.department],
                [
                  "Value",
                  viewing.value
                    ? `₹${viewing.value.toLocaleString("en-IN")}`
                    : "",
                ],
                ["Seller", viewing.seller],
                ["Invoice No.", viewing.invoiceNo],
                ["Warranty till", showDate(viewing.warrantyTill)],
                ["Remarks", viewing.remarks],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>

      {assignId !== null && (
        <AssignAssetModal
          assets={assets}
          assetId={assignId}
          employees={employeeOptions}
          onClose={() => setAssignId(null)}
          onSave={(asset) => {
            setAssets((list) =>
              list.map((x) => (x.id === asset.id ? asset : x)),
            );
            setAssignId(null);
          }}
        />
      )}

      <AddAssetModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSubmit={handleAddAsset}
        employees={employeeOptions}
      />
    </div>
  );
}
