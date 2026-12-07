
import express, { Request, Response } from "express";
import { extendedMedicinePrisma } from "../config/extendedMedicinePrisma.js";

const medicineCatalogRouter = express.Router();

// Keep the catalogue private until content and licensing reviews are complete.
const isPublicCatalogEnabled =
    process.env.MEDICINE_CATALOG_PUBLIC_ENABLED === "true";

function normalizePrescriptionStatus(value: string | null) {
    const status = (value || "").trim().toLowerCase();

    if (status === "true" || status === "prescription required") {
        return "PRESCRIPTION_REQUIRED";
    }

    if (status === "false" || status === "no prescription required") {
        return "CANDIDATE_NON_PRESCRIPTION";
    }

    return "UNKNOWN";
}

function normalizeDiscontinuedStatus(value: string | null) {
    const status = (value || "").trim().toLowerCase();

    if (status === "true") return "DISCONTINUED";
    if (status === "false") return "NOT_MARKED_DISCONTINUED";

    return "UNKNOWN";
}

// GET /api/medicine-catalog?q=paracetamol&page=1&limit=20
medicineCatalogRouter.get("/", async (req: Request, res: Response) => {
    if (!isPublicCatalogEnabled) {
        return res.status(503).json({
            success: false,
            message: "Medicine catalogue is not publicly available yet."
        });
    }

    try {
        const q = String(req.query.q || "").trim();
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
        const offset = (page - 1) * limit;
        const search = `%${q}%`;

        const medicines = q
            ? await extendedMedicinePrisma.$queryRaw<any[]>`
                SELECT
                    medicine_id,
                    medicine_name,
                    manufacturer,
                    dosage_form,
                    pack_size,
                    composition,
                    prescription_status,
                    is_discontinued,
                    chemical_class,
                    therapeutic_class,
                    action_class,
                    habit_forming,
                    generic_names
                FROM public.medicine_catalog_staging
                WHERE medicine_name ILIKE ${search}
                   OR COALESCE(composition, '') ILIKE ${search}
                ORDER BY medicine_name ASC
                LIMIT ${limit} OFFSET ${offset}
            `
            : await extendedMedicinePrisma.$queryRaw<any[]>`
                SELECT
                    medicine_id,
                    medicine_name,
                    manufacturer,
                    dosage_form,
                    pack_size,
                    composition,
                    prescription_status,
                    is_discontinued,
                    chemical_class,
                    therapeutic_class,
                    action_class,
                    habit_forming,
                    generic_names
                FROM public.medicine_catalog_staging
                ORDER BY medicine_name ASC
                LIMIT ${limit} OFFSET ${offset}
            `;

        const countResult = q
            ? await extendedMedicinePrisma.$queryRaw<Array<{ total: bigint }>>`
                SELECT COUNT(*) AS total
                FROM public.medicine_catalog_staging
                WHERE medicine_name ILIKE ${search}
                   OR COALESCE(composition, '') ILIKE ${search}
            `
            : await extendedMedicinePrisma.$queryRaw<Array<{ total: bigint }>>`
                SELECT COUNT(*) AS total
                FROM public.medicine_catalog_staging
            `;

        const total = Number(countResult[0]?.total || 0);

        return res.json({
            success: true,
            medicines: medicines.map((medicine) => ({
                medicineId: medicine.medicine_id,
                medicineName: medicine.medicine_name,
                manufacturer: medicine.manufacturer,
                composition: medicine.composition,
                dosageForm: medicine.dosage_form,
                packSize: medicine.pack_size,
                prescriptionStatus: normalizePrescriptionStatus(
                    medicine.prescription_status
                ),
                discontinuationStatus: normalizeDiscontinuedStatus(
                    medicine.is_discontinued
                ),
                chemicalClass: medicine.chemical_class,
                therapeuticClass: medicine.therapeutic_class,
                actionClass: medicine.action_class,
                habitForming: medicine.habit_forming,
                genericNames: medicine.generic_names
            })),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Extended medicine catalogue error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch medicine catalogue"
        });
    }
});

// GET /api/medicine-catalog/:id
medicineCatalogRouter.get("/:id", async (req: Request, res: Response) => {
    if (!isPublicCatalogEnabled) {
        return res.status(503).json({
            success: false,
            message: "Medicine catalogue is not publicly available yet."
        });
    }

    try {
        const id = req.params.id;

        const result = await extendedMedicinePrisma.$queryRaw<any[]>`
            SELECT
                medicine_id,
                medicine_name,
                manufacturer,
                dosage_form,
                pack_size,
                composition,
                prescription_status,
                is_discontinued,
                chemical_class,
                therapeutic_class,
                action_class,
                habit_forming,
                generic_names
            FROM public.medicine_catalog_staging
            WHERE medicine_id = ${id}
            LIMIT 1
        `;

        if (!result.length) {
            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        const medicine = result[0];

        return res.json({
            success: true,
            medicine: {
                medicineId: medicine.medicine_id,
                medicineName: medicine.medicine_name,
                manufacturer: medicine.manufacturer,
                composition: medicine.composition,
                dosageForm: medicine.dosage_form,
                packSize: medicine.pack_size,
                prescriptionStatus: normalizePrescriptionStatus(
                    medicine.prescription_status
                ),
                discontinuationStatus: normalizeDiscontinuedStatus(
                    medicine.is_discontinued
                ),
                chemicalClass: medicine.chemical_class,
                therapeuticClass: medicine.therapeutic_class,
                actionClass: medicine.action_class,
                habitForming: medicine.habit_forming,
                genericNames: medicine.generic_names
            }
        });
    } catch (error) {
        console.error("Extended medicine details error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch medicine details"
        });
    }
});

export default medicineCatalogRouter;
