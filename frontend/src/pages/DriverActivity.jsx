import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatDateTime, timeAgo } from "@/lib/api";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { errMsg, DOC_LABELS } from "@/components/DriverBits";

const ACTION_COLOR = {
  "Driver Added": "bg-blue-100 text-blue-700",
  "Driver Updated": "bg-slate-100 text-slate-700",
  "Status Changed": "bg-amber-100 text-amber-700",
  "Driver Deleted": "bg-rose-100 text-rose-700",
  "Onboarding Link Sent": "bg-emerald-100 text-emerald-700",
  "Document Uploaded": "bg-teal-100 text-teal-700",
  "Document Deleted": "bg-rose-100 text-rose-700",
  "Documents Submitted": "bg-orange-100 text-orange-700",
  "Driver Approve": "bg-emerald-100 text-emerald-700",
  "Driver Reject": "bg-rose-100 text-rose-700",
  "Driver Send Back": "bg-amber-100 text-amber-700",
  "Relieved": "bg-zinc-200 text-zinc-700",
  "Job Created": "bg-indigo-100 text-indigo-700",
  "Job Updated": "bg-indigo-100 text-indigo-700",
  "Job Deleted": "bg-rose-100 text-rose-700",
  "Job Linked": "bg-violet-100 text-violet-700",
  "Job Unlinked": "bg-slate-100 text-slate-700",
};

export default function DriverActivity() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [action, setAction] = useState("all");

  const load = useCallback(() => {
    const params = {};
    if (q) params.q = q;
    if (action !== "all") params.action = action;
    api.get("/driver-activity", { params }).then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  }, [q, action]);
  useEffect(() => { setRows(null); const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  const when = (r) => r.at || r.created_at;
  const DriverLink = ({ r }) => !r.driver_name ? "—" : (r.driver_id && r.action !== "Driver Deleted"
    ? <button onClick={(e) => { e.stopPropagation(); navigate(`/drivers/${r.driver_id}`); }} className="font-medium text-blue-600 hover:underline">{r.driver_name}</button>
    : <span>{r.driver_name}</span>);

  return (
    <div className="space-y-5">
      <div className="animate-in-up">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2"><ShieldCheck className="w-6 h-6 text-blue-600" /> Driver Activity Log</h1>
        <p className="text-sm text-slate-500 mt-1">Every action on drivers, documents and driver jobs — who, what and when.</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search driver, user or details..." className="pl-9" />
        </div>
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="sm:w-56 bg-slate-50"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Actions</SelectItem>{Object.keys(ACTION_COLOR).map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
        {(q || action !== "all") && (
          <button onClick={() => { setQ(""); setAction("all"); }} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 px-2"><X className="w-3 h-3" /> Clear</button>
        )}
      </div>

      {!rows ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No activity recorded yet" description="Driver actions will appear here as your team works." />
      ) : (
        <>
          <div className="hidden md:block bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs text-slate-500 uppercase tracking-wider">
                    <th className="px-4 py-3 font-semibold">User</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Driver</th>
                    <th className="px-4 py-3 font-semibold hidden lg:table-cell">Details</th>
                    <th className="px-4 py-3 font-semibold">When</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={r.user_name || "System"} size="sm" className="!w-7 !h-7 !text-[10px]" />
                          <div><span className="font-medium text-slate-800">{r.user_name || "System"}</span>{r.user_role && <span className="text-xs text-slate-400 capitalize"> ({r.user_role})</span>}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${ACTION_COLOR[r.action] || "bg-slate-100 text-slate-700"}`}>{r.action}</span></td>
                      <td className="px-4 py-3 text-slate-700"><DriverLink r={r} /></td>
                      <td className="px-4 py-3 text-slate-500 hidden lg:table-cell max-w-xs truncate" title={DOC_LABELS[r.details] || r.details || ""}>{DOC_LABELS[r.details] || r.details || "—"}</td>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap"><div>{timeAgo(when(r))}</div><div className="text-[10px] text-slate-300">{formatDateTime(when(r))}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-2.5 stagger">
            {rows.map((r) => (
              <div key={r.id} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-3.5">
                <div className="flex items-center gap-2.5">
                  <InitialsAvatar name={r.user_name || "System"} size="sm" className="!w-8 !h-8 !text-[10px]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800 text-sm">{r.user_name || "System"}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${ACTION_COLOR[r.action] || "bg-slate-100 text-slate-700"}`}>{r.action}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5"><DriverLink r={r} />{r.details && <> · {DOC_LABELS[r.details] || r.details}</>}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{timeAgo(when(r))}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
