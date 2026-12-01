import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Briefcase, Plus, Pencil, Trash2, MapPin, Car, Users, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, errMsg } from "@/components/DriverBits";

const VEHICLES = ["EV Auto", "EV Cargo", "Other"];
const EMPTY = { title: "", branch: "", vehicle_type: "EV Auto", openings: 1, salary: "", description: "", status: "Open" };
const STATUS_STYLE = { Open: "bg-emerald-50 text-emerald-700 border-emerald-200", Closed: "bg-slate-100 text-slate-600 border-slate-200" };
const STATUS_DOT = { Open: "bg-emerald-500", Closed: "bg-slate-400" };

export default function DriverJobs() {
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [rows, setRows] = useState(null);
  const [branch, setBranch] = useState("all");
  const [status, setStatus] = useState("all");
  const [modal, setModal] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => api.get("/driver-jobs").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  const confirmDelete = async () => {
    setDeleting(true);
    try { await api.delete(`/driver-jobs/${toDelete.id}`); toast.success("Job deleted"); setToDelete(null); load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setDeleting(false); }
  };

  const list = (rows || []).filter((j) => (branch === "all" || j.branch === branch) && (status === "all" || j.status === status));
  const open = (rows || []).filter((j) => j.status === "Open");
  const openings = open.reduce((a, j) => a + (Number(j.openings) || 0), 0);
  const filled = open.reduce((a, j) => a + (j.filled || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4 animate-in-up">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Driver Jobs</h1>
          <p className="text-sm text-slate-500 mt-1">Driver openings by branch and vehicle type.</p>
        </div>
        {canEdit && <Button onClick={() => setModal({ ...EMPTY })} className="bg-blue-600 hover:bg-blue-700 gap-1.5 shadow-sm shadow-blue-500/30 shrink-0"><Plus className="w-4 h-4" /> <span className="hidden sm:inline">Create Job</span></Button>}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4 stagger">
        <Mini label="Open Jobs" value={open.length} cls="text-blue-600" />
        <Mini label="Total Openings" value={openings} cls="text-slate-900" />
        <Mini label="Filled (Active)" value={filled} cls="text-emerald-600" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 grid grid-cols-2 sm:flex gap-2">
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="h-9 text-sm bg-slate-50 sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Branches</SelectItem>{BRANCHES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 text-sm bg-slate-50 sm:w-40"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Statuses</SelectItem><SelectItem value="Open">Open</SelectItem><SelectItem value="Closed">Closed</SelectItem></SelectContent>
        </Select>
      </div>

      {!rows ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}</div>
      ) : list.length === 0 ? (
        <EmptyState icon={Briefcase} title="No driver jobs" description={canEdit ? "Create a job opening to start linking drivers." : "No driver openings yet."} action={canEdit && <Button onClick={() => setModal({ ...EMPTY })} className="bg-blue-600 hover:bg-blue-700 gap-1.5"><Plus className="w-4 h-4" /> Create Job</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {list.map((j) => {
            const pct = j.openings ? Math.min(100, Math.round(((j.filled || 0) / j.openings) * 100)) : 0;
            return (
              <div key={j.id} className="relative overflow-hidden bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 p-5">
                <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-blue-100/40 blur-2xl" aria-hidden />
                <div className="relative flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 text-blue-600 flex items-center justify-center"><Briefcase className="w-5 h-5" /></div>
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[j.status] || STATUS_STYLE.Closed}`}><span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[j.status] || STATUS_DOT.Closed}`} />{j.status}</span>
                </div>
                <h3 className="relative font-display font-semibold text-slate-900 mt-3">{j.title}</h3>
                <div className="relative flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{j.branch || "Any branch"}</span>
                  <span className="inline-flex items-center gap-1"><Car className="w-3 h-3" />{j.vehicle_type || "—"}</span>
                  <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" />{j.openings} openings</span>
                </div>
                <div className="relative mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-sm">
                  <div className="flex justify-between"><span className="text-slate-400">Earnings</span><span className="font-medium text-slate-700">{j.salary || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Linked drivers</span><span className="font-medium text-slate-700">{j.linked || 0}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Filled</span><span className="font-medium text-slate-700">{j.filled || 0} / {j.openings}</span></div>
                  <div className="h-1.5 bg-slate-100 rounded-full mt-1"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} /></div>
                </div>
                {j.description && <p className="relative text-xs text-slate-500 mt-3 line-clamp-2">{j.description}</p>}
                {canEdit && (
                  <div className="relative mt-3 flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setModal({ ...j })} className="flex-1 gap-1.5"><Pencil className="w-3.5 h-3.5" /> Edit</Button>
                    <Button variant="outline" size="sm" onClick={() => setToDelete(j)} className="gap-1.5 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <JobModal job={modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />

      <Dialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <DialogContent className="bg-white max-w-sm">
          <DialogHeader><DialogTitle className="font-display">Delete job?</DialogTitle><DialogDescription>Delete <span className="font-semibold text-slate-700">"{toDelete?.title}"</span>? Linked drivers will be unlinked. This cannot be undone.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button onClick={confirmDelete} disabled={deleting} className="bg-rose-600 hover:bg-rose-700">{deleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Mini({ label, value, cls }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-3 sm:p-4">
      <div className={`text-xl sm:text-2xl font-bold font-display tabular-nums ${cls}`}>{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}

function JobModal({ job, onClose, onSaved }) {
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (job) setF(job); }, [job]);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!String(f.title || "").trim()) return toast.error("Enter job title");
    if (!(Number(f.openings) > 0)) return toast.error("Openings must be at least 1");
    setSaving(true);
    try {
      const body = { title: f.title.trim(), branch: f.branch || null, vehicle_type: f.vehicle_type || null, openings: Number(f.openings),
        salary: f.salary || null, description: f.description || null, status: f.status || "Open" };
      if (f.id) await api.put(`/driver-jobs/${f.id}`, body); else await api.post("/driver-jobs", body);
      toast.success(f.id ? "Job updated" : "Job created");
      onSaved();
    } catch (err) { toast.error(errMsg(err)); } finally { setSaving(false); }
  };

  return (
    <Dialog open={!!job} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display">{f.id ? "Edit Driver Job" : "Create Driver Job"}</DialogTitle><DialogDescription>{f.id ? "Update this opening's details." : "Add a driver opening for HR to link drivers."}</DialogDescription></DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Job Title *</Label><Input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. EV Auto Driver" /></div>
          <div className="space-y-1.5"><Label>Branch</Label>
            <Select value={f.branch || "any"} onValueChange={(v) => set("branch", v === "any" ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="any">Any branch</SelectItem>{BRANCHES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Vehicle Type</Label>
            <Select value={f.vehicle_type || "EV Auto"} onValueChange={(v) => set("vehicle_type", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{VEHICLES.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Openings *</Label><Input type="number" min="1" className="no-spinner" onWheel={(e) => e.target.blur()} value={f.openings} onChange={(e) => set("openings", e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Status</Label>
            <Select value={f.status || "Open"} onValueChange={(v) => set("status", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="Open">Open</SelectItem><SelectItem value="Closed">Closed</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Salary / Earnings</Label><Input value={f.salary || ""} onChange={(e) => set("salary", e.target.value)} placeholder="e.g. ₹20,000 - ₹30,000 / month" /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Description</Label><Textarea rows={3} value={f.description || ""} onChange={(e) => set("description", e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving} className="bg-blue-600 hover:bg-blue-700">{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{f.id ? "Save" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
