import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Pill, Info, AlertTriangle, Clock3, Package, ChevronRight, Search } from 'lucide-react';
import api from '../config/api';

type Medicine = {
  medicine_id: string; medicine_name: string; manufacturer?: string | null;
  dosage_form?: string | null; pack_size?: string | null; composition?: string | null;
  prescription_status?: string | null; is_discontinued?: boolean | null;
  chemical_class?: string | null; therapeutic_class?: string | null; action_class?: string | null;
  habit_forming?: string | null; generic_names?: string | null; description?: string | null;
  uses?: string | null; benefits?: string | null; side_effects?: string | null;
  how_to_use?: string | null; storage?: string | null; seo_slug?: string | null;
  seo_title?: string | null; meta_description?: string | null; image_url?: string | null;
  price_reference?: string | null; selling_price?: number | null; mrp?: number | null;
  stock?: number | null;
};
type RelatedMedicine = Pick<Medicine, 'medicine_id'|'medicine_name'|'manufacturer'|'dosage_form'|'pack_size'|'seo_slug'|'composition'>;

const clean = (v?: string | null) => (v || '').trim();
const sections = [
  { id: 'overview', title: 'Overview', field: 'description' as const, icon: Info },
  { id: 'uses', title: 'Uses', field: 'uses' as const, icon: Pill },
  { id: 'benefits', title: 'Benefits', field: 'benefits' as const, icon: ShieldCheck },
  { id: 'side-effects', title: 'Side effects', field: 'side_effects' as const, icon: AlertTriangle },
  { id: 'how-to-use', title: 'How to use', field: 'how_to_use' as const, icon: Clock3 },
  { id: 'storage', title: 'Storage', field: 'storage' as const, icon: Package },
];

export default function MedicineInformationPage() {
  const { slug = '' } = useParams();
  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [related, setRelated] = useState<RelatedMedicine[]>([]);
  const [contentApproved, setContentApproved] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setMedicine(null); setRelated([]); setContentApproved(false);
    api.get('/medicine-information/' + encodeURIComponent(slug))
      .then(async response => {
        if (!active) return;
        const item: Medicine = response.data.medicine;
        setMedicine(item);
        setContentApproved(response.data.content_approved === true);
        document.title = item.seo_title || item.medicine_name + ' - Medicine Information | PillNow';
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'description'); document.head.appendChild(meta); }
        meta.setAttribute('content', item.meta_description || ('Learn about ' + item.medicine_name + ', its uses, precautions and storage.'));
        try {
          const relatedResponse = await api.get('/medicine-information/' + encodeURIComponent(slug) + '/related');
          if (active) setRelated(relatedResponse.data.medicines || []);
        } catch { /* Related products are optional; keep the main medicine page usable. */ }
      })
      .catch(() => { if (active) setError('This medicine information page is not available. It may not have been reviewed and published yet.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  const availableSections = useMemo(() => sections.filter(section => clean(medicine?.[section.field])), [medicine]);

  if (loading) return <main className="min-h-screen bg-slate-50 p-8 text-center text-slate-600">Loading medicine information…</main>;
  if (error || !medicine) return <main className="min-h-screen bg-slate-50 px-4 py-16"><div className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm"><h1 className="text-2xl font-bold text-slate-900">Medicine information unavailable</h1><p className="mt-3 text-slate-600">{error}</p><Link to="/search" className="mt-6 inline-flex items-center gap-2 font-semibold text-emerald-700"><ArrowLeft size={17}/> Back to search</Link></div></main>;

  return (
    <main className="min-h-screen bg-[#f7f8f6] text-slate-800">
      <div className="border-b bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3"><Link to="/" className="text-xl font-extrabold tracking-tight"><span className="text-orange-500">Pill</span>Now</Link><Link to="/search" className="flex items-center gap-2 rounded-full border px-4 py-2 text-sm text-slate-600 hover:border-emerald-600"><Search size={16}/> Search medicines</Link></div></div>
      <div className="mx-auto max-w-7xl px-4 py-5">
        <nav className="mb-5 flex items-center gap-2 text-sm text-slate-500"><Link to="/" className="hover:text-emerald-700">Home</Link><ChevronRight size={14}/><Link to="/search" className="hover:text-emerald-700">Medicines</Link><ChevronRight size={14}/><span className="truncate text-slate-700">{medicine.medicine_name}</span></nav>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7">
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">{medicine.image_url ? <img src={medicine.image_url} alt={medicine.medicine_name} className="h-full w-full rounded-xl object-contain" onError={e => { e.currentTarget.style.display='none'; }}/> : <Pill size={54} strokeWidth={1.2}/>}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">PillNow medicine catalogue</p>
                  <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 md:text-3xl">{medicine.medicine_name}</h1>
                  <p className="mt-2 text-sm text-slate-600">{medicine.manufacturer || 'Manufacturer information not listed'}</p>
                  <div className="mt-4 flex flex-wrap gap-2">{medicine.dosage_form && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{medicine.dosage_form}</span>}{medicine.pack_size && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{medicine.pack_size}</span>}{medicine.prescription_status && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800">{medicine.prescription_status}</span>}</div>
                  {medicine.composition && <p className="mt-4 text-sm leading-6"><b>Composition:</b> {medicine.composition}</p>}
                  <p className="mt-3 text-xs text-slate-400">Medicine ID: {medicine.medicine_id}</p>
                </div>
              </div>
              {!contentApproved && <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle size={18} className="mt-0.5 shrink-0"/><p>Basic catalogue record only. Detailed medical information is not yet approved for publication. Please consult a licensed pharmacist or doctor for advice.</p></div>}
              <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle size={18} className="mt-0.5 shrink-0"/><p>Catalogue information only. Price, stock and availability may vary by pharmacy. Confirm product details with a licensed pharmacist before purchase.</p></div>
            </section>
            {availableSections.length > 0 && <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7"><h2 className="text-lg font-bold text-slate-900">Medicine details</h2><div className="mt-4 flex flex-wrap gap-2">{availableSections.map(s=><a key={s.id} href={'#'+s.id} className="rounded-full border px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50">{s.title}</a>)}</div></section>}
            {availableSections.map(section => { const Icon=section.icon; return <section id={section.id} key={section.id} className="scroll-mt-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7"><h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Icon size={20} className="text-emerald-700"/>{section.title}</h2><div className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">{medicine[section.field]}</div></section>; })}
            {(medicine.chemical_class || medicine.therapeutic_class || medicine.action_class || medicine.habit_forming || medicine.generic_names) && <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7"><h2 className="text-xl font-bold text-slate-900">Additional medicine information</h2><dl className="mt-4 divide-y">{[['Chemical class',medicine.chemical_class],['Therapeutic class',medicine.therapeutic_class],['Action class',medicine.action_class],['Habit forming',medicine.habit_forming],['Generic names',medicine.generic_names]].filter(x=>clean(x[1] as string|null)).map(([label,value])=><div key={String(label)} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]"><dt className="text-sm font-semibold text-slate-600">{label}</dt><dd className="text-sm text-slate-800">{value}</dd></div>)}</dl></section>}
            {contentApproved && related.length>0 && <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:p-7"><h2 className="text-xl font-bold text-slate-900">Similar medicines</h2><p className="mt-1 text-sm text-slate-500">Other published catalogue records with matching composition.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{related.map(item=><Link key={item.medicine_id} to={'/medicine/'+encodeURIComponent(item.seo_slug || item.medicine_id)} className="rounded-xl border p-4 transition hover:border-emerald-500 hover:bg-emerald-50/40"><p className="font-semibold text-slate-900">{item.medicine_name}</p><p className="mt-1 text-xs text-slate-500">{item.manufacturer || 'Manufacturer not listed'}{item.pack_size ? ' · '+item.pack_size : ''}</p>{item.composition && <p className="mt-2 line-clamp-2 text-xs text-slate-600">{item.composition}</p>}</Link>)}</div></section>}
            <aside className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm leading-6 text-emerald-950"><p className="flex items-center gap-2 font-semibold"><ShieldCheck size={18}/> Important safety information</p><p className="mt-2">This content is for general educational purposes and is not a substitute for diagnosis or treatment. Do not start, stop or change a medicine without consulting your doctor or pharmacist. Follow the prescription and the product packaging.</p></aside>
          </div>
          <aside className="h-fit space-y-4 lg:sticky lg:top-5">
            <div className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-900">On this page</h2><div className="mt-3 space-y-2">{availableSections.map(s=><a key={s.id} href={'#'+s.id} className="block text-sm text-slate-600 hover:text-emerald-700">{s.title}</a>)}</div></div>
            <div className="rounded-2xl border bg-white p-5 text-sm shadow-sm"><p className="flex items-center gap-2 font-semibold text-slate-900"><ShieldCheck size={17} className="text-emerald-700"/> Verified information</p><p className="mt-2 leading-6 text-slate-600">Only medicine information pages approved for publication are displayed here.</p></div>
            <Link to="/search" className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900"><Search size={17}/> Find another medicine</Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
