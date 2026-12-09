import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Upload, Camera, Eye, Download, Trash2, Loader2, FileText, ImagePlus, CheckCircle2, AlertCircle, CircleDashed, RefreshCw, Star } from "lucide-react";
import { toast } from "sonner";
import { DOC_LABELS, errMsg } from "@/components/DriverBits";

const REQUIRED = ["photo", "licence_front", "aadhaar_front", "passbook"];
const ICON_BTN = "inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 transition";

export default function DriverDocs({ driver, canEdit, onChange }) {
  const types = Object.keys(DOC_LABELS);
  const docs = driver.documents || {};
  const reasons = driver.doc_reasons || {};
  const uploaded = types.filter((t) => docs[t]).length;
  const na = types.filter((t) => !docs[t] && reasons[t]).length;
  const missing = types.length - uploaded - na;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Documents</h2>
          <p className="text-xs text-slate-500 mt-0.5"><Star className="w-3 h-3 inline -mt-0.5 fill-amber-400 text-amber-400" /> Required documents</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill cls="bg-emerald-50 text-emerald-700" icon={CheckCircle2}>{uploaded} Uploaded</Pill>
          <Pill cls="bg-amber-50 text-amber-700" icon={AlertCircle}>{na} Not available</Pill>
          <Pill cls="bg-slate-100 text-slate-600" icon={CircleDashed}>{missing} Missing</Pill>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {types.map((t) => (
          <DocCard key={t} driver={driver} type={t} canEdit={canEdit} onChange={onChange} />
        ))}
      </div>
    </div>
  );
}

function Pill({ cls, icon: Icon, children }) {
  return <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cls}`}><Icon className="w-3.5 h-3.5" />{children}</span>;
}

function DocCard({ driver, type, canEdit, onChange }) {
  const up = useRef(null);
  const cam = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const doc = (driver.documents || {})[type];
  const reason = (driver.doc_reasons || {})[type];
  const required = REQUIRED.includes(type);
  const isImage = doc && (doc.content_type || "").startsWith("image/");
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!doc) { setSrc(""); return undefined; }
    let alive = true; let obj = "";
    api.get(`/drivers/${driver.id}/doc/${type}`, { responseType: "blob" })
      .then((r) => { obj = URL.createObjectURL(r.data); if (alive) setSrc(obj); else URL.revokeObjectURL(obj); })
      .catch(() => { if (alive) setSrc(""); });
    return () => { alive = false; if (obj) URL.revokeObjectURL(obj); };
  }, [driver.id, type, doc?.file_id, doc?.uploaded_at]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveFile = () => {
    if (!src) return toast.error("File is still loading, try again");
    const a = document.createElement("a"); a.href = src; a.download = doc.filename || type;
    document.body.appendChild(a); a.click(); a.remove();
  };

  const upload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("doc_type", type);
    fd.append("file", file);
    setBusy(true);
    try {
      const r = await api.post(`/drivers/${driver.id}/doc`, fd);
      onChange(r.data);
      toast.success(`${DOC_LABELS[type]} uploaded`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${DOC_LABELS[type]}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const r = await api.delete(`/drivers/${driver.id}/doc/${type}`);
      onChange(r.data);
      toast.success("Document deleted");
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const dropProps = canEdit ? {
    onDragOver: (e) => { e.preventDefault(); setDrag(true); },
    onDragLeave: () => setDrag(false),
    onDrop: (e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); },
  } : {};

  const badge = doc
    ? <Pill cls="bg-emerald-50 text-emerald-700" icon={CheckCircle2}>Uploaded</Pill>
    : reason
      ? <Pill cls="bg-amber-50 text-amber-700" icon={AlertCircle}>Not available</Pill>
      : <Pill cls="bg-slate-100 text-slate-500" icon={CircleDashed}>Missing</Pill>;

  return (
    <div className={`group rounded-xl border overflow-hidden flex flex-col transition ${drag ? "border-blue-500 ring-2 ring-blue-200" : "border-slate-200 hover:shadow-md"}`} {...dropProps}>
      {/* Preview */}
      <div className="relative h-36 bg-slate-50 border-b border-slate-100">
        {doc ? (
          isImage ? (
            <a href={src} target="_blank" rel="noreferrer" className="block w-full h-full">
              <img src={src} alt={DOC_LABELS[type]} loading="lazy" className="w-full h-full object-cover" />
            </a>
          ) : (
            <a href={src} target="_blank" rel="noreferrer" className="w-full h-full flex flex-col items-center justify-center text-slate-500 hover:text-blue-600">
              <FileText className="w-10 h-10" /><span className="text-xs mt-1 font-medium">PDF document</span>
            </a>
          )
        ) : (
          <button type="button" disabled={!canEdit || busy} onClick={() => up.current?.click()}
            className="w-full h-full flex flex-col items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50/40 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition">
            <ImagePlus className="w-8 h-8" />
            <span className="text-xs mt-1.5 font-medium">{canEdit ? "Click or drop file to upload" : "No file"}</span>
          </button>
        )}
        {busy && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div>
        )}
      </div>

      {/* Body */}
      <div className="p-3.5 flex flex-col gap-2 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="text-sm font-semibold text-slate-800 flex items-center gap-1">
            {DOC_LABELS[type]}
            {required && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
          </div>
          {badge}
        </div>

        {doc && <div className="text-xs text-slate-500 truncate" title={doc.filename}>{doc.filename}{doc.uploaded_by ? ` · ${doc.uploaded_by}` : ""}</div>}
        {!doc && reason && <div className="text-xs text-amber-700 bg-amber-50 rounded-md px-2 py-1">Reason: {reason}</div>}

        <div className="flex items-center gap-1.5 mt-auto pt-1">
          {doc && (
            <>
              <a className={ICON_BTN} href={src} target="_blank" rel="noreferrer" title="View"><Eye className="w-4 h-4" /></a>
              <button type="button" className={ICON_BTN} onClick={saveFile} title="Download"><Download className="w-4 h-4" /></button>
            </>
          )}
          {canEdit && (
            <>
              <button type="button" className={ICON_BTN} disabled={busy} onClick={() => up.current.click()} title={doc ? "Replace" : "Upload"}>
                {doc ? <RefreshCw className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              </button>
              <button type="button" className={ICON_BTN} disabled={busy} onClick={() => cam.current.click()} title="Take photo"><Camera className="w-4 h-4" /></button>
              {doc && (
                <button type="button" className={`${ICON_BTN} ml-auto hover:!text-red-600 hover:!bg-red-50 hover:!border-red-200`} disabled={busy} onClick={remove} title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <input ref={up} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}
