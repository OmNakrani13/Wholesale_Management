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

const TITLES = {
    add: "Add Product",
    edit: "Edit Product",
    view: "Product Details",
    activate: "Activate Product",
    deactivate: "Deactivate Product",
};

// The form fields, in order. options = dropdown, wide = takes a full row.
const FIELDS = [
    { name: "name", label: "Product Name", placeholder: "Enter product name", wide: true, required: true },
    { name: "sku", label: "SKU", placeholder: "Enter product SKU", required: true },
    { name: "category", label: "Category", placeholder: "Enter category" },
    { name: "unit", label: "Unit", options: UNITS, required: true },
    { name: "selling_price", label: "Default Selling Price (₹)", type: "number", step: "0.01", required: true },
    { name: "mrp", label: "MRP (₹)", type: "number", step: "0.01", required: true },
    { name: "gst_rate", label: "GST Rate", options: GST_RATES, suffix: "%", required: true },
    { name: "min_stock", label: "Minimum Stock", type: "number", step: "1", required: true },
    { name: "description", label: "Description", placeholder: "Enter product description", textarea: true, wide: true },
];

const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700";

const errorClass =
    "mt-1 text-xs font-medium text-red-500";

const primaryButton =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700";

const dangerButton =
    "cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700";

const secondaryButton =
    "cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

// Form inputs hold strings; a saved product holds numbers.
const toFormValues = (product) =>
    Object.fromEntries(
        FIELDS.map(({ name }) => [
            name,
            product?.[name] == null ? "" : String(product[name]),
        ])
    );


// ========================================
// Pop-up for every product action. `type` picks what it shows:
// add / edit -> form, view -> details, activate / deactivate -> confirmation.
// ========================================

export default function ProductModal({
    type,
    product,
    onClose,
    onSave,
    onToggleStatus,
}) {

    const dialogRef = useRef(null);

    // showModal() gives the dark backdrop, keeps focus inside and closes on Esc.
    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();

        return () => dialog.close();
    }, []);

    const isConfirm = type === "activate" || type === "deactivate";

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="product-modal-title"
            onCancel={(e) => {
                // Esc key: let the page close it, so its state stays in step.
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                // A click on the dark backdrop lands on the <dialog> itself.
                if (e.target === dialogRef.current) onClose();
            }}
            className={`fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50 ${
                isConfirm ? "max-w-md" : "max-w-2xl"
            }`}
        >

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

            {(type === "add" || type === "edit") && (
                <ProductForm
                    type={type}
                    product={product}
                    onSave={onSave}
                    onClose={onClose}
                />
            )}

            {type === "view" && (
                <ProductDetails product={product} onClose={onClose} />
            )}

            {isConfirm && (
                <StatusConfirm
                    type={type}
                    product={product}
                    onConfirm={() => onToggleStatus(product.id)}
                    onClose={onClose}
                />
            )}

        </dialog>
    );
}


// ========================================
// Add / Edit form
// ========================================

function ProductForm({ type, product, onSave, onClose }) {

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(productSchema),
        defaultValues: toFormValues(product),
    });

    // Runs only when every rule in productSchema passes. onSave returns a
    // message when another product already uses this SKU.
    const submit = (data) => {
        const skuError = onSave(data);

        if (skuError) {
            setError("sku", { message: skuError });
        }
    };

    return (
        <form onSubmit={handleSubmit(submit)} noValidate>

            <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">

                {FIELDS.map((field) => (
                    <label
                        key={field.name}
                        className={field.wide ? "sm:col-span-2" : ""}
                    >
                        <span className={labelClass}>
                            {field.label}
                            {field.required && (
                                <span className="ml-1 text-red-500">*</span>
                            )}
                        </span>

                        <FieldInput
                            field={field}
                            register={register}
                            invalid={Boolean(errors[field.name])}
                        />

                        {errors[field.name] && (
                            <p className={errorClass}>
                                {errors[field.name].message}
                            </p>
                        )}
                    </label>
                ))}

            </div>

            <Footer>
                <button type="button" onClick={onClose} className={secondaryButton}>
                    Cancel
                </button>

                <button type="submit" className={primaryButton}>
                    {type === "add" ? "Save Product" : "Save Changes"}
                </button>
            </Footer>

        </form>
    );
}

function FieldInput({ field, register, invalid }) {

    const props = {
        ...register(field.name),
        "aria-invalid": invalid,
        className: inputClass,
    };

    if (field.options) {
        return (
            <select {...props}>
                <option value="">Select {field.label}</option>

                {field.options.map((option) => (
                    <option key={option} value={option}>
                        {option}{field.suffix}
                    </option>
                ))}
            </select>
        );
    }

    if (field.textarea) {
        return (
            <textarea
                {...props}
                rows={3}
                placeholder={field.placeholder}
                className={`${inputClass} resize-none`}
            />
        );
    }

    return (
        <input
            {...props}
            type={field.type || "text"}
            step={field.step}
            min={field.type === "number" ? 0 : undefined}
            placeholder={field.placeholder}
        />
    );
}


// ========================================
// View details
// ========================================

function ProductDetails({ product, onClose }) {

    const details = [
        ["Product ID", product.id],
        ["SKU", product.sku],
        ["Product Name", product.name],
        ["Category", product.category || "—"],
        ["Unit", product.unit],
        ["Selling Price", formatCurrency(product.selling_price)],
        ["MRP", formatCurrency(product.mrp)],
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
                        <dt className="text-sm text-gray-500">{label}</dt>

                        <dd className="mt-1 break-words text-sm font-medium text-gray-900">
                            {value}
                        </dd>
                    </div>
                ))}

            </dl>

            <Footer>
                <button type="button" onClick={onClose} className={secondaryButton}>
                    Close
                </button>
            </Footer>
        </>
    );
}


// ========================================
// Activate / Deactivate confirmation
// ========================================

function StatusConfirm({ type, product, onConfirm, onClose }) {
    return (
        <>
            <p className="p-6 text-sm text-gray-600">
                Are you sure you want to {type}{" "}
                <strong className="text-gray-900">{product.name}</strong>
                {" "}({product.sku})?
            </p>

            <Footer>
                <button type="button" onClick={onClose} className={secondaryButton}>
                    Cancel
                </button>

                <button
                    type="button"
                    onClick={onConfirm}
                    className={type === "deactivate" ? dangerButton : primaryButton}
                >
                    {type === "activate" ? "Activate" : "Deactivate"}
                </button>
            </Footer>
        </>
    );
}

function Footer({ children }) {
    return (
        <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
            {children}
        </div>
    );
}
