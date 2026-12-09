import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, timeAgo } from "@/lib/api";
import { Skeleton, EmptyState, InitialsAvatar } from "@/components/Primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { CheckCircle2, XCircle, RotateCcw, Loader2, FileText, MapPin, Phone, GraduationCap, Eye } from "lucide-react";
import { toast } from "sonner";
import { DOC_LABELS, errMsg } from "@/components/DriverBits";

const mask = (v, n = 4) => (v ? `•••• ${String(v).slice(-n)}` : "—");
const fmtD = (v) => { const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : v || "—"; };
const LABEL = { Approve: "approved", Reject: "rejected", "Send Back": "sent back" };

export default function DriverApprovals() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [decision, setDecision] = useState(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.get("/driver-approvals").then((r) => setRows(r.data)).catch((e) => { toast.error(errMsg(e)); setRows([]); });
  useEffect(() => { load(); }, []);

  const decide = async () => {
    if (decision.type !== "Approve" && !comment.trim()) return toast.error("Please add a reason");
    setBusy(true);
    try {
      await api.post(`/drivers/${decision.id}/decision`, { decision: decision.type, note: comment.trim() || null });
      toast.success(`${decision.name} ${LABEL[decision.type]}`);
      setDecision(null); setComment(""); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="animate-in-up">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">Driver Approvals</h1>
        <p className="text-sm text-slate-500 mt-1">Review drivers who submitted their documents for verification.</p>
      </div>

      {!rows ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="You're all caught up" description="No drivers are waiting for approval right now." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger">
          {rows.map((d) => {
            const total = Object.keys(DOC_LABELS).length;
            const up = Object.keys(d.documents || {}).length;
            const na = Object.keys(d.doc_reasons || {}).length;
            return (
              <div key={d.id} className="relative overflow-hidden bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 p-5">
                <div className="absolute top-0 right-0 w-28 h-28 rounded-full bg-orange-100/40 blur-2xl" aria-hidden />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <InitialsAvatar name={d.name} size="md" />
                    <div>
                      <div className="font-display font-semibold text-slate-900">{d.name}</div>
                      <div className="text-sm text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{d.phone}</span>
                        {d.branch && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{d.branch}</span>}
                        {d.experience && <span className="inline-flex items-center gap-1"><GraduationCap className="w-3 h-3" />{d.experience}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(d.updated_at)}</span>
                </div>

                <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 text-sm">
                  <Cell label="Licence No" value={d.licence_no} />
                  <Cell label="Licence Expiry" value={fmtD(d.licence_expiry)} />
                  <Cell label="ID No" value={mask(d.aadhaar_no)} />
                  <Cell label="Bank A/C" value={mask(d.bank_account)} />
                  <Cell label="IFSC / SWIFT" value={d.ifsc} />
                  <Cell label="Prev. Platform" value={d.previous_platform} />
                </div>

                <div className="relative text-xs text-slate-600 mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span><b className="text-emerald-700">{up}</b> uploaded</span>
                  <span><b className="text-amber-700">{na}</b> not available</span>
                  <span><b className="text-slate-500">{total - up - na}</b> missing</span>
                </div>

                <div className="relative flex flex-wrap items-center gap-2 mt-4">
                  <div className="text-xs text-slate-400 w-full sm:w-auto sm:mr-auto">{d.created_by_name ? `Added by ${d.created_by_name}` : ""}</div>
                  <Button variant="outline" size="sm" onClick={() => navigate(`/drivers/${d.id}`)} className="gap-1.5"><Eye className="w-4 h-4" /> Review</Button>
                  <Button size="sm" onClick={() => setDecision({ id: d.id, name: d.name, type: "Approve" })} className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"><CheckCircle2 className="w-4 h-4" /> Approve</Button>
                  <Button size="sm" variant="outline" title="Reject" onClick={() => setDecision({ id: d.id, name: d.name, type: "Reject" })} className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"><XCircle className="w-4 h-4" /></Button>
                  <Button size="sm" variant="outline" title="Send Back" onClick={() => setDecision({ id: d.id, name: d.name, type: "Send Back" })}><RotateCcw className="w-4 h-4" /></Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!decision} onOpenChange={(o) => { if (!o) { setDecision(null); setComment(""); } }}>
        <DialogContent className="bg-white">
          <DialogHeader><DialogTitle className="font-display">{decision?.type} {decision?.name}</DialogTitle><DialogDescription>This decision is recorded with your name, date and time.</DialogDescription></DialogHeader>
          <div className="space-y-1.5 py-2"><Label>Comment{decision?.type !== "Approve" && " *"}</Label><Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder={decision?.type === "Approve" ? "Optional" : "Reason is required"} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDecision(null)}>Cancel</Button>
            <Button onClick={decide} disabled={busy} className={decision?.type === "Reject" ? "bg-rose-600 hover:bg-rose-700" : decision?.type === "Approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-600 hover:bg-blue-700"}>{busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Cell({ label, value }) {
  return <div><div className="text-xs text-slate-400">{label}</div><div className="font-medium text-slate-800 truncate">{value || "—"}</div></div>;
}
