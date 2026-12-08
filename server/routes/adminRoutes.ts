
import express from "express";
import managedMedicineRouter from "./managedMedicineRoutes.js";

import auth from "../middleware/auth.js";
import admin from "../middleware/admin.js";
import upload from "../middleware/upload.js";

import {
    assignDeliveryPartner,
    createDeliveryPartner,
    getAdminStats,
    getDeliveryPartners,
    importMedicines,
    updateDeliveryPartner,
    uploadProductImage,
    sendNotificationToAll,
    getExtendedMedicineStats
} from "../controllers/adminController.js";

const adminRouter = express.Router();

// Protected admin medicine database management
adminRouter.use("/medicine-database", managedMedicineRouter);

// Admin dashboard statistics
adminRouter.get(
    "/stats",
    auth,
    admin,
    getAdminStats
);

// Extended Medicine Database Statistics
adminRouter.get(
    "/extended-medicine/stats",
    auth,
    admin,
    getExtendedMedicineStats
);

// Delivery partner routes
adminRouter.get(
    "/delivery-partners",
    auth,
    admin,
    getDeliveryPartners
);

adminRouter.post(
    "/delivery-partners",
    auth,
    admin,
    upload.single("image"),
    createDeliveryPartner
);

adminRouter.put(
    "/delivery-partners/:id",
    auth,
    admin,
    upload.single("image"),
    updateDeliveryPartner
);

// Assign delivery partner to an order
adminRouter.put(
    "/orders/:id/assign",
    auth,
    admin,
    assignDeliveryPartner
);

// Import medicines
adminRouter.post(
    "/import-medicines",
    auth,
    admin,
    upload.single("file"),
    importMedicines
);

// Upload product image
adminRouter.post(
    "/upload-product-image",
    auth,
    admin,
    upload.single("image"),
    uploadProductImage
);

// Send notification to all users
adminRouter.post(
    "/send-notification",
    auth,
    admin,
    sendNotificationToAll
);

export default adminRouter;
