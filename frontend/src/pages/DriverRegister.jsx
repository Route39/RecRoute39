import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { BRANCHES } from "@/components/DriverBits";

const CLS = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200";

export default function DriverRegister() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", phone: "", branch: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    const n = f.phone.replace(/\D/g, "").length;
    if (!f.name.trim() || !f.branch) return setErr("Please fill all fields");
    if (n < 10 || n > 15) return setErr("Enter a valid mobile number (10-15 digits)");
    setBusy(true);
    try { const { data } = await api.post("/driver-register", f); nav(data.path, { replace: true }); }
    catch (x) { const d = x?.response?.data?.detail; setErr(typeof d === "string" ? d : "Could not register. Please try again."); }
    finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-slate-50 grid place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Join Route39 as a Driver</h1>
          <p className="text-sm text-slate-500">Enter your details to start your application.</p>
        </div>
        <div className="space-y-1"><label className="text-sm font-medium">Full name *</label>
          <input className={CLS} value={f.name} onChange={set("name")} maxLength={100} /></div>
        <div className="space-y-1"><label className="text-sm font-medium">Mobile number *</label>
          <input className={CLS} type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="Add country code if outside India" /></div>
        <div className="space-y-1"><label className="text-sm font-medium">Branch *</label>
          <select className={CLS} value={f.branch} onChange={set("branch")}>
            <option value="">Select branch</option>
            {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
          </select></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-[#d62828] text-white py-2.5 text-sm font-semibold disabled:opacity-60">{busy ? "Please wait..." : "Continue"}</button>
      </form>
    </div>
  );
}
