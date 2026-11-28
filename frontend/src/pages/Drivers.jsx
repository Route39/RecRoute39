import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Phone, Truck, Plus, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, DRIVER_STATUSES, DriverStatus, errMsg, Field, SEL, cleanVal, lengthError } from "@/components/DriverBits";

export default function Drivers() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [rows, setRows] = useState(null);
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("");
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get("status") || "");
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(() => {
    const params = {};
    if (q) params.q = q;
    if (branch) params.branch = branch;
    if (status) params.status = status;
    api.get("/drivers", { params }).then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
    api.get("/drivers/meta").then((r) => setCounts(r.data.counts || {})).catch(() => {});
  }, [q, branch, status]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Drivers</h1>
          <p className="text-sm text-slate-500">Driver onboarding (separate from candidates)</p>
        </div>
        {canEdit && <Button onClick={() => setAddOpen(true)}><Plus className="w-4 h-4 mr-1" />Add Driver</Button>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {["Total", ...DRIVER_STATUSES].map((s) => {
          const active = s === "Total" ? !status : status === s;
          return (
            <button key={s} onClick={() => setStatus(s === "Total" ? "" : s)}
              className={`text-left rounded-xl border p-3 bg-white hover:border-blue-400 ${active ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200"}`}>
              <div className="text-xs text-slate-500 truncate">{s}</div>
              <div className="text-xl font-semibold text-slate-900">{counts[s] ?? 0}</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, licence no" className="pl-9" />
        </div>
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className={`${SEL} sm:w-48`}>
          <option value="">All branches</option>
          {BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${SEL} sm:w-52`}>
          <option value="">All statuses</option>
          {DRIVER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {rows === null ? <Skeleton className="h-40 w-full" /> : rows.length === 0 ? (
        <EmptyState icon={Truck} title="No drivers found" description="Add a driver to start onboarding." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {rows.map((d) => (
            <button key={d.id} onClick={() => navigate(`/drivers/${d.id}`)} className="w-full flex items-center gap-3 p-3 text-left hover:bg-slate-50">
              <InitialsAvatar name={d.name} />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-900 truncate">{d.name}</div>
                <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{d.phone}</span>
                  {d.branch && <span>· {d.branch}</span>}
                  {d.experience && <span>· {d.experience}</span>}
                  {d.created_by_name && <span>· Added by {d.created_by_name}</span>}
                </div>
              </div>
              <DriverStatus status={d.status} />
            </button>
          ))}
        </div>
      )}

      {addOpen && <AddDriverModal onClose={() => setAddOpen(false)} onCreated={(d) => navigate(`/drivers/${d.id}`)} />}
    </div>
  );
}

function AddDriverModal({ onClose, onCreated }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", phone: "", alt_phone: "", branch: "", experience: "", previous_platform: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: cleanVal(k, e.target.value) });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error("Enter driver name");
    if (f.phone.length !== 10) return toast.error("Mobile must be exactly 10 digits");
    { const le = lengthError(f, ["alt_phone"]); if (le) return toast.error(le); }
    if (!f.branch) return toast.error("Select a branch");
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === "" ? null : v]));
      body.name = f.name.trim();
      const r = await api.post("/drivers", body);
      toast.success("Driver added");
      onCreated(r.data);
    } catch (err) {
      const d = err?.response?.data?.detail;
      if (err?.response?.status === 409 && d?.driver) {
        toast.error(`Driver already exists: ${d.driver.name}`);
        onClose();
        navigate(`/drivers/${d.driver.id}`);
      } else toast.error(errMsg(err));
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl w-full max-w-lg p-5 space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add Driver</h2>
          <button type="button" onClick={onClose}><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <Field label="Driver Name *"><Input value={f.name} onChange={set("name")} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Mobile *"><Input type="tel" value={f.phone} onChange={set("phone")} /></Field>
          <Field label="Alternate Mobile"><Input type="tel" value={f.alt_phone} onChange={set("alt_phone")} /></Field>
          <Field label="Branch *">
            <select value={f.branch} onChange={set("branch")} className={SEL}>
              <option value="">Select</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}
            </select>
          </Field>
          <Field label="Experience">
            <select value={f.experience} onChange={set("experience")} className={SEL}>
              <option value="">Select</option><option>Fresher</option><option>Experienced</option>
            </select>
          </Field>
        </div>
        <Field label="Previous Platform (Ola / Uber / Rapido etc.)"><Input value={f.previous_platform} onChange={set("previous_platform")} /></Field>
        <Field label="Notes"><Input value={f.notes} onChange={set("notes")} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Add Driver</Button>
        </div>
      </form>
    </div>
  );
}
