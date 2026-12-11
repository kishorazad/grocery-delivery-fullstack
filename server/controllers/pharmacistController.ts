import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";

const publicProfile = (profile: any) => ({
    id: profile.id,
    registrationNumber: profile.registrationNumber,
    pharmacyCouncil: profile.pharmacyCouncil,
    registrationState: profile.registrationState,
    contactPhone: profile.contactPhone,
    status: profile.status,
    rejectionReason: profile.rejectionReason,
    reviewedAt: profile.reviewedAt,
    createdAt: profile.createdAt,
});

export const applyAsPharmacist = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        const { registrationNumber, pharmacyCouncil, registrationState, contactPhone } = req.body;
        if (!userId) return res.status(401).json({ message: "Authentication required" });
        if (![registrationNumber, pharmacyCouncil, registrationState, contactPhone].every((v) => typeof v === "string" && v.trim())) {
            return res.status(400).json({ message: "Registration number, pharmacy council, state and contact phone are required" });
        }
        const existing = await prisma.pharmacistProfile.findUnique({ where: { userId } });
        if (existing && existing.status !== "REJECTED") {
            return res.status(409).json({ message: "A pharmacist application already exists", profile: publicProfile(existing) });
        }
        const profile = await prisma.pharmacistProfile.upsert({
            where: { userId },
            create: { userId, registrationNumber: registrationNumber.trim(), pharmacyCouncil: pharmacyCouncil.trim(), registrationState: registrationState.trim(), contactPhone: contactPhone.trim() },
            update: { registrationNumber: registrationNumber.trim(), pharmacyCouncil: pharmacyCouncil.trim(), registrationState: registrationState.trim(), contactPhone: contactPhone.trim(), status: "PENDING", rejectionReason: null, reviewedAt: null, reviewedById: null },
        });
        return res.status(201).json({ profile: publicProfile(profile), message: "Application submitted for admin verification" });
    } catch (error) {
        console.error("PHARMACIST APPLICATION ERROR", error);
        return res.status(500).json({ message: "Unable to submit pharmacist application" });
    }
};

export const getMyPharmacistProfile = async (req: Request, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: "Authentication required" });
        const profile = await prisma.pharmacistProfile.findUnique({ where: { userId } });
        return res.json({ profile: profile ? publicProfile(profile) : null });
    } catch (error) {
        console.error("PHARMACIST PROFILE ERROR", error);
        return res.status(500).json({ message: "Unable to load pharmacist profile" });
    }
};

export const listPharmacistApplications = async (_req: Request, res: Response) => {
    try {
        const profiles = await prisma.pharmacistProfile.findMany({
            include: { user: { select: { id: true, name: true, email: true } } },
            orderBy: { createdAt: "desc" },
        });
        return res.json({ applications: profiles.map((p: any) => ({ ...publicProfile(p), user: p.user })) });
    } catch (error) {
        console.error("PHARMACIST APPLICATION LIST ERROR", error);
        return res.status(500).json({ message: "Unable to load pharmacist applications" });
    }
};

export const reviewPharmacistApplication = async (req: Request, res: Response) => {
    try {
        const reviewerId = req.user?.id;
        const { status, rejectionReason } = req.body;
        const applicationId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!reviewerId) return res.status(401).json({ message: "Authentication required" });
        if (!applicationId) return res.status(400).json({ message: "Application ID is required" });
        if (!["VERIFIED", "REJECTED", "PENDING"].includes(status)) {
            return res.status(400).json({ message: "Invalid application status" });
        }
        if (status === "VERIFIED") return res.status(423).json({ message: "Pharmacist activation is locked until private registration-document upload and independent council verification are implemented. Do not activate using a typed reference alone." });
        if (status === "REJECTED" && !(typeof rejectionReason === "string" && rejectionReason.trim())) {
            return res.status(400).json({ message: "A reason is required when rejecting an application" });
        }
        const existing = await prisma.pharmacistProfile.findUnique({ where: { id: applicationId } });
        if (!existing) return res.status(404).json({ message: "Application not found" });
        const result = await prisma.$transaction(async (tx: any) => {
            const profile = await tx.pharmacistProfile.update({
                where: { id: applicationId },
                data: { status, rejectionReason: status === "REJECTED" ? rejectionReason.trim() : null, reviewedAt: new Date(), reviewedById: reviewerId },
            });
            await tx.user.update({
                where: { id: profile.userId },
                data: { role: "USER" },
            });
            return profile;
        });
        return res.json({ profile: publicProfile(result), message: "Application updated. Pharmacist access remains disabled until document verification is completed." });
    } catch (error) {
        console.error("PHARMACIST REVIEW ERROR", error);
        return res.status(500).json({ message: "Unable to update pharmacist application" });
    }
};

export const requireVerifiedPharmacist = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: "Authentication required" });
        const profile = await prisma.pharmacistProfile.findUnique({ where: { userId } });
        if (!profile || profile.status !== "VERIFIED") return res.status(403).json({ message: "Verified pharmacist access required" });
        next();
    } catch (error) {
        console.error("PHARMACIST AUTH ERROR", error);
        return res.status(500).json({ message: "Unable to verify pharmacist access" });
    }
};
