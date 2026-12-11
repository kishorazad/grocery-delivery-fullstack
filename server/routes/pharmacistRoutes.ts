import express from "express";
import auth from "../middleware/auth.js";
import { applyAsPharmacist, getMyPharmacistProfile, requireVerifiedPharmacist } from "../controllers/pharmacistController.js";

const router = express.Router();
router.post("/apply", auth, applyAsPharmacist);
router.get("/me", auth, getMyPharmacistProfile);
// Reserved for the next phase: prescription inbox routes must use private document storage.
router.get("/workspace", auth, requireVerifiedPharmacist, (_req, res) => {
    res.json({ enabled: false, message: "Pharmacist verification is active. Prescription workspace will open after private prescription storage is configured." });
});
export default router;
