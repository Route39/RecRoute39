import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Briefcase, Plus, Pencil, Trash2, MapPin, Car, IndianRupee, Users, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, errMsg, Field, SEL } from "@/components/DriverBits";

const VEHICLES = ["EV Auto", "EV Cargo", "Other"];
const EMPTY = { title: "", branch: "", vehicle_type: "EV Auto", openings: 1, salary: "", description: "", status: "Open" };

export default function DriverJobs() {
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [rows, setRows] = useState(null);
  const [branch, setBranch] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(null);

  const load = () => api.get("/driver-jobs").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  const del = async (j) => {
    if (!window.confirm(`Delete job "${j.title}"? Linked drivers will be unlinked.`)) return;
    try { await api.delete(`/driver-jobs/${j.id}`); toast.success("Job deleted"); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const list = (rows || []).filter((j) => (!branch || j.branch === branch) && (!status || j.status === status));
  const open = (rows || []).filter((j) => j.status === "Open");
  const openings = open.reduce((a, j) => a + (Number(j.openings) || 0), 0);
  const filled = open.reduce((a, j) => a + (j.filled || 0), 0);

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Driver Jobs</h1>
          <p className="text-sm text-slate-500">Driver openings by branch and vehicle type</p>
        </div>
        {canEdit && <Button onClick={() => setModal({ ...EMPTY })}><Plus className="w-4 h-4 mr-1" />Add Job</Button>}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Mini label="Open Jobs" value={open.length} />
        <Mini label="Total Openings" value={openings} />
        <Mini label="Filled (Active)" value={filled} />
      </div>

      <div className="flex flex-wrap gap-2">
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className={`${SEL} sm:w-48`}>
          <option value="">All branches</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${SEL} sm:w-40`}>
          <option value="">All statuses</option><option>Open</option><option>Closed</option>
        </select>
      </div>

      {rows === null ? <Skeleton className="h-48 w-full" /> : list.length === 0 ? (
        <EmptyState icon={Briefcase} title="No driver jobs" description="Add a job opening to start linking drivers." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((j) => {
            const pct = j.openings ? Math.min(100, Math.round(((j.filled || 0) / j.openings) * 100)) : 0;
            return (
              <div key={j.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-slate-900">{j.title}</div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${j.status === "Open" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{j.status}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{j.branch || "Any branch"}</span>
                  <span className="inline-flex items-center gap-1"><Car className="w-3.5 h-3.5" />{j.vehicle_type || "—"}</span>
                  {j.salary && <span className="inline-flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5" />{j.salary}</span>}
                </div>
                {j.description && <p className="text-sm text-slate-600 line-clamp-2">{j.description}</p>}
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{j.linked} linked</span>
                    <span>{j.filled} / {j.openings} filled</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} /></div>
                </div>
                {canEdit && (
                  <div className="flex gap-2 mt-auto pt-1">
                    <Button size="sm" variant="outline" onClick={() => setModal({ ...j })}><Pencil className="w-4 h-4 mr-1" />Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => del(j)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modal && <JobModal job={modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
    </div>
  );
}

function Mini({ label, value }) {
  return <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"><div className="text-xs text-slate-500">{label}</div><div className="text-2xl font-semibold text-slate-900">{value}</div></div>;
}

function JobModal({ job, onClose, onSaved }) {
  const [f, setF] = useState(job);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    if (!f.title.trim()) return toast.error("Enter job title");
    if (!(Number(f.openings) > 0)) return toast.error("Openings must be at least 1");
    setSaving(true);
    try {
      const body = { title: f.title.trim(), branch: f.branch || null, vehicle_type: f.vehicle_type || null, openings: Number(f.openings),
        salary: f.salary || null, description: f.description || null, status: f.status || "Open" };
      if (f.id) await api.put(`/driver-jobs/${f.id}`, body); else await api.post("/driver-jobs", body);
      toast.success(f.id ? "Job updated" : "Job added");
      onSaved();
    } catch (err) { toast.error(errMsg(err)); } finally { setSaving(false); }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{f.id ? "Edit Driver Job" : "Add Driver Job"}</h2>
          <button type="button" onClick={onClose}><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <Field label="Job Title *"><Input value={f.title} onChange={set("title")} placeholder="e.g. EV Auto Driver" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Branch"><select value={f.branch || ""} onChange={set("branch")} className={SEL}><option value="">Any</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></Field>
          <Field label="Vehicle Type"><select value={f.vehicle_type || ""} onChange={set("vehicle_type")} className={SEL}>{VEHICLES.map((v) => <option key={v}>{v}</option>)}</select></Field>
          <Field label="Openings *"><Input type="number" min="1" value={f.openings} onChange={set("openings")} /></Field>
          <Field label="Status"><select value={f.status} onChange={set("status")} className={SEL}><option>Open</option><option>Closed</option></select></Field>
        </div>
        <Field label="Salary / Earnings"><Input value={f.salary || ""} onChange={set("salary")} placeholder="e.g. ₹20,000 - ₹30,000 / month" /></Field>
        <Field label="Description"><textarea value={f.description || ""} onChange={set("description")} rows={3} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}{f.id ? "Save" : "Add Job"}</Button>
        </div>
      </form>
    </div>
  );
}
