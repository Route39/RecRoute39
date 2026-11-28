import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Skeleton, InitialsAvatar } from "@/components/Primitives";
import { Truck, UserPlus, ClipboardCheck, CheckCircle2, AlertTriangle, MapPin, ArrowRight, Clock } from "lucide-react";
import { toast } from "sonner";
import { DRIVER_STATUSES, DriverStatus, errMsg } from "@/components/DriverBits";

const fmt = (v) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");

export default function DriverDashboard() {
  const navigate = useNavigate();
  const { role } = useAuth();
  const canApprove = ["management", "admin"].includes(role);
  const [d, setD] = useState(null);

  useEffect(() => { api.get("/driver-dashboard").then((r) => setD(r.data)).catch((e) => toast.error(errMsg(e))); }, []);

  if (!d) return <div className="space-y-4 max-w-7xl"><Skeleton className="h-28 w-full" /><Skeleton className="h-64 w-full" /></div>;
  const c = d.counts;
  const maxB = Math.max(1, ...Object.values(d.by_branch));
  const go = (s) => navigate(s ? `/drivers?status=${encodeURIComponent(s)}` : "/drivers");

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Driver Dashboard</h1>
          <p className="text-sm text-slate-500">Driver hiring and onboarding overview</p>
        </div>
        <button onClick={() => go("")} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700">
          View all drivers<ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={Truck} color="bg-blue-50 text-blue-600" label="Total Drivers" value={c.Total} onClick={() => go("")} />
        <Kpi icon={UserPlus} color="bg-violet-50 text-violet-600" label="Added This Month" value={d.this_month} onClick={() => go("")} />
        <Kpi icon={ClipboardCheck} color="bg-amber-50 text-amber-600" label="Pending Approval" value={c["Documents Submitted"]}
          onClick={() => (canApprove ? navigate("/driver/approvals") : go("Documents Submitted"))} />
        <Kpi icon={CheckCircle2} color="bg-emerald-50 text-emerald-600" label="Active Drivers" value={c.Active} onClick={() => go("Active")} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-4">Onboarding Pipeline</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {DRIVER_STATUSES.map((s, i) => {
            const n = c[s] || 0;
            const pct = c.Total ? Math.round((n / c.Total) * 100) : 0;
            return (
              <button key={s} onClick={() => go(s)} className="text-left rounded-xl border border-slate-200 p-3 hover:border-blue-400 hover:shadow-sm transition">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                  <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-[10px]">{i + 1}</span>{s}
                </div>
                <div className="text-2xl font-semibold text-slate-900 mt-1">{n}</div>
                <div className="h-1 bg-slate-100 rounded-full mt-2"><div className="h-1 bg-blue-500 rounded-full" style={{ width: `${pct}%` }} /></div>
                <div className="text-[11px] text-slate-400 mt-1">{pct}% of total</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" />Drivers by Branch</h2>
          <div className="space-y-3">
            {Object.entries(d.by_branch).map(([b, n]) => (
              <div key={b} className="flex items-center gap-3">
                <div className="w-28 text-sm text-slate-600 shrink-0">{b}</div>
                <div className="flex-1 h-7 bg-slate-50 rounded-lg overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-end px-2 text-xs font-semibold text-white min-w-[28px]"
                    style={{ width: `${Math.max(6, (n / maxB) * 100)}%` }}>{n}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-slate-400" />Licence Alerts</h2>
          <div className="space-y-3">
            <div className="rounded-xl bg-red-50 p-4"><div className="text-xs font-medium text-red-600">Expired</div><div className="text-2xl font-semibold text-red-700">{d.licence_expired}</div></div>
            <div className="rounded-xl bg-amber-50 p-4"><div className="text-xs font-medium text-amber-600">Expiring in 30 days</div><div className="text-2xl font-semibold text-amber-700">{d.licence_expiring}</div></div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <ListCard title="Recently Added" icon={Clock} rows={d.recent} empty="No drivers yet" navigate={navigate} sub={(r) => `Added ${fmt(r.created_at)}${r.created_by_name ? ` · ${r.created_by_name}` : ""}`} />
        <ListCard title="Waiting for Approval" icon={ClipboardCheck} rows={d.pending} empty="Nothing pending" navigate={navigate} sub={(r) => `Submitted ${fmt(r.updated_at)}`}
          action={canApprove && d.pending.length > 0 ? () => navigate("/driver/approvals") : null} />
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, color, label, value, onClick }) {
  return (
    <button onClick={onClick} className="text-left bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md hover:border-blue-300 transition">
      <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></span>
      <div className="text-2xl font-semibold text-slate-900 mt-3">{value ?? 0}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </button>
  );
}

function ListCard({ title, icon: Icon, rows, empty, navigate, sub, action }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Icon className="w-4 h-4 text-slate-400" />{title}</h2>
        {action && <button onClick={action} className="text-xs font-medium text-blue-600 hover:underline">Review all</button>}
      </div>
      {rows.length === 0 ? <div className="text-sm text-slate-400 py-6 text-center">{empty}</div> : (
        <div className="divide-y divide-slate-100">
          {rows.map((r) => (
            <button key={r.id} onClick={() => navigate(`/drivers/${r.id}`)} className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-slate-50 rounded-lg px-1">
              <InitialsAvatar name={r.name} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{r.name} <span className="text-slate-400 font-normal">· {r.branch || "No branch"}</span></div>
                <div className="text-xs text-slate-500 truncate">{sub(r)}</div>
              </div>
              <DriverStatus status={r.status} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
