import express from 'express';
import { getPublishedMedicineInformation, getRelatedPublishedMedicineInformation } from '../controllers/medicineInformationController.js';
const router=express.Router();
router.get('/:slug/related',getRelatedPublishedMedicineInformation);
router.get('/:slug',getPublishedMedicineInformation);
export default router;
