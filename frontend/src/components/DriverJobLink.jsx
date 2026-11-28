import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { errMsg, SEL } from "@/components/DriverBits";

export default function DriverJobLink({ driver, onChange }) {
  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get("/driver-jobs").then((r) => setJobs(r.data)).catch(() => {}); }, []);
  const change = async (e) => {
    setBusy(true);
    try {
      const r = await api.put(`/drivers/${driver.id}/job`, { job_id: e.target.value || null });
      onChange(r.data); toast.success(e.target.value ? "Job linked" : "Job unlinked");
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
      <h2 className="font-semibold text-slate-900">Linked Job</h2>
      <select value={driver.job_id || ""} onChange={change} disabled={busy} className={SEL}>
        <option value="">No job linked</option>
        {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}{j.branch ? ` · ${j.branch}` : ""}{j.status === "Closed" ? " (Closed)" : ""}</option>)}
      </select>
    </div>
  );
}
