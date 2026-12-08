import express, { Request, Response } from "express";
import { extendedMedicinePrisma } from "../config/extendedMedicinePrisma.js";

const medicineRouter = express.Router();

// Customer catalogue: only medicines explicitly published by an admin are visible.
medicineRouter.get("/", async (req: Request, res: Response) => {
    try {
        const q = String(req.query.q || "").trim();
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;
        const pattern = `%${q}%`;
        const medicines = await extendedMedicinePrisma.$queryRaw<any[]>\`
            SELECT medicine_id, medicine_name, manufacturer, dosage_form, pack_size,
                composition, price_reference, selling_price, mrp, stock, image_url,
                description, uses, benefits, side_effects, how_to_use, storage,
                prescription_status, chemical_class, therapeutic_class, habit_forming
            FROM public.medicine_catalog_admin
            WHERE is_published = TRUE AND is_archived = FALSE
              AND (${q} = '' OR medicine_name ILIKE ${pattern}
                   OR medicine_id ILIKE ${pattern} OR COALESCE(composition,'') ILIKE ${pattern})
            ORDER BY medicine_name ASC
            LIMIT ${limit} OFFSET ${offset}
        \`;
        const count = await extendedMedicinePrisma.$queryRaw<Array<{ total: bigint }>>\`
            SELECT COUNT(*) AS total FROM public.medicine_catalog_admin
            WHERE is_published = TRUE AND is_archived = FALSE
              AND (${q} = '' OR medicine_name ILIKE ${pattern}
                   OR medicine_id ILIKE ${pattern} OR COALESCE(composition,'') ILIKE ${pattern})
        \`;
        const total = Number(count[0]?.total || 0);
        return res.json({ success: true, medicines, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    } catch (error) {
        console.error("Published medicine listing error:", error);
        return res.status(500).json({ success: false, message: "Unable to fetch published medicines" });
    }
});

// Customer detail: unpublished and archived records are intentionally indistinguishable from missing records.
medicineRouter.get("/:id", async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const result = await extendedMedicinePrisma.$queryRaw<any[]>\`
            SELECT medicine_id, medicine_name, manufacturer, dosage_form, pack_size,
                composition, price_reference, selling_price, mrp, stock, image_url,
                description, uses, benefits, side_effects, how_to_use, storage,
                prescription_status, chemical_class, therapeutic_class, habit_forming
            FROM public.medicine_catalog_admin
            WHERE medicine_id = ${id} AND is_published = TRUE AND is_archived = FALSE
            LIMIT 1
        \`;
        if (!result.length) return res.status(404).json({ success: false, message: "Medicine not found" });
        return res.json({ success: true, medicine: result[0] });
    } catch (error) {
        console.error("Published medicine details error:", error);
        return res.status(500).json({ success: false, message: "Unable to fetch medicine details" });
    }
});

export default medicineRouter;
