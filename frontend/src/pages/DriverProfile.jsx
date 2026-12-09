import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api, timeAgo, copyText } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  ArrowLeft, Phone, MapPin, Send, Copy, Pencil, Save, Trash2, Loader2, X, User, BadgeCheck,
  Fingerprint, Landmark, ShieldAlert, FileText, Clock, CalendarPlus, Briefcase, LogOut, RotateCcw,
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
  { title: "Personal Details", icon: User, color: "text-blue-600 bg-blue-50", fields: ["name", "phone", "alt_phone", "dob", "branch", "address"] },
  { title: "Driving Licence", icon: BadgeCheck, color: "text-indigo-600 bg-indigo-50", fields: ["licence_no", "licence_expiry", "badge_no"] },
  { title: "ID Proofs", icon: Fingerprint, color: "text-violet-600 bg-violet-50", fields: ["aadhaar_no", "pan_no"] },
  { title: "Bank Details", icon: Landmark, color: "text-emerald-600 bg-emerald-50", fields: ["bank_name", "bank_account", "ifsc"] },
  { title: "Emergency & Experience", icon: ShieldAlert, color: "text-amber-600 bg-amber-50", fields: ["emergency_name", "emergency_relation", "emergency_phone", "experience", "previous_platform", "notes"] },
];
const WIDE = ["address", "notes"];
const RELIEVE_REASONS = ["Resigned", "Terminated", "Absconded", "Contract Ended", "Medical", "Other"];

const fmtDate = (v) => { if (!v) return null; const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : v; };
const fmtDT = (v) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");
const today = () => new Date().toISOString().slice(0, 10);

function licenceState(exp) {
  if (!exp) return { text: "Not given", cls: "text-slate-400" };
  const [y, m, dd] = String(exp).slice(0, 10).split("-").map(Number);
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const days = Math.round((new Date(y, (m || 1) - 1, dd || 1) - t0) / 86400000);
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
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [relieveOpen, setRelieveOpen] = useState(false);
  const [rejoinOpen, setRejoinOpen] = useState(false);
  const [rel, setRel] = useState({ relieved_on: today(), reason: "", remarks: "" });
  const [rejoinNote, setRejoinNote] = useState("");

  const load = useCallback(() => api.get(`/drivers/${id}`)
    .then((r) => { setD(r.data); setSt(r.data.status); })
    .catch((e) => { toast.error(errMsg(e)); navigate("/drivers"); }), [id, navigate]);
  useEffect(() => { load(); }, [load]);

  if (!d) return (
    <div className="space-y-5"><Skeleton className="h-8 w-24 rounded-lg" /><Skeleton className="h-40 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>
  );

  const relieved = d.status === "Relieved";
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
      if (copyOnly) { await copyText(onboardUrl(r.data.token)); toast.success("Onboarding link copied"); }
      else window.open(waLink(r.data.phone, r.data.name, r.data.token), "_blank");
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async () => {
    setBusy(true);
    try { await api.delete(`/drivers/${id}`); toast.success("Driver deleted"); navigate("/drivers"); }
    catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };
  const doRelieve = async () => {
    if (!rel.relieved_on) return toast.error("Select relieving date");
    if (!rel.reason) return toast.error("Select a reason");
    setBusy(true);
    try {
      const r = await api.put(`/drivers/${id}/relieve`, { relieved_on: rel.relieved_on, reason: rel.reason, remarks: rel.remarks.trim() || null });
      setD(r.data); setSt(r.data.status); setRelieveOpen(false); toast.success(`${d.name} marked as relieved`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const doRejoin = async () => {
    setBusy(true);
    try {
      const r = await api.put(`/drivers/${id}/status`, { status: "Active", note: `Rejoined${rejoinNote.trim() ? ` - ${rejoinNote.trim()}` : ""}` });
      setD(r.data); setSt(r.data.status); setRejoinOpen(false); setRejoinNote(""); toast.success(`${d.name} rejoined as Active`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const setF = (k) => (e) => setForm({ ...form, [k]: cleanVal(k, e.target.value) });
  const totalDocs = Object.keys(DOC_LABELS).length;
  const uploaded = Object.keys(d.documents || {}).length;
  const pct = Math.round((uploaded / totalDocs) * 100);
  const lic = licenceState(d.licence_expiry);
  const statusOptions = DRIVER_STATUSES.filter((s) => s !== "Relieved" || relieved);

  const renderInput = (k) => {
    if (k === "branch") return <select value={form[k]} onChange={setF(k)} className={SEL}><option value="">Select</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>;
    if (k === "experience") return <select value={form[k]} onChange={setF(k)} className={SEL}><option value="">Select</option><option>Fresher</option><option>Experienced</option></select>;
    return <Input type={DATE_FIELDS.includes(k) ? "date" : "text"} value={form[k]} onChange={setF(k)} />;
  };
  const renderValue = (k) => {
    const v = DATE_FIELDS.includes(k) ? fmtDate(d[k]) : d[k];
    return v ? <span className="text-slate-800">{v}</span> : <span className="text-slate-300">Not given</span>;
  };

  return (
    <div className="space-y-5">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-slate-500 hover:text-blue-600 transition-colors"><ArrowLeft className="w-4 h-4" /> Back</button>

      <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/80 shadow-sm animate-in-up">
        <div className="absolute inset-0 bg-mesh" aria-hidden />
        <div className="absolute top-0 right-0 w-64 h-full bg-grid-faint opacity-40" aria-hidden />
        <div className="relative p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0">
            <InitialsAvatar name={d.name} size="lg" className="ring-4 ring-white shadow-md" />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 break-words">{d.name}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1.5">
                <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{d.phone}</span>
                {d.branch && <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{d.branch}</span>}
                {d.experience && <span className="inline-flex items-center gap-1.5"><Briefcase className="w-3.5 h-3.5" />{d.experience}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <DriverStatus status={d.status} />
                {d.previous_platform && <span className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-full px-2.5 py-0.5">Ex-{d.previous_platform}</span>}
                {d.created_by_name && <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-full px-2.5 py-0.5"><InitialsAvatar name={d.created_by_name} size="sm" className="!w-4 !h-4 !text-[8px]" /> {d.created_by_name}</span>}
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!relieved && <Button onClick={() => sendLink(false)} className="bg-emerald-600 hover:bg-emerald-700 h-9 gap-1.5 whitespace-nowrap"><Send className="w-4 h-4" /> Send Onboarding</Button>}
              {!relieved && <Button variant="outline" onClick={() => sendLink(true)} className="h-9 gap-1.5 whitespace-nowrap"><Copy className="w-4 h-4" /> Copy Link</Button>}
              {!relieved
                ? <Button variant="outline" onClick={() => { setRel({ relieved_on: today(), reason: "", remarks: "" }); setRelieveOpen(true); }} className="h-9 gap-1.5 whitespace-nowrap text-zinc-700 border-zinc-300 hover:bg-zinc-100"><LogOut className="w-4 h-4" /> Mark as Relieved</Button>
                : <Button onClick={() => setRejoinOpen(true)} className="bg-blue-600 hover:bg-blue-700 h-9 gap-1.5 whitespace-nowrap shadow-sm shadow-blue-500/30"><RotateCcw className="w-4 h-4" /> Rejoin</Button>}
              <Button variant="outline" onClick={() => setDeleteOpen(true)} className="h-9 gap-1.5 whitespace-nowrap text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="w-4 h-4" /> Delete</Button>
            </div>
          )}
        </div>

        <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x divide-slate-100 border-t border-slate-100 bg-white/60">
          <Metric icon={FileText} label="Documents" value={`${uploaded} / ${totalDocs}`} sub={`${pct}% uploaded`} />
          <Metric icon={BadgeCheck} label="Licence Expiry" value={<span className={lic.cls}>{lic.text}</span>} />
          <Metric icon={Clock} label="Form Submitted" value={d.onboard_submitted_at ? fmtDT(d.onboard_submitted_at).split(", ")[0] : "Not yet"} />
          <Metric icon={CalendarPlus} label="Added" value={fmtDT(d.created_at).split(", ")[0]} sub={fmtDT(d.created_at).split(", ").pop()} />
          <Metric icon={Clock} label="Updated" value={timeAgo(d.updated_at)} />
        </div>
      </div>

      {relieved && (
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 flex items-start gap-3 animate-fade">
          <div className="w-10 h-10 rounded-xl bg-zinc-200 text-zinc-700 flex items-center justify-center shrink-0"><LogOut className="w-5 h-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-display font-semibold text-slate-800">Relieved on {fmtDate(d.relieved_on) || "—"}</div>
            <div className="text-sm text-slate-600 mt-0.5">Reason: <span className="font-medium">{d.relieve_reason || "—"}</span>{d.relieve_remarks && <> · {d.relieve_remarks}</>}</div>
            {d.relieved_by && <div className="text-xs text-slate-400 mt-1">by {d.relieved_by}</div>}
          </div>
        </div>
      )}

      <Tabs defaultValue={new URLSearchParams(window.location.search).get("tab") || "details"}>
        <TabsList className="bg-white border border-slate-200/80 shadow-sm p-1 h-auto flex-wrap">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          {canEdit && <TabsTrigger value="status">Status &amp; Job</TabsTrigger>}
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <div className="space-y-4 animate-fade">
            {canEdit && (
              <div className="flex justify-end gap-2">
                {!edit ? <Button size="sm" variant="outline" onClick={startEdit} className="gap-1.5"><Pencil className="w-4 h-4" /> Edit Details</Button> : (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setEdit(false)} className="gap-1"><X className="w-4 h-4" /> Cancel</Button>
                    <Button size="sm" onClick={saveEdit} disabled={busy} className="bg-blue-600 hover:bg-blue-700 gap-1">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save</Button>
                  </>
                )}
              </div>
            )}
            {SECTIONS.map((sec) => (
              <div key={sec.title} className={`bg-white rounded-xl border shadow-sm p-6 ${edit ? "border-blue-200" : "border-slate-200/80"}`}>
                <div className="flex items-center gap-2.5 mb-4">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${sec.color}`}><sec.icon className="w-4 h-4" /></span>
                  <h3 className="font-display font-semibold text-slate-800">{sec.title}</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {sec.fields.map((k) => (
                    <div key={k} className={WIDE.includes(k) ? "sm:col-span-2 lg:col-span-3" : ""}>
                      <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">{FIELD_LABELS[k]}</div>
                      <div className="text-sm font-medium mt-1 break-words">{edit ? renderInput(k) : renderValue(k)}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="documents"><div className="animate-fade"><DriverDocs driver={d} canEdit={canEdit} onChange={setD} /></div></TabsContent>

        {canEdit && (
          <TabsContent value="status">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-fade">
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 space-y-3">
                <h3 className="font-display font-semibold text-slate-800">Update Status</h3>
                <select value={st} onChange={(e) => setSt(e.target.value)} className={SEL} disabled={relieved}>{statusOptions.map((s) => <option key={s}>{s}</option>)}</select>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" disabled={relieved} />
                <Button className="w-full bg-blue-600 hover:bg-blue-700" onClick={saveStatus} disabled={busy || relieved || st === d.status}>Update Status</Button>
                {relieved && <p className="text-xs text-slate-500">This driver is relieved. Use <b>Rejoin</b> at the top to make them Active again.</p>}
              </div>
              <DriverJobLink driver={d} onChange={setD} />
            </div>
          </TabsContent>
        )}

        <TabsContent value="timeline">
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 animate-fade">
            <h3 className="font-display font-semibold text-slate-800 mb-5">Driver Timeline</h3>
            <div className="relative pl-6">
              <div className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-200" />
              {[...(d.status_history || [])].reverse().map((h, i) => (
                <div key={i} className="relative pb-6 last:pb-0 animate-in-up" style={{ animationDelay: `${i * 70}ms` }}>
                  <div className={`absolute -left-6 top-0.5 w-4 h-4 rounded-full ring-4 ring-white ${i === 0 ? "bg-blue-600" : h.status === "Relieved" ? "bg-zinc-400" : "bg-slate-300"}`} />
                  <div className="flex items-center gap-2"><span className="font-semibold text-slate-800 text-sm">{h.status}</span></div>
                  <p className="text-xs text-slate-500 mt-0.5">{h.by ? `by ${h.by} · ` : ""}{fmtDT(h.at)}</p>
                  {h.note && <p className="text-xs text-slate-600 mt-1 bg-slate-50 border border-slate-100 rounded-md px-2 py-1 inline-block">{h.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={relieveOpen} onOpenChange={setRelieveOpen}>
        <DialogContent className="bg-white">
          <DialogHeader><DialogTitle className="font-display">Mark {d.name} as Relieved</DialogTitle><DialogDescription>This is recorded with your name, date and time. You can rejoin the driver later.</DialogDescription></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Relieving Date *</Label><Input type="date" value={rel.relieved_on} max={today()} onChange={(e) => setRel((r) => ({ ...r, relieved_on: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Reason *</Label><select value={rel.reason} onChange={(e) => setRel((r) => ({ ...r, reason: e.target.value }))} className={SEL}><option value="">Select</option>{RELIEVE_REASONS.map((x) => <option key={x}>{x}</option>)}</select></div>
            </div>
            <div className="space-y-1.5"><Label>Remarks</Label><Textarea rows={3} value={rel.remarks} onChange={(e) => setRel((r) => ({ ...r, remarks: e.target.value }))} placeholder="Vehicle returned, dues settled, etc." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRelieveOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={doRelieve} disabled={busy} className="bg-zinc-800 hover:bg-zinc-900">{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Confirm Relieve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejoinOpen} onOpenChange={setRejoinOpen}>
        <DialogContent className="bg-white max-w-md">
          <DialogHeader><DialogTitle className="font-display">Rejoin {d.name}?</DialogTitle><DialogDescription>The driver will be marked Active again. The relieving record stays in the timeline.</DialogDescription></DialogHeader>
          <div className="space-y-1.5 py-2"><Label>Note</Label><Textarea rows={2} value={rejoinNote} onChange={(e) => setRejoinNote(e.target.value)} placeholder="Optional" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejoinOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={doRejoin} disabled={busy} className="bg-blue-600 hover:bg-blue-700">{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Confirm Rejoin</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-white max-w-sm">
          <DialogHeader><DialogTitle className="font-display">Delete driver?</DialogTitle><DialogDescription>{d.name} and all their documents will be permanently deleted. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={del} disabled={busy} className="bg-rose-600 hover:bg-rose-700">{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Metric({ icon: Icon, label, value, sub }) {
  return (
    <div className="px-4 py-3 flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></div>
      <div className="min-w-0">
        <div className="text-[10px] text-slate-400 uppercase tracking-wide">{label}</div>
        <div className="text-sm font-semibold text-slate-800 truncate">{value}</div>
        {sub && <div className="text-[11px] text-slate-400 truncate">{sub}</div>}
      </div>
    </div>
  );
}
