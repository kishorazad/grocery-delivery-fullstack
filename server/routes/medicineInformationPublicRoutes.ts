import express from 'express';
import { getPublishedMedicineInformation } from '../controllers/medicineInformationController.js';
const router=express.Router();
router.get('/:slug',getPublishedMedicineInformation);
export default router;
