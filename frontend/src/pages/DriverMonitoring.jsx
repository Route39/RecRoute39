import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { errMsg } from "@/components/DriverBits";

const METRICS = [
  { key: "added", label: "Added", color: "text-slate-700", bar: "bg-slate-400" },
  { key: "link_sent", label: "Link Sent", color: "text-amber-600", bar: "bg-amber-500" },
  { key: "submitted", label: "Submitted", color: "text-blue-600", bar: "bg-blue-500" },
  { key: "verified", label: "Verified", color: "text-indigo-600", bar: "bg-indigo-500" },
  { key: "active", label: "Active", color: "text-emerald-600", bar: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", color: "text-rose-600", bar: "bg-rose-500" },
];

export default function DriverMonitoring() {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get("/driver-monitoring").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); }); }, []);

  const tot = rows ? Object.fromEntries(METRICS.map((m) => [m.key, rows.reduce((a, r) => a + (r[m.key] || 0), 0)])) : {};
  const conv = (r) => (r.added ? Math.round((r.active / r.added) * 100) : 0);

  return (
    <div className="space-y-5">
      <div className="animate-in-up">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Driver HR Monitoring</h1>
        <p className="text-sm text-slate-500 mt-1">Track each HR's contribution across driver onboarding.</p>
      </div>

      {rows && rows.length > 0 && (
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 stagger">
          {METRICS.map((m) => (
            <div key={m.key} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
              <div className={`text-2xl font-bold font-display tabular-nums ${m.color}`}>{tot[m.key]}</div>
              <div className="text-xs text-slate-500 mt-0.5">{m.label}</div>
            </div>
          ))}
        </div>
      )}

      {!rows ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-xl" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title="No HR activity yet" description="Driver numbers per HR will appear here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger">
          {rows.map((h) => {
            const max = Math.max(1, h.added || 0);
            return (
              <div key={h.id} className="bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 p-5">
                <div className="flex items-center gap-3 mb-5">
                  <InitialsAvatar name={h.name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-semibold text-slate-800">{h.name}</div>
                    <div className="text-xs text-slate-400 capitalize">{h.role}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold font-display text-blue-600 tabular-nums">{h.added || 0}</div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wide">Drivers</div>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {METRICS.map((m) => (
                    <div key={m.key} className="flex items-center gap-3">
                      <div className="w-20 text-xs text-slate-500 shrink-0">{m.label}</div>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${m.bar} origin-left`} style={{ width: `${((h[m.key] || 0) / max) * 100}%`, animation: "grow-w 0.7s ease-out both" }} />
                      </div>
                      <div className={`w-6 text-right text-sm font-semibold tabular-nums ${m.color}`}>{h[m.key] || 0}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Conversion (Active ÷ Added)</span>
                  <span className="font-semibold text-emerald-600">{conv(h)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
