import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Building2,
  Check,
  ChevronDown,
  Layers,
  Search,
  Users,
  X,
} from "lucide-react";
// apne path ke hisaab se badal lena
import {
  fetchBatchStaff,
  fetchBatches,
  fetchBatchEmployees,
  createBatch,
  updateBatch,
  clearBatchError,
} from "@/redux/features/TrainingBatch/TrainingBatchSlice";
import type { Batch } from "@/redux/features/TrainingBatch/TrainingBatchApi";
import type { Department, SubDepartment } from "./types";

export type BatchEmployee = {
  id: string | number;
  name: string;
};

type Mode = "create" | "update";

type Props = {
  open?: boolean;
  department: Department;
  subDepartment: SubDepartment;
  initialMode?: Mode;
  onClose: () => void;
  onCreated?: () => void; // batch ban jaane ke baad (optional)
  onUpdated?: () => void; // batch update hone ke baad (optional)
};

const EMPTY: BatchEmployee[] = [];
const EMPTY_BATCHES: Batch[] = [];

const selectClass =
  "h-10 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-sm font-semibold text-slate-800 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100";

export default function BatchIdEmployee({
  open = true,
  department: defaultDepartment,
  subDepartment: defaultSubDepartment,
  initialMode = "create",
  onClose,
  onCreated,
  onUpdated,
}: Props) {
  const dispatch = useDispatch<any>();

  // store me key: trainingBatch  (reducer register na ho to bhi page crash nahi hoga)
  const batchState = useSelector((state: any) => state?.trainingBatch);
  const staffOptions: BatchEmployee[] = Array.isArray(batchState?.staffOptions)
    ? batchState.staffOptions
    : EMPTY;
  const batches: Batch[] = Array.isArray(batchState?.batches)
    ? batchState.batches
    : EMPTY_BATCHES;
  const loadingStaff: boolean = batchState?.loadingStaff ?? false;
  const creating: boolean = batchState?.creating ?? false;
  const updating: boolean = batchState?.updating ?? false;

  const [mode, setMode] = useState<Mode>(initialMode);
  const [department, setDepartment] = useState<Department>(defaultDepartment);
  const [subDepartment, setSubDepartment] =
    useState<SubDepartment>(defaultSubDepartment);
  const [batchName, setBatchName] = useState("");
  const [selected, setSelected] = useState<BatchEmployee[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState(""); // update tab: kaunsa batch (id as string)
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isUpdate = mode === "update";
  const saving = isUpdate ? updating : creating;
  // update tab me batch select hone se pehle form disabled rahega
  const formLocked = isUpdate && !selectedBatchId;

  const resetForm = () => {
    setDepartment(defaultDepartment);
    setSubDepartment(defaultSubDepartment);
    setBatchName("");
    setSelected([]);
    setSelectedBatchId("");
    setSearch("");
    setDropdownOpen(false);
  };

  // modal khulte hi: staff + batches load, form reset
  useEffect(() => {
    if (!open) return;
    setError("");
    setMode(initialMode);
    resetForm();
    dispatch(clearBatchError());

    dispatch(fetchBatchStaff())
      .unwrap()
      .catch((e: any) =>
        setError(
          typeof e === "string" ? e : e?.message || "Staff load nahi hua.",
        ),
      );

    dispatch(fetchBatches())
      .unwrap()
      .catch((e: any) =>
        setError(
          typeof e === "string" ? e : e?.message || "Batches load nahi hue.",
        ),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dispatch]);

  // dropdown ke bahar click karne par band
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered: BatchEmployee[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffOptions;
    return staffOptions.filter((o) =>
      String(o?.name ?? "")
        .toLowerCase()
        .includes(q),
    );
  }, [search, staffOptions]);

  if (!open) return null;

  const isSelected = (id: string | number) => selected.some((s) => s.id === id);

  const toggleEmployee = (emp: BatchEmployee) =>
    setSelected((prev) =>
      prev.some((s) => s.id === emp.id)
        ? prev.filter((s) => s.id !== emp.id)
        : [...prev, emp],
    );

  const removeEmployee = (id: string | number) =>
    setSelected((prev) => prev.filter((e) => e.id !== id));

  // tab switch
  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setError("");
    resetForm();
  };

  // update tab: batch select hote hi uski values + employees form me bharo
  const handleSelectBatch = async (value: string) => {
    setSelectedBatchId(value);
    setError("");

    if (!value) {
      resetForm();
      return;
    }

    const b = batches.find((x) => String(x.id) === value);
    if (!b) return;

    setDepartment(b.department as Department);
    setSubDepartment(b.subDepartment as SubDepartment);
    setBatchName(b.batchName);
    setSelected([]);

    try {
      setLoadingEmployees(true);
      const list = await dispatch(fetchBatchEmployees(b.id)).unwrap();
      setSelected(list);
    } catch (e: any) {
      setError(
        typeof e === "string" ? e : e?.message || "Employees load nahi hue.",
      );
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleSubmit = async () => {
    if (isUpdate && !selectedBatchId) return setError("Batch select karo.");
    if (!department) return setError("Department select karo.");
    if (!subDepartment) return setError("Sub Department select karo.");
    if (!batchName.trim()) return setError("Batch Name daalo.");
    if (selected.length === 0)
      return setError("Kam se kam ek employee select karo.");

    const payload = {
      department,
      subDepartment,
      batchName: batchName.trim(),
      staffIds: selected.map((e) => e.id),
    };

    try {
      setError("");

      if (isUpdate) {
        await dispatch(
          updateBatch({ id: Number(selectedBatchId), payload }),
        ).unwrap();
        onUpdated?.();
      } else {
        await dispatch(createBatch(payload)).unwrap();
        onCreated?.();
      }

      onClose();
    } catch (e: any) {
      // unwrap() rejectWithValue ka string deta hai
      setError(
        typeof e === "string"
          ? e
          : e?.message ||
              (isUpdate
                ? "Batch update nahi ho paya, dobara try karo."
                : "Batch create nahi ho paya, dobara try karo."),
      );
    }
  };

  const tabClass = (active: boolean) =>
    `flex-1 rounded-lg px-4 py-2 text-sm font-bold transition ${
      active
        ? "bg-white text-indigo-700 shadow-sm"
        : "text-slate-500 hover:text-slate-700"
    }`;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-md flex-col rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100">
              <Layers size={20} className="text-indigo-700" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isUpdate ? "Update Batch" : "Create Batch"}
              </h2>
              <p className="text-xs text-slate-500">
                {isUpdate
                  ? "Batch select karo, fir details ya employees badlo"
                  : "Batch ID apne aap banega (UC-Batch-01, 02...)"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        {/* TABS */}
        <div className="px-5 pt-4">
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchMode("create")}
              className={tabClass(mode === "create")}
            >
              Create Batch
            </button>
            <button
              type="button"
              onClick={() => switchMode("update")}
              className={tabClass(mode === "update")}
            >
              Update Batch
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* SELECT BATCH (sirf update tab me) */}
          {isUpdate && (
            <div>
              <label className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-800">
                <Layers size={16} className="text-indigo-700" />
                Select Batch
              </label>
              <div className="relative">
                <select
                  value={selectedBatchId}
                  onChange={(e) => handleSelectBatch(e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select Batch</option>
                  {batches.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.batchId}
                      {b.batchName ? ` (${b.batchName})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-2.5 top-3 text-slate-500"
                />
              </div>
            </div>
          )}

          {/* DEPARTMENT */}
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Building2 size={16} className="text-indigo-700" />
              Department
            </label>
            <div className="relative">
              <select
                value={department}
                disabled={formLocked}
                onChange={(e) => {
                  setDepartment(e.target.value as Department);
                  setSubDepartment("");
                }}
                className={selectClass}
              >
                <option value="">Select Department</option>
                <option value="sales">Sales</option>
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-2.5 top-3 text-slate-500"
              />
            </div>
          </div>

          {/* SUB DEPARTMENT */}
          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Users size={16} className="text-indigo-700" />
              Sub Department
            </label>
            <div className="relative">
              <select
                value={subDepartment}
                disabled={!department || formLocked}
                onChange={(e) =>
                  setSubDepartment(e.target.value as SubDepartment)
                }
                className={selectClass}
              >
                <option value="">Select Sub Department</option>
                {department === "sales" && (
                  <>
                    <option value="presales">Pre-Sales</option>
                    <option value="telesales">Tele-Sales</option>
                  </>
                )}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-2.5 top-3 text-slate-500"
              />
            </div>
          </div>

          {/* BATCH NAME */}
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-800">
              Batch Name
            </label>
            <input
              value={batchName}
              disabled={formLocked}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="e.g. January Pre-Sales Batch"
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </div>

          {/* EMPLOYEES DROPDOWN (uc_staff_profile) */}
          <div ref={dropdownRef}>
            <label className="mb-1 block text-sm font-bold text-slate-800">
              Employees ({selected.length})
            </label>

            <div className="relative">
              <button
                type="button"
                disabled={formLocked}
                onClick={() => setDropdownOpen((v) => !v)}
                className="flex h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                <span
                  className={
                    selected.length ? "font-semibold" : "text-slate-500"
                  }
                >
                  {loadingStaff || loadingEmployees
                    ? "Load ho raha hai..."
                    : selected.length
                      ? `${selected.length} employee selected`
                      : "Select Employees"}
                </span>
                <ChevronDown size={14} className="text-slate-500" />
              </button>

              {dropdownOpen && !formLocked && (
                <div className="absolute left-0 right-0 top-11 z-10 rounded-lg border border-slate-200 bg-white shadow-lg">
                  <div className="relative border-b border-slate-100 p-2">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-4 top-[18px] text-slate-400"
                    />
                    <input
                      autoFocus
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search karo..."
                      className="h-9 w-full rounded-md border border-slate-200 pl-8 pr-3 text-sm outline-none focus:border-indigo-600"
                    />
                  </div>

                  <ul className="max-h-48 overflow-y-auto py-1">
                    {filtered.length === 0 && (
                      <li className="px-3 py-2 text-sm text-slate-500">
                        Koi employee nahi mila.
                      </li>
                    )}
                    {filtered.map((o) => {
                      const checked = isSelected(o.id);
                      return (
                        <li key={o.id}>
                          <button
                            type="button"
                            onClick={() => toggleEmployee(o)}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-slate-800 hover:bg-indigo-50"
                          >
                            {o.name || `Employee #${o.id}`}
                            {checked && (
                              <Check size={14} className="text-indigo-700" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            {selected.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {selected.map((emp) => (
                  <span
                    key={emp.id}
                    className="flex items-center gap-1.5 rounded-full bg-indigo-100 py-1 pl-3 pr-1.5 text-xs font-bold text-indigo-800"
                  >
                    {emp.name || `Employee #${emp.id}`}
                    <button
                      type="button"
                      onClick={() => removeEmployee(emp.id)}
                      className="rounded-full p-0.5 transition hover:bg-indigo-200"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || loadingEmployees || formLocked}
            className="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving
              ? isUpdate
                ? "Updating..."
                : "Creating..."
              : isUpdate
                ? "Update Batch"
                : "Create Batch"}
          </button>
        </div>
      </div>
    </div>
  );
}
