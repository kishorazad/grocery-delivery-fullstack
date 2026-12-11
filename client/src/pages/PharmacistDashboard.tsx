import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../config/api";
import { useAuth } from "../context/AuthContext";

type Profile = { registrationNumber: string; pharmacyCouncil: string; registrationState: string; contactPhone: string; status: string; rejectionReason?: string | null; reviewedAt?: string | null };

export default function PharmacistDashboard() {
    const { user } = useAuth();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [form, setForm] = useState({ registrationNumber: "", pharmacyCouncil: "", registrationState: "", contactPhone: user?.phone || "" });
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const load = async () => { try { const { data } = await api.get("/pharmacists/me"); setProfile(data.profile); if (data.profile) setForm({ registrationNumber: data.profile.registrationNumber, pharmacyCouncil: data.profile.pharmacyCouncil, registrationState: data.profile.registrationState, contactPhone: data.profile.contactPhone }); } catch (e: any) { setError(e?.response?.data?.message || "Unable to load pharmacist profile"); } finally { setLoading(false); } };
    useEffect(() => { void load(); }, []);
    const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setError(""); try { await api.post("/pharmacists/apply", form); await load(); } catch (e: any) { setError(e?.response?.data?.message || "Application could not be submitted"); } finally { setBusy(false); } };
    if (loading) return <div className="p-8">Loading pharmacist workspace…</div>;
    return <main className="min-h-screen bg-gray-50 px-4 py-8"><div className="mx-auto max-w-3xl space-y-6"><div><p className="text-sm font-semibold text-green-700">PILLNOW · PHARMACIST PORTAL</p><h1 className="mt-2 text-3xl font-bold">Welcome, {user?.name}</h1><p className="mt-1 text-gray-600">Apply for pharmacist access using your current PillNow account.</p></div>
    {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {profile?.status === "VERIFIED" ? <section className="rounded-2xl border bg-white p-6"><p className="font-semibold text-green-700">Your pharmacist profile is verified.</p><p className="mt-2 text-sm text-gray-600">Registration: {profile.registrationNumber} · {profile.pharmacyCouncil}, {profile.registrationState}</p><div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Prescription review and dispensing tools are not enabled yet. They will be activated after private prescription storage and audit controls are configured.</div></section> :
    <section className="rounded-2xl border bg-white p-6"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Pharmacist verification</h2>{profile && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{profile.status}</span>}</div>{profile?.status === "PENDING" && <p className="mb-4 text-sm text-gray-600">Your application is awaiting admin verification. You can review the details below.</p>}{profile?.status === "REJECTED" && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Application needs correction: {profile.rejectionReason}</p>}
    <form onSubmit={submit} className="space-y-4">{([{key:"registrationNumber",label:"Pharmacist registration number",placeholder:"Enter registration number"},{key:"pharmacyCouncil",label:"Pharmacy council",placeholder:"e.g. State Pharmacy Council"},{key:"registrationState",label:"Registration state",placeholder:"Enter state"},{key:"contactPhone",label:"Contact phone",placeholder:"Enter phone number"}] as const).map(f=><label key={f.key} className="block text-sm font-medium">{f.label}<input required value={form[f.key]} onChange={e=>setForm(old=>({...old,[f.key]:e.target.value}))} placeholder={f.placeholder} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"/></label>)}<button disabled={busy || profile?.status === "PENDING"} className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy?"Submitting…":profile?.status==="PENDING"?"Awaiting verification":"Submit for verification"}</button></form></section>}
    <Link to="/" className="inline-block text-sm text-green-700 underline">Back to PillNow</Link></div></main>;
}
