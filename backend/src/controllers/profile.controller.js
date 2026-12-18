import prisma from "../config/prisma.js";

import bcrypt from "bcrypt";


// ========================================
// Safe User Selection
// ========================================

const userSelect = {

    id: true,
    name: true,
    email: true,
    phone: true,
    address: true,
    last_login_at: true,
    createdAt: true,
    updatedAt: true,

};


// ========================================
// Safe Wholesaler Selection
// ========================================

const wholesalerSelect = {

    id: true,
    business_name: true,
    email: true,
    phone: true,
    address: true,
    gst_number: true,
    created_at: true,
    updated_at: true,

};


// ========================================
// Get Authorized Wholesaler
// ========================================

const getWholesaler = async (userId) => {

    const wholesalers = await prisma.wholesaler.findMany({

        where: {

            user_id: userId,

        },

        select: {

            id: true,

        },

        take: 2,

    });


    if (wholesalers.length !== 1) {

        const error = new Error(
            "Authorized wholesale business required"
        );

        error.status = 403;

        throw error;

    }


    return wholesalers[0];

};


// ========================================
// Common Error Handler
// ========================================

const handleError = (res, error) => {

    if (error.code === "P2025") {

        return res.status(404).json({

            success: false,

            message: "Account or business not found",

        });

    }


    if (error.status === 403) {

        return res.status(403).json({

            success: false,

            message: error.message,

        });

    }


    console.error("Profile controller error:", error);


    return res.status(500).json({

        success: false,

        message: "Internal server error",

    });

};


// ========================================
// Update Personal Details
// PATCH /api/profile/personal
// ========================================

export const updatePersonalDetails = async (req, res) => {

    try {

        const userId = req.user.userId;


        const {

            name,
            phone,
            address,

        } = req.body;


        const user = await prisma.user.update({

            where: {

                id: userId,

            },

            data: {

                name,
                phone,
                address,

            },

            select: userSelect,

        });


        return res.status(200).json({

            success: true,

            message: "Personal details updated successfully",

            user,

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// Update Business Details
// PATCH /api/profile/business
// ========================================

export const updateBusinessDetails = async (req, res) => {

    try {

        const userId = req.user.userId;

        const {

            business_name,
            email,
            phone,
            gst_number,
            address,

        } = req.body;


        const updatedWholesaler = await prisma.wholesaler.update({

            where: {

                id: userId,

            },

            data: {

                business_name,
                email,
                phone,
                gst_number,
                address,

            },

            select: wholesalerSelect,

        });


        return res.status(200).json({

            success: true,

            message: "Business details updated successfully",

            wholesaler: updatedWholesaler,

        });

    } catch (error) {

        if (error.code === "P2002") {

            return res.status(409).json({

                success: false,

                message: "GST number is already registered",

                errors: [

                    {

                        field: "gst_number",

                        message: "This GST number is already registered",

                    },

                ],

            });

        }


        return handleError(res, error);

    }

};


// ========================================
// Change Password
// PATCH /api/profile/password
// ========================================

export const changePassword = async (req, res) => {

    try {

        const userId = req.user.userId;


        const {

            current_password,
            new_password,

        } = req.body;


        // ========================================
        // Get User Password
        // ========================================

        const user = await prisma.wholesaler.findUnique({

            where: {

                id: userId,

            },

            select: {

                id: true,

                hashed_password: true,

            },

        });


        if (!user) {

            return res.status(404).json({

                success: false,

                message: "User not found",

            });

        }


        // ========================================
        // Verify Current Password
        // ========================================

        const isPasswordValid = await bcrypt.compare(

            current_password,

            user.hashed_password

        );


        if (!isPasswordValid) {

            return res.status(400).json({

                success: false,

                message: "Current password is incorrect",

                errors: [

                    {

                        field: "current_password",

                        message: "Current password is incorrect",

                    },

                ],

            });

        }


        // ========================================
        // Prevent Reusing Current Password
        // ========================================

        const isSamePassword = await bcrypt.compare(

            new_password,

            user.hashed_password

        );


        if (isSamePassword) {

            return res.status(400).json({

                success: false,

                message: "New password must be different",

                errors: [

                    {

                        field: "new_password",

                        message: "New password must be different",

                    },

                ],

            });

        }


        // ========================================
        // Hash New Password
        // ========================================

        const hashedPassword = await bcrypt.hash(

            new_password,

            12

        );


        // ========================================
        // Update Password and Revoke Sessions
        // ========================================

        const updated = await prisma.$transaction(

            async (tx) => {

                const result = await tx.wholesaler.updateMany({

                    where: {

                        id: userId,

                        hashed_password: user.hashed_password,

                    },

                    data: {

                        hashed_password: hashedPassword,

                    },

                });


                if (result.count !== 1) {

                    return false;

                }


                await tx.refreshToken.updateMany({

                    where: {

                        wholesaler_id: userId,

                        revoked_at: null,

                    },

                    data: {

                        revoked_at: new Date(),

                    },

                });


                return true;

            }

        );


        if (!updated) {

            return res.status(409).json({

                success: false,

                message: "Password has already changed. Please log in again.",

            });

        }


        return res.status(200).json({

            success: true,

            message: "Password updated successfully. Please log in again.",

            requires_login: true,

        });

    } catch (error) {

        return handleError(res, error);

    }

};