import { Request, Response } from "express";
import * as XLSX from "xlsx";
import { extendedMedicinePrisma } from "../config/extendedMedicinePrisma.js";

const editableFields = [
    "medicine_name", "manufacturer", "dosage_form", "pack_size", "composition",
    "price_reference", "prescription_status", "is_discontinued", "chemical_class",
    "therapeutic_class", "action_class", "habit_forming", "generic_names",
    "selling_price", "mrp", "stock", "image_url", "description", "uses",
    "benefits", "side_effects", "how_to_use", "storage", "is_published"
] as const;

const textFields = new Set([
    "medicine_name", "manufacturer", "dosage_form", "pack_size", "composition",
    "price_reference", "prescription_status", "is_discontinued", "chemical_class",
    "therapeutic_class", "action_class", "habit_forming", "generic_names",
    "image_url", "description", "uses", "benefits", "side_effects", "how_to_use", "storage"
]);

function cleanInput(input: Record<string, unknown>) {
    const output: Record<string, unknown> = {};
    for (const field of editableFields) {
        if (!(field in input)) continue;
        const value = input[field];
        if (field === "is_published") output[field] = value === true || value === "true" || value === 1;
        else if (field === "selling_price" || field === "mrp") output[field] = value === "" || value == null ? null : Number(value);
        else if (field === "stock") output[field] = Math.max(0, Number(value) || 0);
        else output[field] = value == null ? null : String(value);
    }
    return output;
}

export const listManagedMedicines = async (req: Request, res: Response) => {
    try {
        const q = String(req.query.q || "").trim();
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
        const offset = (page - 1) * limit;
        const pattern = `%${q}%`;
        const rows = await extendedMedicinePrisma.$queryRaw<any[]>\`
            SELECT s.medicine_id,
                COALESCE(a.medicine_name, s.medicine_name) AS medicine_name,
                COALESCE(a.manufacturer, s.manufacturer) AS manufacturer,
                COALESCE(a.dosage_form, s.dosage_form) AS dosage_form,
                COALESCE(a.pack_size, s.pack_size) AS pack_size,
                COALESCE(a.composition, s.composition) AS composition,
                COALESCE(a.price_reference, s.price_reference) AS price_reference,
                COALESCE(a.prescription_status, s.prescription_status) AS prescription_status,
                COALESCE(a.is_discontinued, s.is_discontinued) AS is_discontinued,
                COALESCE(a.chemical_class, s.chemical_class) AS chemical_class,
                COALESCE(a.therapeutic_class, s.therapeutic_class) AS therapeutic_class,
                COALESCE(a.action_class, s.action_class) AS action_class,
                COALESCE(a.habit_forming, s.habit_forming) AS habit_forming,
                COALESCE(a.generic_names, s.generic_names) AS generic_names,
                s.source_count, s.source_flags,
                a.selling_price, a.mrp, a.stock, a.image_url, a.description, a.uses,
                a.benefits, a.side_effects, a.how_to_use, a.storage,
                COALESCE(a.is_published, FALSE) AS is_published,
                COALESCE(a.is_archived, FALSE) AS is_archived,
                (a.medicine_id IS NOT NULL) AS is_managed
            FROM public.medicine_catalog_staging s
            LEFT JOIN public.medicine_catalog_admin a ON a.medicine_id = s.medicine_id
            WHERE ${q} = '' OR s.medicine_name ILIKE ${pattern}
                OR s.medicine_id ILIKE ${pattern}
                OR COALESCE(s.composition, '') ILIKE ${pattern}
            ORDER BY s.medicine_name
            LIMIT ${limit} OFFSET ${offset}
        \`;
        const count = await extendedMedicinePrisma.$queryRaw<Array<{ total: bigint }>>\`
            SELECT COUNT(*) AS total FROM public.medicine_catalog_staging s
            WHERE ${q} = '' OR s.medicine_name ILIKE ${pattern}
                OR s.medicine_id ILIKE ${pattern}
                OR COALESCE(s.composition, '') ILIKE ${pattern}
        \`;
        return res.json({ success: true, medicines: rows, pagination: { page, limit, total: Number(count[0]?.total || 0) } });
    } catch (error: any) {
        console.error("Admin medicine list:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const saveManagedMedicine = async (req: Request, res: Response) => {
    try {
        const medicineId = String(req.params.id || req.body.medicine_id || "").trim();
        if (!medicineId) return res.status(400).json({ success: false, message: "Medicine ID is required" });
        const data = cleanInput(req.body || {});
        if (!data.medicine_name || !String(data.medicine_name).trim()) {
            const source = await extendedMedicinePrisma.$queryRaw<any[]>\`
                SELECT * FROM public.medicine_catalog_staging WHERE medicine_id = ${medicineId} LIMIT 1
            \`;
            if (!source.length) return res.status(400).json({ success: false, message: "Medicine name is required for a new record" });
            const s = source[0];
            data.medicine_name = s.medicine_name;
            for (const field of ["manufacturer","dosage_form","pack_size","composition","price_reference","prescription_status","is_discontinued","chemical_class","therapeutic_class","action_class","habit_forming","generic_names"] as const) {
                if (!(field in data)) data[field] = s[field];
            }
        }
        const cols = Object.keys(data);
        const allowed = new Set(editableFields as readonly string[]);
        for (const col of cols) if (!allowed.has(col)) delete data[col];
        const keys = Object.keys(data);
        const values = Object.values(data);
        const columns = ["medicine_id", ...keys, "updated_at"];
        const placeholders = ["$1", ...keys.map((_, i) => `$${i + 2}`), "NOW()"];
        const updates = keys.map(k => `"${k}" = EXCLUDED."${k}"`).concat(["updated_at = NOW()"]);
        const query = `INSERT INTO public.medicine_catalog_admin (${columns.map(c => c === "updated_at" ? c : `"${c}"`).join(",")}) VALUES (${placeholders.join(",")}) ON CONFLICT (medicine_id) DO UPDATE SET ${updates.join(",")} RETURNING *`;
        const result = await extendedMedicinePrisma.$queryRawUnsafe<any[]>(query, medicineId, ...values);
        return res.json({ success: true, medicine: result[0] });
    } catch (error: any) {
        console.error("Save managed medicine:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const archiveManagedMedicine = async (req: Request, res: Response) => {
    try {
        const id = String(req.params.id);
        const result = await extendedMedicinePrisma.$queryRaw<any[]>\`
            UPDATE public.medicine_catalog_admin
            SET is_archived = TRUE, is_published = FALSE, updated_at = NOW()
            WHERE medicine_id = ${id} RETURNING medicine_id
        \`;
        if (!result.length) return res.status(404).json({ success: false, message: "Managed medicine not found. Save it before archiving." });
        return res.json({ success: true, medicineId: id });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const importManagedMedicines = async (req: Request, res: Response) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: "Upload an Excel or CSV file" });
        const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
        let imported = 0;
        const errors: string[] = [];
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const id = String(row.medicine_id || row.medicineId || "").trim();
            if (!id) { errors.push(`Row ${i + 2}: medicine_id is required`); continue; }
            const data = cleanInput(row);
            if (!data.medicine_name) {
                const source = await extendedMedicinePrisma.$queryRaw<any[]>\`
                    SELECT medicine_name, manufacturer, dosage_form, pack_size, composition,
                    price_reference, prescription_status, is_discontinued, chemical_class,
                    therapeutic_class, action_class, habit_forming, generic_names
                    FROM public.medicine_catalog_staging WHERE medicine_id = ${id} LIMIT 1
                \`;
                if (source.length) Object.assign(data, Object.fromEntries(Object.entries(source[0]).filter(([k]) => !(k in data))));
            }
            if (!data.medicine_name) { errors.push(`Row ${i + 2}: medicine not found in source and medicine_name is missing`); continue; }
            const keys = Object.keys(data);
            const cols = ["medicine_id", ...keys, "updated_at"];
            const vals = ["$1", ...keys.map((_, j) => `$${j + 2}`), "NOW()"];
            const sets = keys.map(k => `"${k}" = EXCLUDED."${k}"`).concat(["updated_at = NOW()"]);
            const sql = `INSERT INTO public.medicine_catalog_admin (${cols.map(c => c === "updated_at" ? c : `"${c}"`).join(",")}) VALUES (${vals.join(",")}) ON CONFLICT (medicine_id) DO UPDATE SET ${sets.join(",")}`;
            await extendedMedicinePrisma.$executeRawUnsafe(sql, id, ...Object.values(data));
            imported++;
        }
        return res.json({ success: true, imported, errors: errors.slice(0, 100), errorCount: errors.length });
    } catch (error: any) {
        console.error("Import managed medicines:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const exportManagedMedicines = async (_req: Request, res: Response) => {
    try {
        const rows = await extendedMedicinePrisma.$queryRaw<any[]>\`
            SELECT s.medicine_id,
                COALESCE(a.medicine_name,s.medicine_name) AS medicine_name,
                COALESCE(a.manufacturer,s.manufacturer) AS manufacturer,
                COALESCE(a.dosage_form,s.dosage_form) AS dosage_form,
                COALESCE(a.pack_size,s.pack_size) AS pack_size,
                COALESCE(a.composition,s.composition) AS composition,
                a.selling_price, a.mrp, a.stock, a.image_url, a.description, a.uses,
                a.benefits, a.side_effects, a.how_to_use, a.storage,
                COALESCE(a.is_published,FALSE) AS is_published
            FROM public.medicine_catalog_staging s
            LEFT JOIN public.medicine_catalog_admin a ON a.medicine_id=s.medicine_id
            ORDER BY s.medicine_name
        \`;
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), "Medicines");
        const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", 'attachment; filename="pillnow-medicine-database.xlsx"');
        return res.send(buffer);
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
