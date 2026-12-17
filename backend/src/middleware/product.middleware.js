import {
  productIdSchema,
  productListQuerySchema,
} from "../schemas/product.schema.js";

export const validateProductId = (req, res, next) => {
  const result = productIdSchema.safeParse(req.params.id);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }

  req.productId = result.data;
  return next();
};

export const validateProductQuery = (req, res, next) => {
  const result = productListQuerySchema.safeParse(req.query);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.productQuery = result.data;
  return next();
};