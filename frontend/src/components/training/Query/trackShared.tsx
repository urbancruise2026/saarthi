// Shared types + helpers (parent aur saare section components yahi use karte hain)

export type Id = string | number;

export type BatchEmployee = { id: Id; name: string };

export type ReviewRow = {
  id: Id;
  day: number | string;
  employeeId?: Id;
  userId?: Id;
  employeeCode?: string;
  employeeName?: string;
  moduleName?: string;
  understood?: string;
  learned?: string;
  suggestions?: string;
  assistance?: string;
  assistanceDetails?: string;
  completedAt: string;
};

export type EmployeeRow = {
  key: string;
  emp: BatchEmployee;
  info: Partial<ReviewRow>;
  reviews: ReviewRow[];
};

export const TOTAL_DAYS = 8;

export const formatDate = (d?: string) => {
  if (!d) return "-";
  const date = new Date(d);
  return isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export const norm = (s?: string) =>
  String(s ?? "")
    .trim()
    .toLowerCase();

const AVATAR_COLORS = [
  "bg-emerald-700",
  "bg-blue-600",
  "bg-purple-600",
  "bg-teal-600",
  "bg-orange-500",
  "bg-rose-600",
];

export const initials = (name?: string) =>
  (name ?? "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export const avatarColor = (name?: string) => {
  const n = (name ?? "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[n % AVATAR_COLORS.length];
};

export const understoodStyle = (v?: string) =>
  v === "yes"
    ? "bg-green-100 text-green-700"
    : v === "partially"
      ? "bg-orange-100 text-orange-600"
      : "bg-red-100 text-red-600";

export const subLabel = (s?: string) =>
  s === "presales" ? "Pre-Sales" : "Tele-Sales";
