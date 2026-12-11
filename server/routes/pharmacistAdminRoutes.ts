import express from "express";
import auth from "../middleware/auth.js";
import admin from "../middleware/admin.js";
import { listPharmacistApplications, reviewPharmacistApplication } from "../controllers/pharmacistController.js";

const router = express.Router();
router.use(auth, admin);
router.get("/", listPharmacistApplications);
router.put("/:id/review", reviewPharmacistApplication);
export default router;
