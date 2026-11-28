import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Send, Copy, Eye, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, DOC_LABELS, DriverStatus, errMsg, onboardUrl, waLink, SEL } from "@/components/DriverBits";

const REQUIRED = ["photo", "licence_front", "aadhaar_front", "passbook"];
const TABS = [
  ["all", "All", () => true],
  ["notsent", "Link Not Sent", (d) => d.status === "New"],
  ["sent", "Waiting for Driver", (d) => d.status === "Onboarding Sent"],
  ["submitted", "Submitted", (d) => d.status === "Documents Submitted"],
  ["done", "Verified / Active", (d) => ["Verified", "Active"].includes(d.status)],
];
const fmt = (v) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");
const BTN = "inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900";

export default function DriverOnboardingList() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const canEdit = ["hr", "admin"].includes(role);
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [branch, setBranch] = useState("");

  const load = () => api.get("/drivers").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  const link = async (d, copyOnly) => {
    try {
      const r = await api.post(`/drivers/${d.id}/onboard-link`);
      if (copyOnly) { await navigator.clipboard.writeText(onboardUrl(r.data.token)); toast.success("Link copied"); }
      else window.open(waLink(r.data.phone, r.data.name, r.data.token), "_blank");
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const all = (rows || []).filter((d) => d.status !== "Rejected");
  const ql = q.toLowerCase();
  const tabFn = TABS.find((t) => t[0] === tab)[2];
  const list = all.filter((d) => tabFn(d) && (!branch || d.branch === branch) &&
    (!ql || (d.name || "").toLowerCase().includes(ql) || (d.phone || "").includes(ql)));
  const total = Object.keys(DOC_LABELS).length;

  return (
    <div className="space-y-5 max-w-7xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Driver Onboarding</h1>
        <p className="text-sm text-slate-500">Track each driver's onboarding form and documents</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(([k, l, fn]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition ${tab === k ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"}`}>
            {l} <span className={`ml-1 text-xs ${tab === k ? "text-blue-100" : "text-slate-400"}`}>{all.filter(fn).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or mobile" className="pl-9" />
        </div>
        <select value={branch} onChange={(e) => setBranch(e.target.value)} className={`${SEL} sm:w-48`}>
          <option value="">All branches</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}
        </select>
      </div>

      {rows === null ? <Skeleton className="h-48 w-full" /> : list.length === 0 ? (
        <EmptyState icon={UserCheck} title="No drivers here" description="Try another tab or filter." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Driver</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Documents</th>
                <th className="px-4 py-3 font-medium">Required</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((d) => {
                const docs = d.documents || {}; const rs = d.doc_reasons || {};
                const up = Object.keys(docs).length;
                const reqOk = REQUIRED.filter((t) => docs[t] || rs[t]).length;
                return (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <InitialsAvatar name={d.name} size="sm" />
                        <div><div className="font-medium text-slate-900">{d.name}</div><div className="text-xs text-slate-500">{d.phone} · {d.branch || "—"}</div></div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><DriverStatus status={d.status} /></td>
                    <td className="px-4 py-3 w-44">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${(up / total) * 100}%` }} /></div>
                        <span className="text-xs text-slate-600 w-10 text-right">{up}/{total}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${reqOk === REQUIRED.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{reqOk}/{REQUIRED.length}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{fmt(d.onboard_submitted_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {canEdit && <button className={`${BTN} text-emerald-600`} title="Send on WhatsApp" onClick={() => link(d, false)}><Send className="w-4 h-4" /></button>}
                        {canEdit && <button className={BTN} title="Copy link" onClick={() => link(d, true)}><Copy className="w-4 h-4" /></button>}
                        <button className={BTN} title="View profile" onClick={() => navigate(`/drivers/${d.id}`)}><Eye className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
