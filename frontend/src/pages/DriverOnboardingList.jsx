import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatDateTime, copyText } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Copy, Search, UserCheck, MapPin, FileText } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, DOC_LABELS, DriverStatus, errMsg, onboardUrl, waLink } from "@/components/DriverBits";

const REQUIRED = ["photo", "licence_front", "aadhaar_front", "passbook"];
const TABS = [
  ["all", "All", () => true],
  ["notsent", "Link Not Sent", (d) => d.status === "New"],
  ["sent", "Waiting for Driver", (d) => d.status === "Onboarding Sent"],
  ["submitted", "Submitted", (d) => d.status === "Documents Submitted"],
  ["done", "Verified / Active", (d) => ["Verified", "Active"].includes(d.status)],
];

export default function DriverOnboardingList() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("all");

  const load = () => api.get("/drivers").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  const link = async (d, copyOnly) => {
    try {
      const r = await api.post(`/drivers/${d.id}/onboard-link`);
      if (copyOnly) { await copyText(onboardUrl(r.data.token)); toast.success("Link copied"); }
      else window.open(waLink(r.data.phone, r.data.name, r.data.token), "_blank");
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const all = (rows || []).filter((d) => !["Rejected", "Relieved"].includes(d.status));
  const ql = q.trim().toLowerCase();
  const tabFn = TABS.find((t) => t[0] === tab)[2];
  const list = all.filter((d) => tabFn(d) && (branch === "all" || d.branch === branch) &&
    (!ql || (d.name || "").toLowerCase().includes(ql) || (d.phone || "").includes(ql)));
  const total = Object.keys(DOC_LABELS).length;

  return (
    <div className="space-y-5">
      <div className="animate-in-up">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Driver Onboarding</h1>
        <p className="text-sm text-slate-500 mt-1">Onboarding forms and documents submitted by drivers.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l, fn]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition ${tab === k ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/30" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}>
            {l} <span className={`ml-1 text-xs ${tab === k ? "text-blue-100" : "text-slate-400"}`}>{all.filter(fn).length}</span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="sm:w-48 bg-slate-50"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Branches</SelectItem>{BRANCHES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
        </Select>
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search driver name or mobile..." className="pl-9" />
        </div>
      </div>

      {!rows ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}</div>
      ) : list.length === 0 ? (
        <EmptyState icon={UserCheck} title="No drivers here" description="Try another tab or filter." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 stagger">
          {list.map((d) => {
            const docs = d.documents || {}; const rs = d.doc_reasons || {};
            const up = Object.keys(docs).length;
            const reqOk = REQUIRED.filter((t) => docs[t] || rs[t]).length;
            return (
              <div key={d.id} onClick={() => navigate(`/drivers/${d.id}`)}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-200 transition-all cursor-pointer p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <InitialsAvatar name={d.name} size="sm" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-900 truncate">{d.name}</h3>
                      <div className="flex items-center gap-1.5 mt-1 text-sm text-slate-500"><MapPin className="w-3.5 h-3.5" /><span className="truncate">{d.branch || "Branch not set"}</span></div>
                    </div>
                  </div>
                  <DriverStatus status={d.status} />
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
                    <span className="inline-flex items-center gap-1"><FileText className="w-3 h-3" />Documents</span>
                    <span className="normal-case tracking-normal text-slate-600 font-medium">{up}/{total}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full mt-2"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${(up / total) * 100}%` }} /></div>
                  <div className="mt-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${reqOk === REQUIRED.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>Required {reqOk}/{REQUIRED.length}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs uppercase tracking-wide text-slate-400">{d.onboard_submitted_at ? "Submitted" : d.onboard_token ? "Link sent" : "Added"}</div>
                  <div className="text-sm text-slate-600 mt-1">{formatDateTime(d.onboard_submitted_at || d.updated_at || d.created_at)}</div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="flex items-center gap-3">
                    {canEdit && !["Verified", "Active", "Rejected", "Relieved"].includes(d.status) && <button type="button" onClick={(e) => { e.stopPropagation(); link(d, false); }} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:text-emerald-700"><Send className="w-3.5 h-3.5" />WhatsApp</button>}
                    {canEdit && !["Verified", "Active", "Rejected", "Relieved"].includes(d.status) && <button type="button" onClick={(e) => { e.stopPropagation(); link(d, true); }} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"><Copy className="w-3.5 h-3.5" />Copy</button>}
                  </span>
                  <span className="text-sm font-medium text-blue-600">View Details →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
