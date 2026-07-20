/**
 * departments.js
 *
 * Fixed list of departments used across the app. Managers belong to one of
 * these, and users pick one at registration to be auto-assigned to that
 * department's approved manager.
 *
 * `value` is stored in the backend (uppercase, stable); `label` is displayed.
 * To add a department, add a line here — no backend change required.
 */
export const DEPARTMENTS = [
  { value: "SALES",         label: "Sales" },
  { value: "BUSINESS_UNIT", label: "Business Unit" },
  { value: "MARKETING",     label: "Marketing" },
  { value: "SUPPORT",       label: "Support" },
  { value: "ENGINEERING",   label: "Engineering" },
  { value: "FINANCE",       label: "Finance" },
];

export function departmentLabel(value) {
  const found = DEPARTMENTS.find((d) => d.value === value);
  return found ? found.label : (value || "—");
}
