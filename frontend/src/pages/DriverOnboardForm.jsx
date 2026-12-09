import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Camera, Image as ImageIcon, CheckCircle2, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { BRANCHES, DOC_LABELS, errMsg, Field, SEL, cleanVal, lengthError } from "@/components/DriverBits";

const STEPS = [
  { title: "Personal Details", required: ["address", "branch"],
    fields: [["alt_phone", "Alternate Mobile", "tel"], ["dob", "Date of Birth", "date"], ["address", "Full Address *", "text"], ["branch", "Branch *", "branch"]],
    docs: ["photo"] },
  { title: "Driving Licence", required: ["licence_no", "licence_expiry"],
    fields: [["licence_no", "Licence Number *", "text"], ["licence_expiry", "Licence Expiry Date *", "date"], ["badge_no", "Badge Number (if any)", "text"]],
    docs: ["licence_front", "licence_back", "badge"] },
  { title: "ID Proofs", required: ["aadhaar_no"],
    fields: [["aadhaar_no", "Aadhaar / Passport / National ID *", "text"], ["pan_no", "PAN / Tax ID", "text"]],
    docs: ["aadhaar_front", "aadhaar_back", "pan"] },
  { title: "Bank Details", required: ["bank_account", "ifsc"],
    fields: [["bank_name", "Bank Name", "text"], ["bank_account", "Account Number *", "text"], ["ifsc", "IFSC / SWIFT / IBAN *", "text"]],
    docs: ["passbook"] },
  { title: "Emergency Contact & Experience", required: ["emergency_name", "emergency_phone", "experience"],
    fields: [["emergency_name", "Emergency Contact Name *", "text"], ["emergency_relation", "Relation", "text"],
             ["emergency_phone", "Emergency Contact Mobile *", "tel"], ["experience", "Experience *", "experience"],
             ["previous_platform", "Previous Platform (Ola / Uber / Rapido etc.)", "text"]],
    docs: ["police_verification"] },
];

export default function DriverOnboardForm() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const load = (first = false) => api.get(`/driver-onboard/${token}`)
    .then((r) => { setData(r.data); setForm((prev) => prev || r.data); if (first && r.data.submitted) setDone(true); })
    .catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(true); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <Shell><div className="text-center text-red-600 py-10">{err}</div></Shell>;
  if (!data || !form) return <Shell><div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div></Shell>;

  if (done) return (
    <Shell>
      <div className="text-center py-10 space-y-3">
        <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
        <h2 className="text-xl font-semibold">Thank you, {data.name}!</h2>
        <p className="text-slate-600 text-sm">Your details are submitted. Our team will verify and contact you. For any changes, please contact Route39 HR.</p>
      </div>
    </Shell>
  );

  const S = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const setF = (k) => (e) => setForm({ ...form, [k]: cleanVal(k, e.target.value) });

  const next = async () => {
    for (const k of S.required) if (!String(form[k] || "").trim()) return toast.error("Please fill all required (*) fields");
    for (const t of S.docs) if (data.required_docs.includes(t) && !data.documents[t] && !data.doc_reasons[t])
      return toast.error(`Upload ${DOC_LABELS[t]} or give a reason`);
    { const le = lengthError(form, S.fields.map(([k]) => k)); if (le) return toast.error(le); }
    if (isLast && !window.confirm("Submit your application now? Please check all your details before submitting.")) return;
    setSaving(true);
    try {
      const body = Object.fromEntries(S.fields.map(([k]) => [k, form[k] ? String(form[k]).trim() : null]));
      await api.post(`/driver-onboard/${token}`, body);
      if (isLast) { await api.post(`/driver-onboard/${token}/submit`); setDone(true); }
      else { setStep(step + 1); window.scrollTo(0, 0); }
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Shell>
      <div className="mb-4">
        <div className="text-sm text-slate-500">Hi {data.name}</div>
        <div className="flex items-center justify-between mt-1">
          <h2 className="text-lg font-semibold">{S.title}</h2>
          <span className="text-xs text-slate-500">Step {step + 1} of {STEPS.length}</span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full mt-2"><div className="h-1.5 bg-blue-600 rounded-full transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      </div>

      {data.send_back_note && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <div className="font-semibold">Your application was sent back. Please correct and resubmit:</div>
          <div className="mt-1 whitespace-pre-wrap">{data.send_back_note}</div>
        </div>
      )}
      <div className="space-y-3">
        {S.fields.map(([k, label, type]) => (
          <Field key={k} label={label}>
            {type === "branch" ? (
              <select value={form[k] || ""} onChange={setF(k)} className={SEL}><option value="">Select branch</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
            ) : type === "experience" ? (
              <select value={form[k] || ""} onChange={setF(k)} className={SEL}><option value="">Select</option><option>Fresher</option><option>Experienced</option></select>
            ) : (
              <Input type={type} inputMode={type === "tel" ? "numeric" : undefined} value={form[k] || ""} onChange={setF(k)} />
            )}
          </Field>
        ))}
        {S.docs.map((t) => (
          <DocUpload key={t} token={token} type={t} doc={data.documents[t]} reason={data.doc_reasons[t]}
            required={data.required_docs.includes(t)} onChange={() => load(false)} />
        ))}
      </div>

      <div className="flex justify-between gap-2 mt-6">
        <Button variant="outline" disabled={step === 0 || saving} onClick={() => setStep(step - 1)}><ChevronLeft className="w-4 h-4 mr-1" />Back</Button>
        <Button onClick={next} disabled={saving}>
          {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
          {isLast ? "Submit" : <>Next<ChevronRight className="w-4 h-4 ml-1" /></>}
        </Button>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-4"><div className="text-2xl font-bold text-blue-700">Route39</div><div className="text-sm text-slate-500">Driver Onboarding</div></div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">{children}</div>
      </div>
    </div>
  );
}

function DocUpload({ token, type, doc, reason, required, onChange }) {
  const gal = useRef(null);
  const cam = useRef(null);
  const [busy, setBusy] = useState(false);
  const [na, setNa] = useState(!!reason && !doc);
  const [txt, setTxt] = useState(reason || "");
  useEffect(() => { setNa(!!reason && !doc); setTxt(reason || ""); }, [reason, doc]);
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/driver-onboard/${token}/doc/${type}`); toast.success("Removed"); onChange(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const post = async (fd, msg) => {
    setBusy(true);
    try { await api.post(`/driver-onboard/${token}/doc`, fd); toast.success(msg); onChange(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const upload = (file) => {
    if (!file) return;
    if (file.size === 0) return toast.error("The file is empty, please choose another");
    if (file.size > 10 * 1024 * 1024) return toast.error("File must be under 10 MB");
    const fd = new FormData(); fd.append("doc_type", type); fd.append("file", file);
    setNa(false); setTxt(""); post(fd, "Uploaded");
  };
  const saveReason = () => {
    if (!txt.trim()) return toast.error("Enter a reason");
    const fd = new FormData(); fd.append("doc_type", type); fd.append("reason", txt.trim());
    post(fd, "Reason saved");
  };

  return (
    <div className="border border-slate-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{DOC_LABELS[type]}{required && <span className="text-red-500"> *</span>}</span>
        {doc && <span className="text-xs text-emerald-700 inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Uploaded</span>}
        {!doc && reason && <span className="text-xs text-amber-700">Not available</span>}
      </div>
      {(doc || reason) && (
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs text-slate-500 truncate">{doc ? doc.filename : `Reason: ${reason}`}</div>
          <button type="button" disabled={busy} onClick={remove} className="text-xs font-medium text-red-600 hover:text-red-700 shrink-0">Remove</button>
        </div>
      )}
      {!na && (
        <div className="flex gap-2 items-center">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => gal.current.click()}><ImageIcon className="w-4 h-4 mr-1" />Gallery</Button>
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => cam.current.click()}><Camera className="w-4 h-4 mr-1" />Camera</Button>
          {busy && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
        </div>
      )}
      <input ref={gal} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
      <label className="flex items-center gap-2 text-xs text-slate-600">
        <input type="checkbox" checked={na} onChange={(e) => setNa(e.target.checked)} />I don't have this document
      </label>
      {na && (
        <div className="flex gap-2">
          <Input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Reason (e.g. applied, will give later)" />
          <Button type="button" size="sm" onClick={saveReason} disabled={busy}>Save</Button>
        </div>
      )}
    </div>
  );
}
