import express from "express";
import auth from "../middleware/auth.js";
import admin from "../middleware/admin.js";
import upload from "../middleware/upload.js";
import {
    listManagedMedicines,
    saveManagedMedicine,
    archiveManagedMedicine,
    importManagedMedicines,
    exportManagedMedicines
} from "../controllers/managedMedicineController.js";

const router = express.Router();
router.use(auth, admin);
router.get("/", listManagedMedicines);
router.post("/", saveManagedMedicine);
router.put("/:id", saveManagedMedicine);
router.delete("/:id", archiveManagedMedicine);
router.post("/import", upload.single("file"), importManagedMedicines);
router.get("/export", exportManagedMedicines);

export default router;
