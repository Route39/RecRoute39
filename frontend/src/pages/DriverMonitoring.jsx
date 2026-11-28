import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Skeleton, InitialsAvatar } from "@/components/Primitives";
import { toast } from "sonner";
import { errMsg } from "@/components/DriverBits";

const COLS = [
  ["added", "Added"], ["link_sent", "Link Sent"], ["submitted", "Submitted"],
  ["verified", "Verified"], ["active", "Active"], ["rejected", "Rejected"],
];

export default function DriverMonitoring() {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get("/driver-monitoring").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); }); }, []);

  if (rows === null) return <Skeleton className="h-64 w-full max-w-6xl" />;
  const tot = Object.fromEntries(COLS.map(([k]) => [k, rows.reduce((a, r) => a + (r[k] || 0), 0)]));
  const conv = (r) => (r.added ? Math.round((r.active / r.added) * 100) : 0);

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Driver HR Monitoring</h1>
        <p className="text-sm text-slate-500">How many drivers each HR has added and moved through onboarding</p>
      </div>

      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {COLS.map(([k, l]) => (
          <div key={k} className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
            <div className="text-xs text-slate-500">{l}</div>
            <div className="text-xl font-semibold text-slate-900">{tot[k]}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-medium">HR</th>
              {COLS.map(([k, l]) => <th key={k} className="px-4 py-3 font-medium text-center">{l}</th>)}
              <th className="px-4 py-3 font-medium">Conversion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <InitialsAvatar name={r.name} size="sm" />
                    <div><div className="font-medium text-slate-900">{r.name}</div><div className="text-xs text-slate-500 capitalize">{r.role}</div></div>
                  </div>
                </td>
                {COLS.map(([k]) => (
                  <td key={k} className={`px-4 py-3 text-center font-medium ${k === "active" ? "text-emerald-700" : k === "rejected" ? "text-red-600" : "text-slate-800"}`}>{r[k]}</td>
                ))}
                <td className="px-4 py-3 w-40">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full"><div className="h-1.5 bg-emerald-500 rounded-full" style={{ width: `${conv(r)}%` }} /></div>
                    <span className="text-xs font-medium text-slate-600 w-9 text-right">{conv(r)}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
