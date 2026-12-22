import prisma from "../config/prisma.js";
import { logError } from "../middleware/logger.middleware.js";

const findWholesaler = (userId) =>
  prisma.wholesaler.findUnique({
    where: { id: userId },
    select: { id: true },
  });

const notFound = (res) =>
  res.status(404).json({
    success: false,
    message: "Product not found",
  });

const handleProductError = (res, operation, error) => {
  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "A product with this SKU already exists",
    });
  }

  if (error.code === "P2025") {
    return notFound(res);
  }

  logError(`Product ${operation} error`, error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

export const listProducts = async (req, res) => {
  try {
    const { search, page, limit } = req.productQuery;
    const where = {
      wholesaler_id: req.user.userId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    // run together, each query is a round trip
    const [wholesaler, products, total] = await Promise.all([
      findWholesaler(req.user.userId),
      prisma.product.findMany({
        where,
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    if (!wholesaler) {
      return res.status(404).json({
        success: false,
        message: "Wholesaler not found",
      });
    }

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleProductError(res, "list", error);
  }
};

export const getProduct = async (req, res) => {
  try {
    const wholesaler = await findWholesaler(req.user.userId);

    if (!wholesaler) {
      return notFound(res);
    }

    const product = await prisma.product.findFirst({
      where: {
        id: req.productId,
        wholesaler_id: wholesaler.id,
      },
    });

    if (!product) {
      return notFound(res);
    }

    return res.status(200).json({ success: true, product });
  } catch (error) {
    return handleProductError(res, "read", error);
  }
};

export const createProduct = async (req, res) => {
  try {
    const wholesaler = await findWholesaler(req.user.userId);

    if (!wholesaler) {
      return res.status(404).json({
        success: false,
        message: "Wholesaler not found",
      });
    }

    const product = await prisma.product.create({
      data: {
        ...req.body,
        wholesaler_id: wholesaler.id,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    return handleProductError(res, "create", error);
  }
};

export const updateProduct = async (req, res) => {
  try {
    const wholesaler = await findWholesaler(req.user.userId);

    if (!wholesaler) {
      return notFound(res);
    }

    const existing = await prisma.product.findFirst({
      where: {
        id: req.productId,
        wholesaler_id: wholesaler.id,
      },
    });

    if (!existing) {
      return notFound(res);
    }

    const sellingPrice =
      req.body.selling_price === undefined
        ? Number(existing.selling_price)
        : req.body.selling_price;
    const mrp = req.body.mrp === undefined ? Number(existing.mrp) : req.body.mrp;

    if (sellingPrice > mrp) {
      return res.status(400).json({
        success: false,
        message: "Selling price cannot be more than MRP",
      });
    }

    const product = await prisma.product.update({
      where: { id: existing.id },
      data: req.body,
    });

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    return handleProductError(res, "update", error);
  }
};

export const updateProductStatus = async (req, res) => {
  try {
    const wholesaler = await findWholesaler(req.user.userId);

    if (!wholesaler) {
      return notFound(res);
    }

    const existing = await prisma.product.findFirst({
      where: {
        id: req.productId,
        wholesaler_id: wholesaler.id,
      },
      select: { id: true },
    });

    if (!existing) {
      return notFound(res);
    }

    const product = await prisma.product.update({
      where: { id: existing.id },
      data: { status: req.body.status },
    });

    return res.status(200).json({
      success: true,
      message: "Product status updated successfully",
      product,
    });
  } catch (error) {
    return handleProductError(res, "status update", error);
  }
};