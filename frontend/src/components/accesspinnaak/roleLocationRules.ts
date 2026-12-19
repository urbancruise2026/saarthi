import type { LocationVisibility } from "./types";

export const SUBDEPT = {
  TELE_SALES: "tele-sales",
  PRE_SALES: "pre-sales",
} as const;

export const ROLE = {
  CITY_MANAGER: "city manager",
  TEAM_LEADER_SALES: "team leader-sales",
  TRAVEL_ADVISOR: "travel advisor",
  REGIONAL_HEAD_SALES: "regional head-sales",
  PRE_SALES_MANAGER: "pre-sales manager",
  PRE_SALES_TEAM_LEADER: "pre-sales team leader",
  PRE_SALES_EXECUTIVE: "pre-sales executive",
} as const;

// In roles ko same city dobara assign ho sakti hai
const ALLOW_DUPLICATE_CITY_ROLES: string[] = [
  ROLE.TRAVEL_ADVISOR,
  ROLE.PRE_SALES_EXECUTIVE,
];

const norm = (s: string) => (s || "").trim().toLowerCase();

const show = (
  showRegion: boolean,
  showZone: boolean,
  showCity: boolean,
): LocationVisibility => ({ showRegion, showZone, showCity });

const SHOW_ALL = show(true, true, true);

// subDepartment -> role -> kaunse location fields dikhne chahiye
const VISIBILITY_RULES: Record<string, Record<string, LocationVisibility>> = {
  [SUBDEPT.TELE_SALES]: {
    [ROLE.CITY_MANAGER]: show(false, true, false),
    [ROLE.TEAM_LEADER_SALES]: show(false, false, true),
    [ROLE.TRAVEL_ADVISOR]: show(false, false, true),
    [ROLE.REGIONAL_HEAD_SALES]: show(true, false, false),
  },
  [SUBDEPT.PRE_SALES]: {
    [ROLE.PRE_SALES_MANAGER]: show(true, false, false),
    [ROLE.PRE_SALES_TEAM_LEADER]: show(false, true, false),
    [ROLE.PRE_SALES_EXECUTIVE]: show(false, false, true),
  },
};

export function getLocationVisibility(
  subDepartmentName: string,
  roleName: string,
): LocationVisibility {
  return (
    VISIBILITY_RULES[norm(subDepartmentName)]?.[norm(roleName)] ?? SHOW_ALL
  );
}

export const allowsDuplicateCity = (roleName: string) =>
  ALLOW_DUPLICATE_CITY_ROLES.includes(norm(roleName));

// Manager ke location se auto-load sirf in sub departments ke liye hota hai
export const isManagerLocationEligible = (subDeptName: string) => {
  const s = norm(subDeptName);
  return s === SUBDEPT.TELE_SALES || s === SUBDEPT.PRE_SALES;
};

export const normalizeName = norm;
