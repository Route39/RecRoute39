import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Phone, MapPin, Send, Copy, Pencil, Save, Trash2, Loader2, X, User, BadgeCheck,
  Fingerprint, Landmark, ShieldAlert, FileText, Clock, UserPlus, Briefcase,
} from "lucide-react";
import { toast } from "sonner";
import DriverDocs from "@/components/DriverDocs";
import DriverJobLink from "@/components/DriverJobLink";
import {
  BRANCHES, DRIVER_STATUSES, DriverStatus, DOC_LABELS, FIELD_LABELS, errMsg, onboardUrl, waLink,
  SEL, cleanVal, lengthError,
} from "@/components/DriverBits";

const EDIT_FIELDS = Object.keys(FIELD_LABELS);
const DATE_FIELDS = ["dob", "licence_expiry"];
const SECTIONS = [
  { title: "Personal Details", icon: User, color: "text-blue-600 bg-blue-50",
    fields: ["name", "phone", "alt_phone", "dob", "branch", "address"] },
  { title: "Driving Licence", icon: BadgeCheck, color: "text-indigo-600 bg-indigo-50",
    fields: ["licence_no", "licence_expiry", "badge_no"] },
  { title: "ID Proofs", icon: Fingerprint, color: "text-violet-600 bg-violet-50",
    fields: ["aadhaar_no", "pan_no"] },
  { title: "Bank Details", icon: Landmark, color: "text-emerald-600 bg-emerald-50",
    fields: ["bank_name", "bank_account", "ifsc"] },
  { title: "Emergency & Experience", icon: ShieldAlert, color: "text-amber-600 bg-amber-50",
    fields: ["emergency_name", "emergency_relation", "emergency_phone", "experience", "previous_platform", "notes"] },
];
const WIDE = ["address", "notes"];

const fmtDate = (v) => {
  if (!v) return null;
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
};
const fmtDT = (v) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");

function licenceState(exp) {
  if (!exp) return { text: "Not given", cls: "text-slate-400" };
  const days = Math.ceil((new Date(exp) - new Date()) / 86400000);
  if (isNaN(days)) return { text: exp, cls: "text-slate-700" };
  if (days < 0) return { text: `Expired ${fmtDate(exp)}`, cls: "text-red-600" };
  if (days <= 30) return { text: `${fmtDate(exp)} · ${days}d left`, cls: "text-amber-600" };
  return { text: fmtDate(exp), cls: "text-slate-800" };
}

export default function DriverProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [st, setSt] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get(`/drivers/${id}`)
    .then((r) => { setD(r.data); setSt(r.data.status); })
    .catch((e) => { toast.error(errMsg(e)); navigate("/drivers"); }), [id, navigate]);
  useEffect(() => { load(); }, [load]);

  if (!d) return <div className="space-y-4 max-w-6xl"><Skeleton className="h-44 w-full" /><Skeleton className="h-96 w-full" /></div>;

  const startEdit = () => { setForm(Object.fromEntries(EDIT_FIELDS.map((k) => [k, d[k] || ""]))); setEdit(true); };
  const saveEdit = async () => {
    const le = lengthError(form, EDIT_FIELDS);
    if (le) return toast.error(le);
    if (!String(form.name || "").trim()) return toast.error("Name is required");
    setBusy(true);
    try {
      const body = Object.fromEntries(EDIT_FIELDS.map((k) => [k, form[k] === "" ? null : form[k]]));
      const r = await api.put(`/drivers/${id}`, body);
      setD(r.data); setEdit(false); toast.success("Driver updated");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const saveStatus = async () => {
    setBusy(true);
    try {
      const r = await api.put(`/drivers/${id}/status`, { status: st, note: note || null });
      setD(r.data); setNote(""); toast.success("Status updated");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const sendLink = async (copyOnly) => {
    try {
      const r = await api.post(`/drivers/${id}/onboard-link`);
      if (copyOnly) { await navigator.clipboard.writeText(onboardUrl(r.data.token)); toast.success("Onboarding link copied"); }
      else window.open(waLink(r.data.phone, r.data.name, r.data.token), "_blank");
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async () => {
    if (!window.confirm(`Delete driver ${d.name}? This cannot be undone.`)) return;
    try { await api.delete(`/drivers/${id}`); toast.success("Driver deleted"); navigate("/drivers"); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const setF = (k) => (e) => setForm({ ...form, [k]: cleanVal(k, e.target.value) });
  const totalDocs = Object.keys(DOC_LABELS).length;
  const uploaded = Object.keys(d.documents || {}).length;
  const pct = Math.round((uploaded / totalDocs) * 100);
  const lic = licenceState(d.licence_expiry);

  const renderInput = (k) => {
    if (k === "branch") return (
      <select value={form[k]} onChange={setF(k)} className={SEL}><option value="">Select</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
    );
    if (k === "experience") return (
      <select value={form[k]} onChange={setF(k)} className={SEL}><option value="">Select</option><option>Fresher</option><option>Experienced</option></select>
    );
    return <Input type={DATE_FIELDS.includes(k) ? "date" : "text"} value={form[k]} onChange={setF(k)} />;
  };
  const renderValue = (k) => {
    const v = DATE_FIELDS.includes(k) ? fmtDate(d[k]) : d[k];
    return v ? <span className="text-slate-900">{v}</span> : <span className="text-slate-300">Not given</span>;
  };

  return (
    <div className="space-y-5 max-w-6xl">
      <button onClick={() => navigate("/drivers")} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" />Back to Drivers
      </button>

      {/* ---------- Header ---------- */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="h-20 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500" />
        <div className="px-6 pb-5">
          <div className="flex flex-wrap items-end gap-4 -mt-9">
            <div className="rounded-full ring-4 ring-white bg-white">
              <InitialsAvatar name={d.name} size="lg" className="!w-[72px] !h-[72px] !text-2xl" />
            </div>
            <div className="flex-1 min-w-[220px] pt-10">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold text-slate-900">{d.name}</h1>
                <DriverStatus status={d.status} />
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                <Chip icon={Phone}>{d.phone}</Chip>
                {d.branch && <Chip icon={MapPin}>{d.branch}</Chip>}
                {d.experience && <Chip icon={Briefcase}>{d.experience}</Chip>}
              </div>
            </div>
            {canEdit && (
              <div className="flex flex-wrap gap-2 pt-10">
                <Button onClick={() => sendLink(false)} className="bg-emerald-600 hover:bg-emerald-700"><Send className="w-4 h-4 mr-1.5" />Send Onboarding</Button>
                <Button variant="outline" onClick={() => sendLink(true)}><Copy className="w-4 h-4 mr-1.5" />Copy Link</Button>
                <Button variant="outline" onClick={del} className="text-red-600 hover:text-red-700 hover:bg-red-50" title="Delete driver"><Trash2 className="w-4 h-4" /></Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
            <Stat label="Documents" icon={FileText}>
              <div className="text-sm font-semibold text-slate-900">{uploaded} / {totalDocs} uploaded</div>
              <div className="h-1.5 bg-slate-100 rounded-full mt-1.5"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
            </Stat>
            <Stat label="Licence Expiry" icon={BadgeCheck}><div className={`text-sm font-semibold ${lic.cls}`}>{lic.text}</div></Stat>
            <Stat label="Form Submitted" icon={Clock}><div className="text-sm font-semibold text-slate-900">{d.onboard_submitted_at ? fmtDT(d.onboard_submitted_at) : "Not yet"}</div></Stat>
            <Stat label="Added By" icon={UserPlus}><div className="text-sm font-semibold text-slate-900 truncate">{d.created_by_name || "—"}</div><div className="text-xs text-slate-500">{fmtDT(d.created_at)}</div></Stat>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* ---------- Details ---------- */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Driver Details</h2>
            {canEdit && !edit && <Button size="sm" variant="outline" onClick={startEdit}><Pencil className="w-4 h-4 mr-1.5" />Edit Details</Button>}
            {edit && (
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEdit(false)}><X className="w-4 h-4 mr-1" />Cancel</Button>
                <Button size="sm" onClick={saveEdit} disabled={busy}>{busy ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}Save</Button>
              </div>
            )}
          </div>

          {SECTIONS.map((sec) => (
            <div key={sec.title} className={`bg-white rounded-xl border p-5 shadow-sm ${edit ? "border-blue-200" : "border-slate-200"}`}>
              <div className="flex items-center gap-2.5 mb-4">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${sec.color}`}><sec.icon className="w-4 h-4" /></span>
                <h3 className="font-semibold text-slate-800">{sec.title}</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
                {sec.fields.map((k) => (
                  <div key={k} className={WIDE.includes(k) ? "sm:col-span-2" : ""}>
                    <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400 mb-1">{FIELD_LABELS[k]}</div>
                    <div className="text-sm break-words">{edit ? renderInput(k) : renderValue(k)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* ---------- Sidebar ---------- */}
        <div className="space-y-4 lg:sticky lg:top-4">
          {canEdit && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="font-semibold text-slate-900">Update Status</h2>
              <select value={st} onChange={(e) => setSt(e.target.value)} className={SEL}>{DRIVER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" />
              <Button className="w-full" onClick={saveStatus} disabled={busy || st === d.status}>Update Status</Button>
            </div>
          )}
          {canEdit && <DriverJobLink driver={d} onChange={setD} />}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900 mb-4">Status History</h2>
            <ol className="relative border-l-2 border-slate-100 ml-1.5 space-y-4">
              {[...(d.status_history || [])].reverse().map((h, i) => (
                <li key={i} className="pl-5 relative">
                  <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-4 ring-white ${i === 0 ? "bg-blue-600" : "bg-slate-300"}`} />
                  <div className={`text-sm font-medium ${i === 0 ? "text-slate-900" : "text-slate-600"}`}>{h.status}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{fmtDT(h.at)}{h.by && ` · ${h.by}`}</div>
                  {h.note && <div className="text-xs text-slate-600 mt-1 bg-slate-50 rounded-md px-2 py-1">{h.note}</div>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* ---------- Documents ---------- */}
      <DriverDocs driver={d} canEdit={canEdit} onChange={setD} />
    </div>
  );
}

function Chip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700">
      <Icon className="w-3.5 h-3.5 text-slate-500" />{children}
    </span>
  );
}

function Stat({ label, icon: Icon, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1"><Icon className="w-3.5 h-3.5" />{label}</div>
      {children}
    </div>
  );
}
