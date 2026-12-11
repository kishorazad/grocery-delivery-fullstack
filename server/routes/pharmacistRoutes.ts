import express from "express";
import auth from "../middleware/auth.js";
import { applyAsPharmacist, getMyPharmacistProfile } from "../controllers/pharmacistController.js";

const router = express.Router();
router.post("/apply", auth, applyAsPharmacist);
router.get("/me", auth, getMyPharmacistProfile);
// Reserved for the next phase: prescription inbox routes must use private document storage.
router.get("/workspace", auth, (_req, res) => {
    res.status(423).json({ enabled: false, message: "The pharmacist workspace is locked until registration documents, secure prescription storage and verification controls are configured." });
});
export default router;
