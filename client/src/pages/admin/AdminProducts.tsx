import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PlusIcon, EditIcon, XIcon, SearchIcon, DatabaseIcon } from "lucide-react";
import type { Product } from "../../types";
import Loading from "../../components/Loading";
import api from "../../config/api";
import toast from "react-hot-toast";

export default function AdminProducts() {
    const currency = import.meta.env.VITE_CURRENCY_SYMBOL || "$";
const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://grocery-delivery-fullstack-xrcw.onrender.com";
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"products" | "medicines">("products");
    const [medicineQuery, setMedicineQuery] = useState("Cipcal");
    const [medicines, setMedicines] = useState<any[]>([]);
    const [medicineLoading, setMedicineLoading] = useState(false);
    const [medicineError, setMedicineError] = useState("");

    const searchMedicines = async (term = medicineQuery) => {
        setMedicineLoading(true);
        setMedicineError("");
        try {
            const { data } = await api.get("/medicines", { params: { q: term.trim(), limit: 50 } });
            setMedicines(data.medicines || []);
        } catch (error: any) {
            setMedicines([]);
            setMedicineError(error.response?.data?.message || "Unable to load live medicine database.");
        } finally {
            setMedicineLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const { data } = await api.get("/products");
            setProducts(data.products);
        } catch (error: any) {
            toast.error(error.response?.data?.message || error?.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleMarkOutOfStock = async (id: string, name: string) => {
        if (!window.confirm(`Are you sure you want to mark "${name}" as out of stock?`)) return;
        try {
            await api.delete(`/products/${id}`);
            toast.success("Product marked as out of stock");
            fetchProducts();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to update product");
        }
    };

    if (loading) return <Loading />;

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-app-border overflow-hidden">
                <div className="px-6 pt-5 flex items-center gap-2 border-b border-app-border">
                    <button onClick={() => setActiveTab("products")} className={"px-4 py-3 text-sm font-semibold border-b-2 " + (activeTab === "products" ? "border-app-green text-app-green" : "border-transparent text-zinc-500")}>Store Products</button>
                    <button onClick={() => { setActiveTab("medicines"); if (medicines.length === 0) void searchMedicines("Cipcal"); }} className={"px-4 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 " + (activeTab === "medicines" ? "border-app-green text-app-green" : "border-transparent text-zinc-500")}><DatabaseIcon className="size-4" /> Medicine Database</button>
                </div>
                {activeTab === "medicines" ? (
                    <div className="p-6 space-y-5">
                        <div><h2 className="text-xl font-semibold text-zinc-900">Live Medicine Database</h2><p className="text-sm text-zinc-500 mt-1">Read-only search from the connected medicine master database (DB2). These records are not automatically added to Store Products.</p></div>
                        <form className="flex flex-col sm:flex-row gap-2" onSubmit={(event) => { event.preventDefault(); void searchMedicines(); }}>
                            <input value={medicineQuery} onChange={(event) => setMedicineQuery(event.target.value)} placeholder="Search by medicine name, ID or ingredient" className="flex-1 border border-app-border rounded-xl px-4 py-3 text-sm" />
                            <button type="submit" disabled={medicineLoading || !medicineQuery.trim()} className="flex items-center justify-center gap-2 px-5 py-3 bg-app-green text-white rounded-xl text-sm font-medium disabled:opacity-60"><SearchIcon className="size-4" /> Search medicines</button>
                        </form>
                        {medicineLoading && <p className="text-sm text-zinc-500">Searching connected medicine database...</p>}
                        {medicineError && <p className="text-sm text-red-600">{medicineError}</p>}
                        {!medicineLoading && !medicineError && medicines.length === 0 && <p className="text-sm text-zinc-500">No medicine records found.</p>}
                        {medicines.length > 0 && <div className="overflow-x-auto border border-app-border rounded-xl"><table className="w-full text-left text-sm">
                            <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs"><tr><th className="px-4 py-3">Medicine name</th><th className="px-4 py-3">Medicine ID</th><th className="px-4 py-3">Manufacturer</th><th className="px-4 py-3">Composition</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Form / Pack</th></tr></thead>
                            <tbody className="divide-y divide-app-border">{medicines.map((medicine) => <tr key={medicine.medicine_id}><td className="px-4 py-3 font-semibold text-zinc-900">{medicine.medicine_name}</td><td className="px-4 py-3 font-mono text-xs">{medicine.medicine_id}</td><td className="px-4 py-3">{medicine.manufacturer || "—"}</td><td className="px-4 py-3 whitespace-normal min-w-56">{medicine.composition_full || medicine.active_ingredient || medicine.salt_composition || "—"}</td><td className="px-4 py-3">{medicine.price_inr == null ? "—" : "₹" + medicine.price_inr}</td><td className="px-4 py-3">{[medicine.dosage_form, medicine.pack_size].filter(Boolean).join(" / ") || "—"}</td></tr>)}</tbody>
                        </table></div>}
                    </div>
                ) : <>
                <div className="px-6 py-5 border-b border-app-border flex items-center justify-between gap-4 flex-wrap">
                    <h2 className="text-xl font-semibold text-zinc-900">Products</h2>
                   
                    {/* Bulk Upload Button */}
    <label className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors font-medium text-sm cursor-pointer">
        📁 Bulk Upload

        <input
            type="file"
            accept=".csv,.xlsx,.xls,.json"
            className="hidden"
            onChange={async (e) => {
                const file = e.target.files?.[0];

                if (!file) return;

                const formData = new FormData();
                formData.append("file", file);

                try {
                    const token = localStorage.getItem("token");

                    const response = await fetch(
                        `${API_URL}/api/admin/import-medicines`,
                        {
                            method: "POST",
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                            body: formData,
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || "Upload failed");
                    }

                    toast.success("Products imported successfully");

                    fetchProducts();

                } catch (error: any) {
                    toast.error(error.message || "Upload failed");
                }
            }}
        />
    </label>
                    <Link to="/admin/products/new" className="flex items-center gap-2 px-4 py-2 bg-app-green text-white rounded-xl hover:bg-green-950 transition-colors font-medium text-sm">
                        <PlusIcon className="size-4" /> Add Product
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-4">Product</th>
                                <th className="px-6 py-4">Price</th>
                                <th className="px-6 py-4">Stock</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app-border">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-zinc-500">
                                        No products found.
                                    </td>
                                </tr>
                            ) : (
                                products.map((product) => (
                                    <tr key={product.id} className="hover:bg-zinc-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <img src={product.image} alt={product.name} className="size-12 rounded-lg object-cover" />
                                                <div>
                                                    <p className="font-semibold text-zinc-900">{product.name}</p>
                                                    <p className="text-xs text-zinc-500">{product.category || "Uncategorized"}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium">
                                            {currency}
                                            {product.price.toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${product.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link to={`/admin/products/${product.id}/edit`} className="p-2 text-zinc-500 hover:text-app-orange bg-zinc-100 hover:bg-orange-50 rounded-lg transition-colors">
                                                    <EditIcon className="size-4" />
                                                </Link>
                                                <button onClick={() => handleMarkOutOfStock(product.id, product.name)} title="Mark Out of Stock" className="p-2 text-zinc-500 hover:text-red-600 bg-zinc-100 hover:bg-red-50 rounded-lg transition-colors">
                                                    <XIcon className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                </>}
            </div>
        </>
    );
}
