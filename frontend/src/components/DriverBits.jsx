export const BRANCHES = [...(process.env.REACT_APP_BRANCHES || "Tirupur,Bangalore,Coimbatore,Chennai").split(",").map((s) => s.trim()), "Other"];
export const DRIVER_STATUSES = ["New", "Onboarding Sent", "Documents Submitted", "Verified", "Active", "Rejected", "Relieved"];
const COLORS = {
  "New": "bg-slate-100 text-slate-700",
  "Onboarding Sent": "bg-amber-100 text-amber-800",
  "Documents Submitted": "bg-blue-100 text-blue-800",
  "Verified": "bg-indigo-100 text-indigo-800",
  "Active": "bg-emerald-100 text-emerald-800",
  "Rejected": "bg-red-100 text-red-700",
  "Relieved": "bg-zinc-200 text-zinc-700",
};
export function DriverStatus({ status }) {
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${COLORS[status] || COLORS.New}`}>{status || "New"}</span>;
}
export const DOC_LABELS = {
  photo: "Driver Photo", licence_front: "Driving Licence (Front)", licence_back: "Driving Licence (Back)",
  badge: "Badge", aadhaar_front: "Aadhaar / National ID (Front)", aadhaar_back: "Aadhaar / National ID (Back)", pan: "PAN / Tax ID",
  passbook: "Bank Passbook / Statement", police_verification: "Police Verification",
};
export const FIELD_LABELS = {
  name: "Name", phone: "Mobile", alt_phone: "Alternate Mobile", branch: "Branch", address: "Address",
  dob: "Date of Birth", licence_no: "Licence No", licence_expiry: "Licence Expiry", badge_no: "Badge No",
  aadhaar_no: "Aadhaar / National ID No", pan_no: "PAN / Tax ID No", bank_name: "Bank Name", bank_account: "Account No",
  ifsc: "IFSC / SWIFT / IBAN", emergency_name: "Emergency Contact", emergency_relation: "Relation",
  emergency_phone: "Emergency Mobile", experience: "Experience", previous_platform: "Previous Platform", notes: "Notes",
};
export const SEL = "h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm";
export function Field({ label, children }) {
  return <label className="block"><span className="block text-xs font-medium text-slate-600 mb-1">{label}</span>{children}</label>;
}
export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (d?.message) return d.missing ? `${d.message}: ${d.missing.map((m) => DOC_LABELS[m] || m).join(", ")}` : d.message;
  return "Something went wrong";
};
export const onboardUrl = (token) => `${window.location.origin}/driver-onboard/${token}`;
export const waLink = (phone, name, token) =>
  `https://wa.me/91${phone}?text=${encodeURIComponent(`Hi ${name}, welcome to Route39! Please complete your driver onboarding here: ${onboardUrl(token)}`)}`;
export const DOC_URL = (did, type) => `${process.env.REACT_APP_BACKEND_URL}/api/drivers/${did}/doc/${type}`;

export const DIGIT_LIMITS = {};
export const cleanVal = (k, v) => (DIGIT_LIMITS[k] ? String(v || "").replace(/\D/g, "").slice(0, DIGIT_LIMITS[k]) : v);
export const lengthError = (obj, keys) => {
  for (const k of keys) {
    const n = DIGIT_LIMITS[k];
    if (n && obj[k] && String(obj[k]).length !== n) return `${FIELD_LABELS[k]} must be exactly ${n} digits`;
  }
  return null;
};
