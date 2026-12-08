import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PlusIcon, EditIcon, XIcon, DatabaseIcon } from "lucide-react";
import type { Product } from "../../types";
import Loading from "../../components/Loading";
import api from "../../config/api";
import toast from "react-hot-toast";

export default function AdminProducts() {
    const currency = import.meta.env.VITE_CURRENCY_SYMBOL || "$";
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"products" | "medicines">("products");
    const [medicineQuery, setMedicineQuery] = useState("Cipcal");
    const [medicines, setMedicines] = useState<any[]>([]);
    const [medicineLoading, setMedicineLoading] = useState(false);
    const [medicineError, setMedicineError] = useState("");
    const [medicinePage, setMedicinePage] = useState(1);
    const [medicineTotal, setMedicineTotal] = useState(0);
    const [selectedMedicine, setSelectedMedicine] = useState<any | null>(null);
    const [medicineSaving, setMedicineSaving] = useState(false);
    const [medicineDraft, setMedicineDraft] = useState<any>({});
    const [medicineFile, setMedicineFile] = useState<File | null>(null);

    const loadManagedMedicines = async (term = medicineQuery, page = medicinePage) => {
        setMedicineLoading(true);
        setMedicineError("");
        try {
            const { data } = await api.get("/admin/medicine-database", { params: { q: term.trim(), page, limit: 25 } });
            setMedicines(data.medicines || []);
            setMedicineTotal(data.pagination?.total || 0);
            setMedicinePage(page);
        } catch (error: any) {
            setMedicines([]);
            setMedicineError(error.response?.data?.message || "Unable to load admin medicine database. Run the DB3 setup SQL first.");
        } finally { setMedicineLoading(false); }
    };

    const openMedicineEditor = (medicine: any) => {
        setSelectedMedicine(medicine);
        setMedicineDraft({ ...medicine });
    };

    const saveMedicine = async () => {
        if (!selectedMedicine?.medicine_id && !medicineDraft.medicine_id) return;
        setMedicineSaving(true);
        try {
            const id = selectedMedicine?.medicine_id || medicineDraft.medicine_id;
            await api.put("/admin/medicine-database/" + encodeURIComponent(id), medicineDraft);
            toast.success("Medicine details saved");
            setSelectedMedicine(null);
            await loadManagedMedicines();
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Unable to save medicine");
        } finally { setMedicineSaving(false); }
    };

    const importMedicineFile = async () => {
        if (!medicineFile) return;
        const form = new FormData();
        form.append("file", medicineFile);
        try {
            const { data } = await api.post("/admin/medicine-database/import", form);
            toast.success(data.imported + " medicines imported");
            if (data.errorCount) toast.error(data.errorCount + " rows need correction");
            setMedicineFile(null);
            await loadManagedMedicines();
        } catch (error: any) { toast.error(error.response?.data?.message || "Import failed"); }
    };

    const exportMedicines = async () => {
        try {
            const { data } = await api.get("/admin/medicine-database/export", { responseType: "blob" });
            const url = URL.createObjectURL(data);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = "pillnow-medicine-database.xlsx";
            anchor.click();
            URL.revokeObjectURL(url);
        } catch (error: any) { toast.error(error.response?.data?.message || "Export failed"); }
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
                    <button onClick={() => { setActiveTab("medicines"); void loadManagedMedicines("Cipcal", 1); }} className={"px-4 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 " + (activeTab === "medicines" ? "border-app-green text-app-green" : "border-transparent text-zinc-500")}><DatabaseIcon className="size-4" /> Medicine Database</button>
                </div>
                {activeTab === "medicines" ? (
                    <div className="p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div><h2 className="text-xl font-semibold text-zinc-900">Medicine Database</h2><p className="text-sm text-zinc-500 mt-1">Manage DB3 medicines. Original staging records remain unchanged; customer visibility requires publishing.</p></div>
                            <div className="flex gap-2"><button onClick={exportMedicines} className="px-4 py-2 rounded-xl border text-sm font-medium">Export Excel</button><button onClick={()=>{setSelectedMedicine({medicine_id:""});setMedicineDraft({medicine_id:"",medicine_name:"",stock:0,is_published:false});}} className="px-4 py-2 rounded-xl bg-app-green text-white text-sm font-medium">Add Medicine</button></div>
                        </div>
                        <div className="flex flex-wrap gap-2 items-center">
                            <form className="flex flex-1 min-w-64 gap-2" onSubmit={e => { e.preventDefault(); void loadManagedMedicines(medicineQuery,1); }}>
                                <input value={medicineQuery} onChange={e=>setMedicineQuery(e.target.value)} placeholder="Search medicine name, ID or composition" className="flex-1 border border-app-border rounded-xl px-4 py-3 text-sm"/>
                                <button className="px-5 py-3 bg-app-green text-white rounded-xl text-sm">Search</button>
                            </form>
                            <label className="px-4 py-3 bg-orange-500 text-white rounded-xl text-sm cursor-pointer">Choose Excel / CSV
                                <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={e=>setMedicineFile(e.target.files?.[0]||null)}/>
                            </label>
                            <button disabled={!medicineFile} onClick={importMedicineFile} className="px-4 py-3 bg-app-green text-white rounded-xl text-sm disabled:opacity-50">Bulk Import</button>
                        </div>
                        {medicineFile && <p className="text-xs text-zinc-500">Selected: {medicineFile.name}</p>}
                        {medicineLoading && <p className="text-sm text-zinc-500">Loading medicine records...</p>}
                        {medicineError && <p className="text-sm text-red-600">{medicineError}</p>}
                        {selectedMedicine && <div className="border border-app-border rounded-xl p-5 space-y-4">
                            <div className="flex justify-between items-center"><div><h3 className="font-semibold">{selectedMedicine.medicine_id ? "Edit Medicine" : "Add Medicine"}</h3><p className="text-xs text-zinc-500">{selectedMedicine.medicine_id || "New medicine record"}</p></div><button onClick={()=>setSelectedMedicine(null)} className="text-sm text-zinc-500">Close</button></div>
                            {!selectedMedicine.medicine_id && <label className="block text-xs text-zinc-600">Medicine ID<input value={medicineDraft.medicine_id||""} onChange={e=>setMedicineDraft((d:any)=>({...d,medicine_id:e.target.value}))} className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"/></label>}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {[
                                    ["medicine_name","Medicine name"],["manufacturer","Manufacturer"],["dosage_form","Dosage form"],["pack_size","Pack size"],["composition","Composition"],["prescription_status","Prescription status"],["price_reference","Reference price"],["selling_price","Selling price"],["mrp","MRP"],["stock","Stock"],["image_url","Image URL"],["generic_names","Generic names"],["chemical_class","Chemical class"],["therapeutic_class","Therapeutic class"],["action_class","Action class"],["habit_forming","Habit forming"],["description","Description"],["uses","Uses"],["benefits","Benefits"],["side_effects","Side effects"],["how_to_use","How to use"],["storage","Storage"]
                                ].map(([key,label])=><label key={key} className="text-xs text-zinc-600">{label}<input value={medicineDraft[key] ?? ""} onChange={e=>setMedicineDraft((d:any)=>({...d,[key]:e.target.value}))} className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"/></label>)}
                            </div>
                            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!medicineDraft.is_published} onChange={e=>setMedicineDraft((d:any)=>({...d,is_published:e.target.checked}))}/> Publish to customer website</label>
                            <button disabled={medicineSaving} onClick={saveMedicine} className="px-5 py-2 bg-app-green text-white rounded-lg text-sm">{medicineSaving?"Saving...":"Save Medicine"}</button>
                        </div>}
                        <div className="overflow-x-auto border border-app-border rounded-xl">
                            <table className="w-full text-left text-sm whitespace-nowrap"><thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs"><tr><th className="px-4 py-3">Medicine</th><th className="px-4 py-3">ID</th><th className="px-4 py-3">Manufacturer</th><th className="px-4 py-3">Selling price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Visibility</th><th className="px-4 py-3">Action</th></tr></thead>
                            <tbody className="divide-y divide-app-border">{medicines.map(m=><tr key={m.medicine_id}><td className="px-4 py-3 font-semibold">{m.medicine_name}</td><td className="px-4 py-3 font-mono text-xs">{m.medicine_id}</td><td className="px-4 py-3">{m.manufacturer||"—"}</td><td className="px-4 py-3">{m.selling_price==null?"Not set":"₹"+m.selling_price}</td><td className="px-4 py-3">{m.stock??0}</td><td className="px-4 py-3">{m.is_published?"Published":"Hidden"}</td><td className="px-4 py-3"><button onClick={()=>openMedicineEditor(m)} className="px-3 py-2 rounded-lg bg-zinc-100 text-xs">Edit details</button></td></tr>)}</tbody></table>
                        </div>
                        <div className="flex justify-between items-center text-sm"><span>{medicineTotal.toLocaleString()} source medicines</span><div className="flex gap-2"><button disabled={medicinePage<=1||medicineLoading} onClick={()=>void loadManagedMedicines(medicineQuery,medicinePage-1)} className="px-3 py-2 border rounded-lg disabled:opacity-40">Previous</button><span className="px-2 py-2">Page {medicinePage}</span><button disabled={medicinePage*25>=medicineTotal||medicineLoading} onClick={()=>void loadManagedMedicines(medicineQuery,medicinePage+1)} className="px-3 py-2 border rounded-lg disabled:opacity-40">Next</button></div></div>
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
