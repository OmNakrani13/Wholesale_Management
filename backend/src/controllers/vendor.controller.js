import prisma from "../config/prisma.js";


// ========================================
// Helper: Get Authenticated Wholesaler
// ========================================

const getWholesaler = async (userId) => {

    const wholesalers = await prisma.wholesaler.findMany({

        where: {
            id: userId,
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
// Helper: Validate Vendor ID
// ========================================

const getVendorId = (id) => {

    const vendorId = Number(id);

    if (
        !Number.isSafeInteger(vendorId) ||
        vendorId <= 0 ||
        vendorId > 2147483647
    ) {

        const error = new Error("Invalid vendor ID");

        error.status = 400;

        throw error;

    }

    return vendorId;

};


// ========================================
// Helper: Format Vendor Response
// ========================================

const formatVendor = ({ _count, ...vendor }) => ({

    ...vendor,

    total_products: _count?.products ?? 0,

});


// ========================================
// Helper: Count Active Vendor Products
// ========================================

const productCount = (wholesalerId) => ({

    _count: {

        select: {

            products: {

                where: {

                    is_active: true,

                    product: {

                        wholesaler_id: wholesalerId,

                    },

                },

            },

        },

    },

});


// ========================================
// Helper: Handle Controller Errors
// ========================================

const handleError = (res, error) => {

    if (error.code === "P2002") {

        return res.status(409).json({

            success: false,

            message:
                "A vendor with this GST number already exists",

        });

    }

    if (error.code === "P2025") {

        return res.status(404).json({

            success: false,

            message: "Vendor not found",

        });

    }

    if (error.status === 400 || error.status === 403) {

        return res.status(error.status).json({

            success: false,

            message: error.message,

        });

    }

    console.error("Vendor controller error:", error);

    return res.status(500).json({

        success: false,

        message: "Internal server error",

    });

};


// ========================================
// 1. Get All Vendors
// GET /api/vendors
// ========================================

export const getVendors = async (req, res) => {

    try {

        const userId = req.user.userId;

        const wholesaler = await getWholesaler(userId);

        const vendors = await prisma.vendor.findMany({

            where: {

                wholesaler_id: wholesaler.id,

            },

            include: {

                _count: {

                    select: {

                        products: {

                            where: {

                                is_active: true,

                                product: {

                                    wholesaler_id: wholesaler.id,

                                },

                            },

                        },

                    },

                },

            },

            orderBy: {

                created_at: "desc",

            },

        });
        const formattedVendors = vendors.map(

            ({ _count, ...vendor }) => ({

                ...vendor,

                total_products: _count.products,

            })

        );
        return res.status(200).json({

            success: true,

            total: formattedVendors.length,

            vendors: formattedVendors,

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 2. Get Vendor By ID
// GET /api/vendors/:id
// ========================================

export const getVendorById = async (req, res) => {

    try {

        const userId = req.user.userId;

        const vendorId = getVendorId(req.params.id);

        const wholesaler = await getWholesaler(userId);

        const vendor = await prisma.vendor.findFirst({

            where: {

                id: vendorId,

                wholesaler_id: wholesaler.id,

            },

            include: productCount(wholesaler.id),

        });

        if (!vendor) {

            return res.status(404).json({

                success: false,

                message: "Vendor not found",

            });

        }

        return res.status(200).json({

            success: true,

            vendor: formatVendor(vendor),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 3. Create Vendor
// POST /api/vendors
// ========================================

export const createVendor = async (req, res) => {

    try {

        const userId = req.user.userId;

        const wholesaler = await getWholesaler(userId);

        const {

            vendor_name,

            contact_person,

            phone,

            email,

            gst_number,

            address,

        } = req.body;


        const vendor = await prisma.vendor.create({

            data: {

                wholesaler_id: wholesaler.id,

                vendor_name,

                contact_person,

                phone,

                email: email.toLowerCase(),

                gst_number: gst_number || null,

                address,

                status: "Active",

            },

        });


        return res.status(201).json({

            success: true,

            message: "Vendor created successfully",

            vendor: formatVendor(vendor),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 4. Update Vendor
// PATCH /api/vendors/:id
// ========================================

export const updateVendor = async (req, res) => {

    try {

        const userId = req.user.userId;

        const vendorId = getVendorId(req.params.id);

        const wholesaler = await getWholesaler(userId);

        const {

            vendor_name,

            contact_person,

            phone,

            email,

            gst_number,

            address,

        } = req.body;


        const vendor = await prisma.vendor.update({

            where: {

                id: vendorId,

                wholesaler_id: wholesaler.id,

            },

            data: {

                vendor_name,

                contact_person,

                phone,

                email: email.toLowerCase(),

                gst_number: gst_number || null,

                address,

            },

            include: productCount(wholesaler.id),

        });


        return res.status(200).json({

            success: true,

            message: "Vendor updated successfully",

            vendor: formatVendor(vendor),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 5. Update Vendor Status
// PATCH /api/vendors/:id/status
// ========================================

export const updateVendorStatus = async (req, res) => {

    try {

        const userId = req.user.userId;

        const vendorId = getVendorId(req.params.id);

        const wholesaler = await getWholesaler(userId);

        const { status } = req.body;


        const vendor = await prisma.vendor.update({

            where: {

                id: vendorId,

                wholesaler_id: wholesaler.id,

            },

            data: {
                status,
            },

            include: productCount(wholesaler.id),

        });


        return res.status(200).json({

            success: true,

            message:
                status === "Active"
                    ? "Vendor activated successfully"
                    : "Vendor deactivated successfully",

            vendor: formatVendor(vendor),

        });

    } catch (error) {

        return handleError(res, error);

    }

};