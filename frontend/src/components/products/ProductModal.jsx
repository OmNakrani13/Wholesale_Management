import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";

import {
    productSchema,
    UNITS,
    GST_RATES,
} from "../../schemas/product.schema";

import { formatCurrency } from "../../utils/format";
import { useState } from "react";
import Footer from "../common/Footer";

// ========================================
// Modal Titles
// ========================================

const API_URL = import.meta.env.VITE_API_URL;

const TITLES = {
    add: "Add Product",
    edit: "Edit Product",
    view: "Product Details",
    activate: "Activate Product",
    deactivate: "Deactivate Product",
};

// ========================================
// Form Fields
// ========================================

const FIELDS = [
    {
        name: "name",
        label: "Product Name",
        placeholder: "Enter product name",
        wide: true,
        required: true,
    },
    {
        name: "sku",
        label: "SKU",
        placeholder: "Enter product SKU",
        required: true,
    },
    {
        name: "unit",
        label: "Unit",
        options: UNITS,
        required: true,
    },
    {
        name: "selling_price",
        label: "Default Selling Price (₹)",
        type: "number",
        step: "0.01",
        required: true,
    },
    {
        name: "mrp",
        label: "MRP (₹)",
        type: "number",
        step: "0.01",
        required: true,
    },
    {
        name: "gst_rate",
        label: "GST Rate",
        options: GST_RATES,
        suffix: "%",
        required: true,
    },
    {
        name: "min_stock",
        label: "Minimum Stock",
        type: "number",
        step: "1",
        required: true,
    },
    {
        name: "description",
        label: "Description",
        placeholder: "Enter product description",
        textarea: true,
        wide: true,
    },
];

// ========================================
// Common Styles
// ========================================

const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700";

const errorClass =
    "mt-1 text-xs font-medium text-red-500";

const primaryButton =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButton =
    "cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700";

const secondaryButton =
    "cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50";

// ========================================
// Convert Product to Form Values
// ========================================

const toFormValues = (product) =>
    Object.fromEntries(
        FIELDS.map(({ name }) => [
            name,
            product?.[name] == null
                ? ""
                : String(product[name]),
        ])
    );

// ========================================
// Main Product Modal
// ========================================

export default function ProductModal({
    type,
    product,
    onClose,
    onSave,
    onToggleStatus,
    accessToken,
}) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();

        return () => dialog.close();
    }, []);

    const isConfirm =
        type === "activate" || type === "deactivate";

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="product-modal-title"
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                if (e.target === dialogRef.current) {
                    onClose();
                }
            }}
            className={`fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50 ${isConfirm ? "max-w-md" : "max-w-2xl"
                }`}
        >
            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h2
                    id="product-modal-title"
                    className="text-lg font-semibold text-gray-900"
                >
                    {TITLES[type]}
                </h2>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                    <X size={20} />
                </button>
            </div>

            {/* Add / Edit Product */}

            {(type === "add" || type === "edit") && (
                <ProductForm
                    type={type}
                    product={product}
                    onSave={onSave}
                    onClose={onClose}
                    accessToken={accessToken}
                />
            )}

            {/* View Product */}

            {type === "view" && (
                <ProductDetails
                    product={product}
                    onClose={onClose}
                />
            )}

            {/* Activate / Deactivate Product */}

            {isConfirm && (
                <StatusConfirm
                    type={type}
                    product={product}
                    onConfirm={() =>
                        onToggleStatus(
                            product.id,
                            type === "activate" ? "Active" : "Inactive"
                        )
                    }
                    onClose={onClose}
                />
            )}
        </dialog>
    );
}

// ========================================
// Add / Edit Product Form
// ========================================

function ProductForm({
    type,
    product,
    onSave,
    onClose,
    accessToken,
}) {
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
        resolver: zodResolver(productSchema),
        defaultValues: toFormValues(product),
    });

    // ========================================
    // Submit Functionality
    // ========================================

    const onSubmit = async (data) => {

        clearErrors();

        try {

            const isEdit = type === "edit";

            const url = isEdit
                ? `${API_URL}/products/${product.id}`
                : `${API_URL}/products`;

            const response = await fetch(url, {
                method: isEdit ? "PATCH" : "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${accessToken}`,
                },

                credentials: "include",

                body: JSON.stringify({
                    name: data.name,
                    sku: data.sku,
                    unit: data.unit,
                    selling_price: data.selling_price,
                    mrp: data.mrp,
                    gst_rate: data.gst_rate,
                    min_stock: data.min_stock,
                    description: data.description,
                }),
            });

            const result = await response.json();

            // Duplicate SKU error
            if (response.status === 409) {

                setError("sku", {
                    type: "server",
                    message: result.message || "SKU already exists.",
                });

                return;
            }

            // Other backend errors
            if (!response.ok) {

                throw new Error(
                    result.message || "Failed to save product."
                );

            }

            // Update the product list in the parent component
            await onSave?.(result.product);

            // Close modal after successful submission
            onClose();

        } catch (error) {

            setError("root", {
                type: "server",
                message:
                    error.message ||
                    "Something went wrong. Please try again.",
            });

        }
    };
    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
        >
            {/* General Server Error */}

            {errors.root && (
                <div
                    role="alert"
                    className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                >
                    {errors.root.message}
                </div>
            )}

            {/* Dynamic Form Fields */}

            <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
                {FIELDS.map((field) => (
                    <label
                        key={field.name}
                        className={
                            field.wide
                                ? "sm:col-span-2"
                                : ""
                        }
                    >
                        <span className={labelClass}>
                            {field.label}

                            {field.required && (
                                <span className="ml-1 text-red-500">
                                    *
                                </span>
                            )}
                        </span>

                        <FieldInput
                            field={field}
                            register={register}
                            invalid={Boolean(
                                errors[field.name]
                            )}
                            disabled={isSubmitting}
                        />

                        {/* Field Validation Error */}

                        {errors[field.name] && (
                            <p className={errorClass}>
                                {errors[field.name].message}
                            </p>
                        )}
                    </label>
                ))}
            </div>

            {/* Form Footer */}

            <Footer>
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className={secondaryButton}
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={primaryButton}
                >
                    {isSubmitting
                        ? "Saving..."
                        : type === "add"
                            ? "Save Product"
                            : "Save Changes"}
                </button>
            </Footer>
        </form>
    );
}

// ========================================
// Dynamic Form Input
// ========================================

function FieldInput({
    field,
    register,
    invalid,
    disabled,
}) {
    const props = {
        ...register(field.name),
        "aria-invalid": invalid,
        disabled,
        className: `${inputClass} ${invalid
            ? "border-red-500 focus:border-red-500 focus:ring-red-100"
            : ""
            } disabled:cursor-not-allowed disabled:bg-gray-100`,
    };

    // ========================================
    // Dropdown Input
    // ========================================

    if (field.options) {
        return (
            <select {...props}>
                <option value="">
                    Select {field.label}
                </option>

                {field.options.map((option) => (
                    <option
                        key={option}
                        value={option}
                    >
                        {option}
                        {field.suffix}
                    </option>
                ))}
            </select>
        );
    }

    // ========================================
    // Textarea Input
    // ========================================

    if (field.textarea) {
        return (
            <textarea
                {...props}
                rows={3}
                placeholder={field.placeholder}
                className={`${props.className} resize-none`}
            />
        );
    }

    // ========================================
    // Text / Number Input
    // ========================================

    return (
        <input
            {...props}
            type={field.type || "text"}
            step={field.step}
            min={
                field.type === "number"
                    ? 0
                    : undefined
            }
            placeholder={field.placeholder}
        />
    );
}

// ========================================
// View Product Details
// ========================================

function ProductDetails({
    product,
    onClose,
}) {
    const details = [
        ["Product ID", product.id],
        ["SKU", product.sku],
        ["Product Name", product.name],
        ["Unit", product.unit],
        [
            "Selling Price",
            formatCurrency(product.selling_price),
        ],
        [
            "MRP",
            formatCurrency(product.mrp),
        ],
        ["GST Rate", `${product.gst_rate}%`],
        ["Minimum Stock", product.min_stock],
        ["Status", product.status],
        ["Description", product.description || "—"],
    ];

    return (
        <>
            <dl className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
                {details.map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-sm text-gray-500">
                            {label}
                        </dt>

                        <dd className="mt-1 break-words text-sm font-medium text-gray-900">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>

            <Footer>
                <button
                    type="button"
                    onClick={onClose}
                    className={secondaryButton}
                >
                    Close
                </button>
            </Footer>
        </>
    );
}

// ========================================
// Activate / Deactivate Confirmation
// ========================================

function StatusConfirm({
    type,
    product,
    onConfirm,
    onClose,
}) {

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [serverError, setServerError] = useState("");


    // ========================================
    // Confirm Status Change
    // ========================================

    const handleConfirm = async () => {

        if (isSubmitting) return;

        setIsSubmitting(true);

        setServerError("");

        try {

            await onConfirm();

            // Close modal only after successful API response

            onClose();

        } catch (error) {

            setServerError(
                error.message ||
                "Failed to update product status."
            );

        } finally {

            setIsSubmitting(false);

        }

    };


    return (
        <>

            {/* Server Error */}

            {serverError && (

                <div
                    role="alert"
                    className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                >
                    {serverError}
                </div>

            )}


            {/* Confirmation Message */}

            <p className="p-6 text-sm text-gray-600">

                Are you sure you want to {type}{" "}

                <strong className="text-gray-900">
                    {product.name}
                </strong>

                {" "}({product.sku})?

            </p>


            {/* Footer */}

            <Footer>

                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className={secondaryButton}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={isSubmitting}
                    className={`${type === "deactivate"
                        ? dangerButton
                        : primaryButton
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                >

                    {isSubmitting
                        ? "Updating..."
                        : type === "activate"
                            ? "Activate"
                            : "Deactivate"}

                </button>

            </Footer>

        </>
    );

}