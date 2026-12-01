import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, timeAgo } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, InitialsAvatar } from "@/components/Primitives";
import { Button } from "@/components/ui/button";
import { Truck, UserPlus, Send, FileCheck2, ShieldCheck, CheckCircle2, XCircle, LogOut, CalendarPlus, ClipboardCheck, MapPin, AlertTriangle, Clock, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { DriverStatus, errMsg } from "@/components/DriverBits";

const CARDS = [
  { key: "Total", label: "Total Drivers", icon: Truck, tint: "text-slate-700 bg-slate-100", glow: "from-slate-200/50", status: null },
  { key: "New", label: "New", icon: UserPlus, tint: "text-blue-700 bg-blue-100", glow: "from-blue-200/40", status: "New" },
  { key: "Onboarding Sent", label: "Onboarding Sent", icon: Send, tint: "text-amber-700 bg-amber-100", glow: "from-amber-200/40", status: "Onboarding Sent" },
  { key: "Documents Submitted", label: "Approval Pending", icon: FileCheck2, tint: "text-orange-700 bg-orange-100", glow: "from-orange-200/40", status: "Documents Submitted" },
  { key: "Verified", label: "Verified", icon: ShieldCheck, tint: "text-indigo-700 bg-indigo-100", glow: "from-indigo-200/40", status: "Verified" },
  { key: "Active", label: "Active", icon: CheckCircle2, tint: "text-emerald-700 bg-emerald-100", glow: "from-emerald-200/40", status: "Active" },
  { key: "Rejected", label: "Rejected", icon: XCircle, tint: "text-rose-700 bg-rose-100", glow: "from-rose-200/40", status: "Rejected" },
  { key: "Relieved", label: "Relieved", icon: LogOut, tint: "text-zinc-700 bg-zinc-200", glow: "from-zinc-300/40", status: "Relieved" },
  { key: "Month", label: "Added This Month", icon: CalendarPlus, tint: "text-violet-700 bg-violet-100", glow: "from-violet-200/40", status: null, month: true },
];

export default function DriverDashboard() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const canApprove = ["management", "admin"].includes(role);
  const [d, setD] = useState(null);

  useEffect(() => { api.get("/driver-dashboard").then((r) => setD(r.data)).catch((e) => toast.error(errMsg(e))); }, []);

  const go = (s) => navigate(s ? `/drivers?status=${encodeURIComponent(s)}` : "/drivers");
  const total = d?.counts?.Total || 0;
  const val = (c) => (c.month ? d.this_month : c.key === "Total" ? total : d.counts[c.status] ?? 0);
  const maxB = d ? Math.max(1, ...Object.values(d.by_branch)) : 1;

  return (
    <div className="space-y-6">
      <div className="animate-in-up">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
        <p className="text-sm text-slate-500 mt-1">Your driver hiring command center — here's the pipeline at a glance.</p>
      </div>

      {!d ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-[112px] rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 stagger">
          {CARDS.map((c) => {
            const v = val(c);
            const pct = c.status && total ? Math.round((v / total) * 100) : null;
            const click = c.key === "Documents Submitted" && canApprove ? () => navigate("/driver/approvals") : () => go(c.status);
            return (
              <button key={c.key} onClick={click}
                data-testid={`driver-stat-${c.key.toLowerCase().replace(/ /g, "-")}`}
                className="relative overflow-hidden bg-white rounded-xl border border-slate-200/80 p-5 text-left shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-slate-300 transition-all duration-200 group">
                <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full bg-gradient-to-br ${c.glow} to-transparent blur-2xl group-hover:scale-125 transition-transform duration-500`} aria-hidden />
                <div className="relative flex items-start justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.tint}`}><c.icon className="w-5 h-5" /></div>
                  {pct !== null && <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 border border-slate-100 rounded-full px-2 py-0.5">{pct}%</span>}
                </div>
                <div className="relative mt-3">
                  <div className="text-3xl font-bold font-display text-slate-900 tabular-nums">{v}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {d && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
            <h3 className="font-display font-semibold text-slate-800 mb-4 flex items-center gap-2"><MapPin className="w-4 h-4 text-blue-600" /> Drivers by Branch</h3>
            <div className="space-y-3">
              {Object.entries(d.by_branch).map(([b, n]) => (
                <div key={b} className="flex items-center gap-3">
                  <div className="w-20 sm:w-28 text-xs sm:text-sm text-slate-600 shrink-0">{b}</div>
                  <div className="flex-1 h-7 bg-slate-50 rounded-lg overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-end px-2 text-xs font-semibold text-white min-w-[28px]" style={{ width: `${Math.max(6, (n / maxB) * 100)}%` }}>{n}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
            <h3 className="font-display font-semibold text-slate-800 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" /> Licence Alerts</h3>
            <div className="space-y-3">
              <div className="rounded-xl bg-rose-50 border border-rose-100 p-4"><div className="text-xs font-medium text-rose-600">Expired</div><div className="text-3xl font-bold font-display text-rose-700 tabular-nums">{d.licence_expired}</div></div>
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-4"><div className="text-xs font-medium text-amber-600">Expiring in 30 days</div><div className="text-3xl font-bold font-display text-amber-700 tabular-nums">{d.licence_expiring}</div></div>
            </div>
          </div>
        </div>
      )}

      {d && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ListCard title="Pending Approvals" icon={ClipboardCheck} iconCls="text-orange-500" rows={d.pending} navigate={navigate}
            empty={<><CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" /><p className="text-sm font-medium text-slate-600">You're all caught up</p><p className="text-xs text-slate-400">No drivers waiting for approval.</p></>}
            sub={(r) => `${r.branch || "No branch"} · submitted ${timeAgo(r.updated_at)}`}
            action={canApprove && d.pending.length > 0 ? () => navigate("/driver/approvals") : null} />
          <ListCard title="Recently Added" icon={Clock} iconCls="text-blue-600" rows={d.recent} navigate={navigate}
            empty={<p className="text-sm text-slate-400">No drivers yet.</p>}
            sub={(r) => `${r.branch || "No branch"} · added ${timeAgo(r.created_at)}${r.created_by_name ? ` by ${r.created_by_name}` : ""}`} />
        </div>
      )}
    </div>
  );
}

function ListCard({ title, icon: Icon, iconCls, rows, empty, navigate, sub, action }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-slate-800 flex items-center gap-2"><Icon className={`w-4 h-4 ${iconCls}`} /> {title}</h3>
        {action && <Button variant="ghost" size="sm" className="text-blue-600 h-7 hover:text-blue-700 hover:bg-blue-50" onClick={action}>View all</Button>}
      </div>
      {rows.length === 0 ? <div className="py-8 text-center">{empty}</div> : (
        <div className="space-y-1 stagger">
          {rows.slice(0, 6).map((r) => (
            <button key={r.id} onClick={() => navigate(`/drivers/${r.id}`)} className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 text-left transition-colors">
              <InitialsAvatar name={r.name} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-800 truncate">{r.name}</div>
                <div className="text-xs text-slate-500 truncate">{sub(r)}</div>
              </div>
              <DriverStatus status={r.status} />
              <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
