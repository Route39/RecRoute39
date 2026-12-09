import { useEffect, useState, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api, formatDateTime, timeAgo } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Search, Phone, Truck, Plus, X, Loader2, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, DRIVER_STATUSES, DriverStatus, errMsg, SEL, cleanVal, lengthError } from "@/components/DriverBits";

const FMT_D = (v) => { const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : v || ""; };
const BLANK = { branch: "all", status: "all", experience: "all" };

export default function Drivers() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [params] = useSearchParams();
  const [rows, setRows] = useState(null);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(!!params.get("status"));
  const [f, setF] = useState({ ...BLANK, status: params.get("status") || "all" });
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => { setF((p) => ({ ...p, status: params.get("status") || "all" })); }, [params]);

  const load = useCallback(() => {
    const q = {};
    if (search) q.q = search;
    if (f.branch !== "all") q.branch = f.branch;
    if (f.status !== "all") q.status = f.status;
    api.get("/drivers", { params: q }).then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  }, [search, f.branch, f.status]);

  useEffect(() => { setRows(null); const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const activeFilters = Object.values(f).filter((v) => v !== "all").length;
  const clearAll = () => { setF(BLANK); setSearch(""); };
  const list = rows && f.experience !== "all" ? rows.filter((d) => d.experience === f.experience) : rows;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 animate-in-up">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Drivers</h1>
          <p className="text-sm text-slate-500 mt-1">{list ? `${list.length} driver${list.length !== 1 ? "s" : ""} in your pipeline` : "Loading drivers..."}</p>
        </div>
        {canEdit && <Button data-testid="add-driver-button" onClick={() => setAddOpen(true)} className="bg-blue-600 hover:bg-blue-700 gap-1.5 shadow-sm shadow-blue-500/30 shrink-0"><Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add Driver</span></Button>}
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input data-testid="driver-search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, mobile or licence no..." className="pl-9" />
          </div>
          <Button variant="outline" onClick={() => setShowFilters((s) => !s)} className="gap-1.5 shrink-0">
            <SlidersHorizontal className="w-4 h-4" /> <span className="hidden sm:inline">Filters</span>
            {activeFilters > 0 && <span className="ml-0.5 bg-blue-600 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center">{activeFilters}</span>}
          </Button>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 animate-fade">
            <FilterSelect label="Branch" value={f.branch} onChange={(v) => set("branch", v)} options={BRANCHES} />
            <FilterSelect label="Status" value={f.status} onChange={(v) => set("status", v)} options={DRIVER_STATUSES} />
            <FilterSelect label="Experience" value={f.experience} onChange={(v) => set("experience", v)} options={["Fresher", "Experienced"]} />
          </div>
        )}
        {(activeFilters > 0 || search) && (
          <button onClick={clearAll} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"><X className="w-3 h-3" /> Clear all filters</button>
        )}
      </div>

      {!list ? (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
          <div className="md:hidden space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        </>
      ) : list.length === 0 ? (
        <EmptyState icon={Truck} title="No drivers found" description={activeFilters || search ? "Try adjusting your search or filters." : "Add your first driver to start onboarding."} />
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs text-slate-500 uppercase tracking-wider">
                    <th className="px-4 py-3 font-semibold">Driver</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold hidden lg:table-cell">Branch</th>
                    <th className="px-4 py-3 font-semibold hidden xl:table-cell">Previous Platform</th>
                    <th className="px-4 py-3 font-semibold hidden md:table-cell">Added By</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold hidden xl:table-cell">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((d) => (
                    <tr key={d.id} data-testid={`driver-row-${d.id}`} onClick={() => navigate(`/drivers/${d.id}`)} className="border-b border-slate-100 last:border-0 hover:bg-blue-50/40 cursor-pointer transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar name={d.name} size="sm" />
                          <div><div className="font-medium text-slate-800">{d.name}</div><div className="text-xs text-slate-400">{d.experience || "—"}</div></div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600"><span className="inline-flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" />{d.phone}</span></td>
                      <td className="px-4 py-3 text-slate-600 hidden lg:table-cell">{d.branch || "—"}</td>
                      <td className="px-4 py-3 text-slate-600 hidden xl:table-cell">{d.previous_platform || "—"}</td>
                      <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{d.created_by_name || "—"}</td>
                      <td className="px-4 py-3">
                        <DriverStatus status={d.status} />
                        {d.status === "Relieved" && d.relieved_on && <div className="text-[10px] text-slate-400 mt-0.5">on {FMT_D(d.relieved_on)}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400 hidden xl:table-cell whitespace-nowrap">
                        <div>{timeAgo(d.updated_at)}</div><div className="text-[10px] text-slate-300">{formatDateTime(d.updated_at)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3 stagger">
            {list.map((d) => (
              <button key={d.id} onClick={() => navigate(`/drivers/${d.id}`)} className="w-full text-left bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 active:scale-[0.99] transition-transform">
                <div className="flex items-start gap-3">
                  <InitialsAvatar name={d.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-slate-800 truncate">{d.name}</div>
                      <DriverStatus status={d.status} />
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{d.experience || "—"}{d.branch && <> · {d.branch}</>}</div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Phone className="w-3 h-3" />{d.phone}</span>
                      <span className="text-xs text-slate-400">{timeAgo(d.updated_at)}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <AddDriverModal open={addOpen} onOpenChange={setAddOpen} onCreated={(d) => navigate(`/drivers/${d.id}`)} />
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 text-sm bg-slate-50"><SelectValue placeholder={label} /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {label}</SelectItem>
        {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

const EMPTY = { name: "", phone: "", alt_phone: "", branch: "", experience: "", previous_platform: "", notes: "" };

function AddDriverModal({ open, onOpenChange, onCreated }) {
  const navigate = useNavigate();
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setF(EMPTY); }, [open]);
  const set = (k) => (e) => setF({ ...f, [k]: cleanVal(k, e.target.value) });

  const submit = async () => {
    if (!f.name.trim()) return toast.error("Enter driver name");
    if (String(f.phone).replace(/\D/g, "").length < 10 || String(f.phone).replace(/\D/g, "").length > 15) return toast.error("Enter a valid mobile number (10-15 digits)");
    { const le = lengthError(f, ["alt_phone"]); if (le) return toast.error(le); }
    if (!f.branch) return toast.error("Select a branch");
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === "" ? null : v]));
      body.name = f.name.trim();
      const r = await api.post("/drivers", body);
      toast.success("Driver added");
      onOpenChange(false);
      onCreated(r.data);
    } catch (err) {
      const d = err?.response?.data?.detail;
      if (err?.response?.status === 409 && d?.driver) {
        toast.error(`Driver already exists: ${d.driver.name}`);
        onOpenChange(false);
        navigate(`/drivers/${d.driver.id}`);
      } else toast.error(errMsg(err));
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display">Add Driver</DialogTitle><DialogDescription>Add a new driver to start their onboarding.</DialogDescription></DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div className="space-y-1.5 sm:col-span-2"><Label>Driver Name *</Label><Input value={f.name} onChange={set("name")} /></div>
          <div className="space-y-1.5"><Label>Mobile *</Label><Input type="tel" value={f.phone} onChange={set("phone")} /></div>
          <div className="space-y-1.5"><Label>Alternate Mobile</Label><Input type="tel" value={f.alt_phone} onChange={set("alt_phone")} /></div>
          <div className="space-y-1.5"><Label>Branch *</Label><select value={f.branch} onChange={set("branch")} className={SEL}><option value="">Select</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select></div>
          <div className="space-y-1.5"><Label>Experience</Label><select value={f.experience} onChange={set("experience")} className={SEL}><option value="">Select</option><option>Fresher</option><option>Experienced</option></select></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Previous Platform (Ola / Uber / Rapido etc.)</Label><Input value={f.previous_platform} onChange={set("previous_platform")} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label>Notes</Label><Input value={f.notes} onChange={set("notes")} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving} className="bg-blue-600 hover:bg-blue-700">{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Add Driver</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
