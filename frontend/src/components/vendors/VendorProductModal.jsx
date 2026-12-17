import {
    useEffect,
    useRef,
    useState,
} from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { z } from "zod";

import { X } from "lucide-react";

import Footer from "../common/Footer";

import {
    addVendorProduct,
    updateVendorProduct,
    removeVendorProduct,
} from "../../services/vendorProduct.service";


// ========================================
// Validation Schemas
// ========================================

const purchasePriceSchema = z.string()
    .trim()
    .regex(
        /^\d{1,10}(\.\d{1,2})?$/,
        "Enter a valid purchase price"
    )
    .refine(
        (value) => Number(value) > 0,
        "Purchase price must be greater than zero"
    );


const addSchema = z.object({

    product_id: z.string()
        .regex(/^[1-9]\d*$/, "Select a product")
        .transform(Number)
        .refine(Number.isSafeInteger, "Invalid product"),

    purchase_price: purchasePriceSchema,

});


const editSchema = z.object({

    purchase_price: purchasePriceSchema,

});


const TITLES = {
    add: "Add Product to Vendor",
    edit: "Edit Vendor Product",
    remove: "Remove Product",
};


const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const PRIMARY_BUTTON =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50";

const SECONDARY_BUTTON =
    "cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50";

const DANGER_BUTTON =
    "cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50";


// ========================================
// Main Modal
// ========================================

export default function VendorProductModal({
    type,
    vendorId,
    vendorProduct,
    availableProducts,
    accessToken,
    onClose,
    onSuccess,
}) {

    const dialogRef = useRef(null);

    const [busy, setBusy] = useState(false);


    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };

    }, []);


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="vendor-product-modal-title"
            onCancel={(e) => {
                e.preventDefault();

                if (!busy) onClose();
            }}
            onClick={(e) => {
                if (
                    e.target === dialogRef.current &&
                    !busy
                ) {
                    onClose();
                }
            }}
            className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50"
        >

            {/* Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="vendor-product-modal-title"
                    className="text-lg font-semibold text-gray-900"
                >
                    {TITLES[type]}
                </h2>

                <button
                    type="button"
                    disabled={busy}
                    onClick={onClose}
                    aria-label="Close modal"
                    className="cursor-pointer rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >
                    <X size={20} />
                </button>

            </div>


            {type === "remove" ? (

                <RemoveConfirm
                    vendorId={vendorId}
                    vendorProduct={vendorProduct}
                    accessToken={accessToken}
                    onClose={onClose}
                    onSuccess={onSuccess}
                    onBusy={setBusy}
                />

            ) : (

                <VendorProductForm
                    type={type}
                    vendorId={vendorId}
                    vendorProduct={vendorProduct}
                    availableProducts={availableProducts}
                    accessToken={accessToken}
                    onClose={onClose}
                    onSuccess={onSuccess}
                    onBusy={setBusy}
                />

            )}

        </dialog>

    );

}


// ========================================
// Add / Edit Form
// ========================================

function VendorProductForm({
    type,
    vendorId,
    vendorProduct,
    availableProducts,
    accessToken,
    onClose,
    onSuccess,
    onBusy,
}) {

    const isEdit = type === "edit";


    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm({

        resolver: zodResolver(
            isEdit ? editSchema : addSchema
        ),

        defaultValues: {

            product_id: String(
                vendorProduct?.product_id ?? ""
            ),

            purchase_price: String(
                vendorProduct?.purchase_price ?? ""
            ),

        },

    });


    // Submit Vendor Product

    const onSubmit = async (data) => {

        clearErrors("root");

        onBusy(true);

        try {

            let result;

            if (isEdit) {

                result = await updateVendorProduct(
                    vendorId,
                    vendorProduct.id,
                    {
                        purchase_price: data.purchase_price,
                    },
                    accessToken
                );

            } else {

                result = await addVendorProduct(
                    vendorId,
                    data,
                    accessToken
                );

            }


            if (!result.vendor_product) {
                throw new Error("Invalid server response.");
            }


            await onSuccess(
                type,
                result.vendor_product
            );

            onClose();

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach((issue) => {

                    if (
                        ["product_id", "purchase_price"]
                            .includes(issue.field)
                    ) {

                        setError(issue.field, {
                            type: "server",
                            message: issue.message,
                        });

                    }

                });

            }

            setError("root", {
                type: "server",
                message: error.message ||
                    "Failed to save vendor product.",
            });

        } finally {

            onBusy(false);

        }

    };


    return (

        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
        >

            <div className="space-y-5 p-6">

                {/* Server Error */}

                {errors.root && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >
                        {errors.root.message}
                    </div>

                )}


                {/* Select Product */}

                <label className="block">

                    <span className="mb-2 block text-sm font-medium text-gray-700">

                        {isEdit ? "Product" : "Select Product"}

                        {!isEdit && (
                            <span className="ml-1 text-red-500">
                                *
                            </span>
                        )}

                    </span>


                    {isEdit ? (

                        <input
                            type="text"
                            value={`${vendorProduct.product.name} — ${vendorProduct.product.sku}`}
                            readOnly
                            className={`${INPUT_CLASS} bg-gray-100`}
                        />

                    ) : (

                        <select
                            {...register("product_id")}
                            disabled={isSubmitting}
                            className={INPUT_CLASS}
                        >

                            <option value="">
                                Select a product from master catalogue
                            </option>

                            {availableProducts.map((product) => (

                                <option
                                    key={product.id}
                                    value={product.id}
                                >
                                    {product.name} — {product.sku}
                                </option>

                            ))}

                        </select>

                    )}


                    {errors.product_id && (

                        <p className="mt-1 text-xs text-red-600">
                            {errors.product_id.message}
                        </p>

                    )}


                    {!isEdit && availableProducts.length === 0 && (

                        <p className="mt-2 text-xs text-gray-500">
                            No additional active products are available.
                        </p>

                    )}

                </label>


                {/* Purchase Price */}

                <label className="block">

                    <span className="mb-2 block text-sm font-medium text-gray-700">

                        Purchase Price

                        <span className="ml-1 text-red-500">
                            *
                        </span>

                    </span>


                    <div className="flex overflow-hidden rounded-lg border border-gray-300 focus-within:border-blue-600">

                        <span className="flex items-center border-r border-gray-300 bg-gray-50 px-4 text-sm text-gray-600">
                            ₹
                        </span>

                        <input
                            {...register("purchase_price")}
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            disabled={isSubmitting}
                            className="w-full px-3 py-2.5 text-right text-sm outline-none disabled:bg-gray-100"
                        />

                    </div>


                    {errors.purchase_price && (

                        <p className="mt-1 text-xs text-red-600">
                            {errors.purchase_price.message}
                        </p>

                    )}

                </label>

            </div>


            {/* Footer */}

            <Footer>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className={SECONDARY_BUTTON}
                >
                    Cancel
                </button>


                <button
                    type="submit"
                    disabled={
                        isSubmitting ||
                        (!isEdit && availableProducts.length === 0)
                    }
                    className={PRIMARY_BUTTON}
                >
                    {isSubmitting
                        ? "Saving..."
                        : isEdit
                            ? "Save Changes"
                            : "Add Product"}
                </button>

            </Footer>

        </form>

    );

}


// ========================================
// Remove Product Confirmation
// ========================================

function RemoveConfirm({
    vendorId,
    vendorProduct,
    accessToken,
    onClose,
    onSuccess,
    onBusy,
}) {

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [serverError, setServerError] =
        useState("");


    const handleRemove = async () => {

        setIsSubmitting(true);

        setServerError("");

        onBusy(true);

        try {

            await removeVendorProduct(
                vendorId,
                vendorProduct.id,
                accessToken
            );

            await onSuccess(
                "remove",
                vendorProduct
            );

            onClose();

        } catch (error) {

            setServerError(
                error.message ||
                "Failed to remove product."
            );

        } finally {

            setIsSubmitting(false);

            onBusy(false);

        }

    };


    return (

        <>

            <div className="space-y-4 p-6">

                {serverError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >
                        {serverError}
                    </div>

                )}


                <p className="text-sm text-gray-700">

                    Remove{" "}

                    <strong>
                        {vendorProduct.product.name}
                    </strong>

                    {" "}from this vendor?

                </p>


                <p className="text-xs text-gray-500">

                    This will not remove the product from your master catalogue.

                </p>

            </div>


            <Footer>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className={SECONDARY_BUTTON}
                >
                    Go Back
                </button>


                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleRemove}
                    className={DANGER_BUTTON}
                >
                    {isSubmitting
                        ? "Removing..."
                        : "Remove"}
                </button>

            </Footer>

        </>

    );

}