import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Skeleton, EmptyState } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Search, ShieldCheck, UserPlus, Pencil, RefreshCw, Trash2, Send, Upload, FileX, ClipboardCheck, CheckCircle2, XCircle, Undo2, Briefcase, Link2 } from "lucide-react";
import { toast } from "sonner";
import { errMsg, SEL, DOC_LABELS } from "@/components/DriverBits";

const ICONS = {
  "Driver Added": [UserPlus, "bg-blue-50 text-blue-600"], "Driver Updated": [Pencil, "bg-slate-100 text-slate-600"],
  "Status Changed": [RefreshCw, "bg-indigo-50 text-indigo-600"], "Driver Deleted": [Trash2, "bg-red-50 text-red-600"],
  "Onboarding Link Sent": [Send, "bg-emerald-50 text-emerald-600"], "Document Uploaded": [Upload, "bg-teal-50 text-teal-600"],
  "Document Deleted": [FileX, "bg-red-50 text-red-600"], "Documents Submitted": [ClipboardCheck, "bg-amber-50 text-amber-600"],
  "Driver Approve": [CheckCircle2, "bg-emerald-50 text-emerald-600"], "Driver Reject": [XCircle, "bg-red-50 text-red-600"],
  "Driver Send Back": [Undo2, "bg-amber-50 text-amber-600"], "Job Created": [Briefcase, "bg-violet-50 text-violet-600"],
  "Job Updated": [Briefcase, "bg-violet-50 text-violet-600"], "Job Deleted": [Briefcase, "bg-red-50 text-red-600"],
  "Job Linked": [Link2, "bg-violet-50 text-violet-600"], "Job Unlinked": [Link2, "bg-slate-100 text-slate-600"],
};
const fmt = (v) => new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function DriverActivity() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");

  const load = useCallback(() => {
    const params = {};
    if (q) params.q = q;
    if (action) params.action = action;
    api.get("/driver-activity", { params }).then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  }, [q, action]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  return (
    <div className="space-y-5 max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Driver Activity Log</h1>
        <p className="text-sm text-slate-500">Every action on drivers, documents and driver jobs</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search driver, user or details" className="pl-9" />
        </div>
        <select value={action} onChange={(e) => setAction(e.target.value)} className={`${SEL} sm:w-56`}>
          <option value="">All actions</option>{Object.keys(ICONS).map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>

      {rows === null ? <Skeleton className="h-64 w-full" /> : rows.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No activity yet" description="Driver actions will appear here." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
          {rows.map((r) => {
            const [Icon, cls] = ICONS[r.action] || [ShieldCheck, "bg-slate-100 text-slate-600"];
            const details = DOC_LABELS[r.details] || r.details;
            return (
              <div key={r.id} className="flex items-start gap-3 p-4">
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${cls}`}><Icon className="w-4 h-4" /></span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-900">
                    <span className="font-medium">{r.user_name || "System"}</span>
                    <span className="text-slate-500"> · {r.action}</span>
                    {r.driver_name && (
                      <>
                        <span className="text-slate-500"> · </span>
                        {r.driver_id && r.action !== "Driver Deleted"
                          ? <button onClick={() => navigate(`/drivers/${r.driver_id}`)} className="font-medium text-blue-600 hover:underline">{r.driver_name}</button>
                          : <span className="font-medium">{r.driver_name}</span>}
                      </>
                    )}
                  </div>
                  {details && <div className="text-xs text-slate-500 mt-0.5 break-words">{details}</div>}
                </div>
                <div className="text-xs text-slate-400 whitespace-nowrap">{fmt(r.at)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
