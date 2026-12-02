
import express, { Request, Response } from "express";
import { medicinePrisma } from "../config/medicinePrisma.js";

const medicineRouter = express.Router();

// GET /api/medicines?q=paracetamol&page=1&limit=20
medicineRouter.get("/", async (req: Request, res: Response) => {
    try {
        const q = String(req.query.q || "").trim();
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;

        const search = `%${q}%`;

        const whereClause = q
            ? `WHERE medicine_name ILIKE $1
                OR active_ingredient ILIKE $1
                OR salt_composition ILIKE $1`
            : "";

        const medicines = q
            ? await medicinePrisma.$queryRawUnsafe<any[]>(
                `SELECT medicine_id, medicine_name, manufacturer,
                        price_inr, dosage_form, pack_size,
                        composition_full, active_ingredient,
                        salt_composition, prescription_required,
                        therapeutic_class
                 FROM public.medicine_master
                 ${whereClause}
                 ORDER BY medicine_name ASC
                 LIMIT $2 OFFSET $3`,
                search, limit, offset
            )
            : await medicinePrisma.$queryRaw<any[]>`
                SELECT medicine_id, medicine_name, manufacturer,
                       price_inr, dosage_form, pack_size,
                       composition_full, active_ingredient,
                       salt_composition, prescription_required,
                       therapeutic_class
                FROM public.medicine_master
                ORDER BY medicine_name ASC
                LIMIT ${limit} OFFSET ${offset}
            `;

        const countResult = q
            ? await medicinePrisma.$queryRawUnsafe<Array<{ total: bigint }>>(
                `SELECT COUNT(*) AS total
                 FROM public.medicine_master
                 ${whereClause}`,
                search
            )
            : await medicinePrisma.$queryRaw<Array<{ total: bigint }>>`
                SELECT COUNT(*) AS total
                FROM public.medicine_master
            `;

        const total = Number(countResult[0]?.total || 0);

        return res.json({
            success: true,
            medicines,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Medicine listing error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch medicines"
        });
    }
});

// GET /api/medicines/:id
medicineRouter.get("/:id", async (req: Request, res: Response) => {
    try {
        const id = req.params.id;

        const result = await medicinePrisma.$queryRaw<any[]>`
            SELECT medicine_id, medicine_name, manufacturer,
                   price_inr, dosage_form, pack_size,
                   composition_full, active_ingredient,
                   salt_composition, uses, side_effects,
                   introduction, benefits, how_to_use,
                   how_it_works, prescription_required,
                   therapeutic_class, chemical_class,
                   habit_forming, storage
            FROM public.medicine_master
            WHERE medicine_id::text = ${id}
            LIMIT 1
        `;

        if (!result.length) {
            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        return res.json({
            success: true,
            medicine: result[0]
        });
    } catch (error) {
        console.error("Medicine details error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch medicine details"
        });
    }
});

export default medicineRouter;
