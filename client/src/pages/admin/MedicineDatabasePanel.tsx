import { useEffect, useState } from "react";
import { Search, Database } from "lucide-react";
import api from "../../config/api";

interface Medicine {
  medicine_id: string;
  medicine_name: string;
  manufacturer: string | null;
  price_inr: number | null;
  active_ingredient: string | null;
  salt_composition: string | null;
}

export default function MedicineDatabasePanel() {
  const [query, setQuery] = useState("Cipcal 250");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const search = async (term = query) => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/medicines?q=${encodeURIComponent(term)}&limit=20`);
      setMedicines(response.data.medicines || []);
    } catch (err: any) {
      setMedicines([]);
      setError(err.response?.data?.message || "Medicine database API request failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void search("Cipcal 250"); }, []);

  return (
    <section className="bg-white rounded-2xl border border-app-border p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Database className="size-7 text-green-600" />
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Live Medicine Database</h2>
          <p className="text-sm text-zinc-500">Search records from connected medicine database (DB2)</p>
        </div>
      </div>
      <form className="flex flex-col sm:flex-row gap-2" onSubmit={(event) => { event.preventDefault(); void search(); }}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medicine name" className="flex-1 border border-app-border rounded-xl px-4 py-3 text-sm" />
        <button disabled={loading || !query.trim()} className="bg-green-600 text-white rounded-xl px-5 py-3 text-sm font-medium disabled:opacity-60">
          <Search className="inline size-4 mr-2" />Search
        </button>
      </form>
      {loading && <p className="text-sm text-zinc-500">Searching connected database...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!loading && !error && medicines.length === 0 && <p className="text-sm text-zinc-500">No matching medicine records.</p>}
      {medicines.length > 0 && <div className="overflow-x-auto border border-app-border rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-app-cream/60 text-xs text-zinc-500"><tr><th className="p-3">Medicine</th><th className="p-3">Medicine ID</th><th className="p-3">Manufacturer</th><th className="p-3">Composition</th><th className="p-3">Price</th></tr></thead>
          <tbody className="divide-y divide-app-border">{medicines.map((m) => <tr key={m.medicine_id}><td className="p-3 font-medium">{m.medicine_name}</td><td className="p-3 font-mono text-xs">{m.medicine_id}</td><td className="p-3">{m.manufacturer || "—"}</td><td className="p-3 whitespace-normal">{m.active_ingredient || m.salt_composition || "—"}</td><td className="p-3">{m.price_inr == null ? "—" : `₹${m.price_inr}`}</td></tr>)}</tbody>
        </table>
      </div>}
    </section>
  );
}
