import { useEffect, useState } from "react";
import type { Product } from "../types";
import { Link, useSearchParams } from "react-router-dom";
import { Home, Search } from "lucide-react";
import Loading from "../components/Loading";
import ProductCard from "../components/ProductCard";
import api from "../config/api";
import toast from "react-hot-toast";

interface MedicineRecord {
    medicine_id: string;
    medicine_name: string;
    manufacturer: string | null;
    price_inr: number | null;
    dosage_form: string | null;
    pack_size: string | null;
    composition_full: string | null;
    active_ingredient: string | null;
    salt_composition: string | null;
}

const SearchResults = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [medicines, setMedicines] = useState<MedicineRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchParams] = useSearchParams();
    const query = searchParams.get("q") || "";

    useEffect(() => {
        if (!query) {
            setProducts([]);
            setMedicines([]);
            setLoading(false);
            return;
        }
        let active = true;
        setLoading(true);
        Promise.allSettled([
            api.get(`/products?search=${encodeURIComponent(query)}`),
            api.get(`/medicines?q=${encodeURIComponent(query)}&limit=20`)
        ]).then(([productResult, medicineResult]) => {
            if (!active) return;
            if (productResult.status === "fulfilled") {
                setProducts(productResult.value.data.products || []);
            } else {
                setProducts([]);
                toast.error("Unable to search store products");
            }
            if (medicineResult.status === "fulfilled") {
                setMedicines(medicineResult.value.data.medicines || []);
            } else {
                setMedicines([]);
                toast.error("Unable to search medicine database");
            }
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [query]);

    const totalFound = products.length + medicines.length;

    return (
        <div className="min-h-screen bg-app-cream">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <nav className="flex items-center gap-2 text-sm text-app-text-light mb-6">
                    <Link to="/" className="hover:text-app-green transition-colors"><Home className="size-4" /></Link>
                    <span>/</span>
                    <span className="text-app-green font-medium">Search Results</span>
                </nav>
                <div className="mb-8">
                    <h1 className="text-2xl font-semibold text-app-green mb-1">Results for "{query}"</h1>
                    <p className="text-sm text-app-text-light">{loading ? "Searching..." : `${totalFound} items found`}</p>
                </div>
                {loading ? <Loading /> : totalFound === 0 ? (
                    <div className="text-center py-20">
                        <Search className="size-16 text-app-border mx-auto mb-4" />
                        <h2 className="text-xl font-semibold text-app-green mb-2">No results found</h2>
                        <p className="text-sm text-app-text-light mb-6 max-w-md mx-auto">We couldn't find any products matching "{query}". Try a different search term.</p>
                        <Link to="/products" className="inline-flex px-5 py-2.5 bg-app-green text-white text-sm font-medium rounded-lg">Browse All Products</Link>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {medicines.length > 0 && (
                            <section>
                                <div className="mb-4">
                                    <h2 className="text-xl font-semibold text-app-green">Medicines</h2>
                                    <p className="text-xs text-app-text-light">Live results from the medicine database</p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {medicines.map((medicine) => (
                                        <Link to={`/medicine/${encodeURIComponent(medicine.medicine_id)}`} key={medicine.medicine_id} className="block bg-white rounded-2xl border border-orange-100 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-600">
                                            <h3 className="font-semibold text-slate-800">{medicine.medicine_name}</h3>
                                            <p className="text-xs text-slate-400 mt-1">Medicine ID: {medicine.medicine_id}</p>
                                            {medicine.manufacturer && <p className="text-sm text-slate-600 mt-2">Manufacturer: {medicine.manufacturer}</p>}
                                            {(medicine.composition_full || medicine.active_ingredient || medicine.salt_composition) && <p className="text-sm text-slate-600 mt-2">Composition: {medicine.composition_full || medicine.active_ingredient || medicine.salt_composition}</p>}
                                            {medicine.dosage_form && <p className="text-sm text-slate-600 mt-1">Form: {medicine.dosage_form}</p>}
                                            {medicine.pack_size && <p className="text-sm text-slate-600 mt-1">Pack: {medicine.pack_size}</p>}
                                            <p className="text-xs text-slate-400 mt-3">{medicine.price_inr != null ? `Listed database price: ₹${medicine.price_inr}` : "Price not available in database"}</p>
                                            <p className="text-[11px] text-amber-700 mt-2">Catalogue record only — availability and selling price require pharmacy confirmation.</p>
                                        <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">View medicine information <span aria-hidden="true">→</span></p>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}
                        {products.length > 0 && (
                            <section>
                                <h2 className="text-xl font-semibold text-app-green mb-4">Store Products</h2>
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                    {products.map((product) => <ProductCard key={product.id} product={product} />)}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
export default SearchResults;
