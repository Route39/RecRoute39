import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Undo2, XCircle, Eye, ClipboardCheck, Phone, MapPin, Loader2, FileText } from "lucide-react";
import { toast } from "sonner";
import { DOC_LABELS, errMsg } from "@/components/DriverBits";

const mask = (v, n = 4) => (v ? `•••• ${String(v).slice(-n)}` : "—");
const fmtD = (v) => { const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : v || "—"; };

export default function DriverApprovals() {
  const [rows, setRows] = useState(null);
  const load = () => api.get("/driver-approvals").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Driver Approvals</h1>
        <p className="text-sm text-slate-500">Drivers who submitted their documents and are waiting for verification</p>
      </div>
      {rows === null ? <Skeleton className="h-48 w-full" /> : rows.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="All caught up" description="No drivers waiting for approval." />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">{rows.map((d) => <ApprovalCard key={d.id} d={d} onDone={load} />)}</div>
      )}
    </div>
  );
}

function ApprovalCard({ d, onDone }) {
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const total = Object.keys(DOC_LABELS).length;
  const up = Object.keys(d.documents || {}).length;
  const na = Object.keys(d.doc_reasons || {}).length;

  const decide = async (decision) => {
    if (decision !== "Approve" && !note.trim()) return toast.error("Please add a note / reason");
    if (!window.confirm(`${decision} ${d.name}?`)) return;
    setBusy(decision);
    try {
      await api.post(`/drivers/${d.id}/decision`, { decision, note: note.trim() || null });
      toast.success(`${d.name}: ${decision} done`);
      onDone();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(""); }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 flex items-start gap-3">
        <InitialsAvatar name={d.name} />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-900">{d.name}</div>
          <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1 mt-1">
            <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{d.phone}</span>
            <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{d.branch || "—"}</span>
            <span>{d.experience || "—"}</span>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate(`/drivers/${d.id}`)}><Eye className="w-4 h-4 mr-1" />Profile</Button>
      </div>

      <div className="px-5 grid grid-cols-2 gap-3 text-sm">
        <Info label="Licence No" value={d.licence_no} />
        <Info label="Licence Expiry" value={fmtD(d.licence_expiry)} />
        <Info label="Aadhaar" value={mask(d.aadhaar_no)} />
        <Info label="Bank A/C" value={`${mask(d.bank_account)}${d.ifsc ? ` · ${d.ifsc}` : ""}`} />
      </div>

      <div className="mx-5 mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 flex items-center gap-3">
        <FileText className="w-4 h-4 text-slate-400" />
        <span><b className="text-emerald-700">{up}</b> uploaded</span>
        <span><b className="text-amber-700">{na}</b> not available</span>
        <span><b className="text-slate-500">{total - up - na}</b> missing</span>
      </div>

      <div className="p-5 mt-auto space-y-3">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (required for Send Back / Reject)" />
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => decide("Approve")} disabled={!!busy} className="bg-emerald-600 hover:bg-emerald-700">
            {busy === "Approve" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4 mr-1" />Approve</>}
          </Button>
          <Button variant="outline" onClick={() => decide("Send Back")} disabled={!!busy} className="text-amber-700 border-amber-200 hover:bg-amber-50">
            {busy === "Send Back" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Undo2 className="w-4 h-4 mr-1" />Send Back</>}
          </Button>
          <Button variant="outline" onClick={() => decide("Reject")} disabled={!!busy} className="text-red-600 border-red-200 hover:bg-red-50">
            {busy === "Reject" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><XCircle className="w-4 h-4 mr-1" />Reject</>}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</div>
      <div className="text-slate-900 truncate">{value || "—"}</div>
    </div>
  );
}
