import { useState, useEffect, useRef } from "react";

import {
    Plus,
    Search,
    ChevronLeft,
    ChevronRight,
    X,
} from "lucide-react";

// ========================================
// Constants
// ========================================

const units = [
    "Bag",
    "Packet",
    "Bottle",
    "Tin",
    "Can",
    "Pouch",
    "Carton",
    "Pack",
    "Piece",
    "Tube",
    "Kg",
    "Litre",
];

const gstRates = [0, 5, 18, 40];

const PAGE_SIZE = 15;

const emptyProduct = {
    name: "",
    sku: "",
    category: "",
    unit: "",
    selling_price: "",
    mrp: "",
    gst_rate: "",
    min_stock: "",
    description: "",
};

// ========================================
// Common Styles
// ========================================

const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700";

const primaryButton =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700";

const secondaryButton =
    "cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50";

const thClass =
    "whitespace-nowrap px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";

const tdClass =
    "whitespace-nowrap px-4 py-3.5 text-sm text-gray-700";

const actionClass =
    "cursor-pointer text-sm font-medium text-blue-600 hover:underline";

// ========================================
// Currency Formatter
// ========================================

const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
    }).format(amount);

// ========================================
// Product Modal Component
// ========================================

function ProductModal({
    type,
    product,
    onClose,
    onSave,
    onToggleStatus,
}) {
    const dialogRef = useRef(null);

    const [formData, setFormData] = useState(
        product
            ? {
                ...emptyProduct,
                ...product,
                min_stock: product.min_stock ?? "",
            }
            : { ...emptyProduct }
    );

    const [error, setError] = useState("");

    const isForm = type === "add" || type === "edit";

    const isConfirmation =
        type === "activate" || type === "deactivate";

    const titles = {
        add: "Add Product",
        edit: "Edit Product",
        view: "Product Details",
        activate: "Activate Product",
        deactivate: "Deactivate Product",
    };

    // Open Modal
    useEffect(() => {
        const dialog = dialogRef.current;

        dialog.showModal();

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };
    }, []);

    // Handle Input Changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };

    // Handle Form Submission
    const handleSubmit = (e) => {
        e.preventDefault();

        const data = {
            ...formData,
            name: formData.name.trim(),
            sku: formData.sku.trim().toUpperCase(),
            category: formData.category.trim(),
            selling_price: Number(formData.selling_price),
            mrp: Number(formData.mrp),
            gst_rate: Number(formData.gst_rate),
            min_stock: Number(formData.min_stock),
        };

        if (!data.name || !data.sku) {
            setError("Product name and SKU are required.");
            return;
        }

        if (data.selling_price > data.mrp) {
            setError("Selling price cannot exceed MRP.");
            return;
        }

        const result = onSave(data);

        if (result) {
            setError(result);
        }
    };

    // Form Fields
    const fields = [
        {
            name: "name",
            label: "Product Name",
            placeholder: "Enter product name",
            fullWidth: true,
            required: true,
        },
        {
            name: "sku",
            label: "SKU",
            placeholder: "Enter product SKU",
            required: true,
        },
        {
            name: "category",
            label: "Category",
            placeholder: "Enter category",
        },
        {
            name: "unit",
            label: "Unit",
            options: units,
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
            options: gstRates,
            required: true,
        },
        {
            name: "min_stock",
            label: "Minimum Stock",
            type: "number",
            step: "1",
            required: true,
        },
    ];

    // Product Details
    const details = product
        ? [
            ["Product ID", product.id],
            ["SKU", product.sku],
            ["Product Name", product.name],
            ["Category", product.category || "—"],
            ["Unit", product.unit],
            ["Selling Price", formatCurrency(product.selling_price)],
            ["MRP", formatCurrency(product.mrp)],
            ["GST Rate", `${product.gst_rate}%`],
            ["Minimum Stock", product.min_stock ?? "—"],
            ["Status", product.status],
            ["Description", product.description || "—"],
        ]
        : [];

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
            className={`
                fixed inset-0 m-auto
                max-h-[90vh] w-[calc(100%-2rem)]
                overflow-y-auto rounded-xl bg-white
                p-0 shadow-xl backdrop:bg-black/50
                ${isConfirmation ? "max-w-md" : "max-w-2xl"}
            `}
        >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="product-modal-title"
                    className="text-lg font-semibold text-gray-900"
                >
                    {titles[type]}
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

            {/* Add and Edit Product Form */}
            {isForm && (
                <form onSubmit={handleSubmit}>

                    <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">

                        {fields.map((field) => (
                            <label
                                key={field.name}
                                className={
                                    field.fullWidth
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

                                {field.options ? (
                                    <select
                                        name={field.name}
                                        value={formData[field.name]}
                                        onChange={handleChange}
                                        required={field.required}
                                        className={inputClass}
                                    >
                                        <option value="">
                                            Select {field.label}
                                        </option>

                                        {field.options.map((option) => (
                                            <option
                                                key={option}
                                                value={option}
                                            >
                                                {field.name === "gst_rate"
                                                    ? `${option}%`
                                                    : option}
                                            </option>
                                        ))}

                                    </select>
                                ) : (
                                    <input
                                        type={field.type || "text"}
                                        name={field.name}
                                        value={formData[field.name]}
                                        onChange={handleChange}
                                        placeholder={field.placeholder}
                                        required={field.required}
                                        min={
                                            field.type === "number"
                                                ? 0
                                                : undefined
                                        }
                                        step={field.step}
                                        className={inputClass}
                                    />
                                )}

                            </label>
                        ))}

                        {/* Description */}
                        <label className="sm:col-span-2">

                            <span className={labelClass}>
                                Description
                            </span>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={3}
                                placeholder="Enter product description"
                                className={`${inputClass} resize-none`}
                            />

                        </label>

                        {/* Validation Error */}
                        {error && (
                            <p
                                role="alert"
                                className="rounded-lg bg-red-50 p-3 text-sm text-red-600 sm:col-span-2"
                            >
                                {error}
                            </p>
                        )}

                    </div>

                    {/* Form Footer */}
                    <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">

                        <button
                            type="button"
                            onClick={onClose}
                            className={secondaryButton}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className={primaryButton}
                        >
                            {type === "add"
                                ? "Save Product"
                                : "Save Changes"}
                        </button>

                    </div>

                </form>
            )}

            {/* View Product */}
            {type === "view" && (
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

                    <div className="flex justify-end border-t border-gray-200 px-6 py-4">

                        <button
                            type="button"
                            onClick={onClose}
                            className={secondaryButton}
                        >
                            Close
                        </button>

                    </div>
                </>
            )}

            {/* Activate and Deactivate Confirmation */}
            {isConfirmation && (
                <>
                    <div className="p-6 text-sm text-gray-600">

                        Are you sure you want to {type}{" "}

                        <strong className="text-gray-900">
                            {product.name}
                        </strong>

                        {" "}({product.sku})?

                    </div>

                    <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">

                        <button
                            type="button"
                            onClick={onClose}
                            className={secondaryButton}
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            onClick={() => onToggleStatus(product.id)}
                            className={
                                type === "deactivate"
                                    ? "cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700"
                                    : primaryButton
                            }
                        >
                            {type === "activate"
                                ? "Activate"
                                : "Deactivate"}
                        </button>

                    </div>
                </>
            )}

        </dialog>
    );
}

// ========================================
// Main Products Page
// ========================================

export default function Products() {

    const [products, setProducts] = useState([]);

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);

    // ========================================
    // Search Products
    // ========================================

    const searchTerm = search.trim().toLowerCase();

    const filteredProducts = products.filter((product) =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.sku.toLowerCase().includes(searchTerm)
    );

    // ========================================
    // Pagination
    // ========================================

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const startIndex = (currentPage - 1) * PAGE_SIZE;

    const paginatedProducts = filteredProducts.slice(
        startIndex,
        startIndex + PAGE_SIZE
    );

    // ========================================
    // Modal Operations
    // ========================================

    const openModal = (type, product = null) => {
        setModal({ type, product });
    };

    const closeModal = () => {
        setModal(null);
    };

    // ========================================
    // Add and Edit Product
    // ========================================

    const handleSaveProduct = (data) => {

        const duplicateSKU = products.some(
            (product) =>
                product.sku.toUpperCase() === data.sku.toUpperCase() &&
                product.id !== modal.product?.id
        );

        if (duplicateSKU) {
            return "This SKU already exists.";
        }

        if (modal.type === "add") {

            const nextId =
                Math.max(
                    1000,
                    ...products.map(
                        (product) => Number(product.id.split("-")[1])
                    )
                ) + 1;

            const newProduct = {
                ...data,
                id: `PRD-${nextId}`,
                status: "Active",
            };

            setProducts((previous) => [
                newProduct,
                ...previous,
            ]);

            setSearch("");
            setPage(1);

        } else if (modal.type === "edit") {

            setProducts((previous) =>
                previous.map((product) =>
                    product.id === modal.product.id
                        ? {
                            ...product,
                            ...data,
                            id: product.id,
                        }
                        : product
                )
            );
        }

        closeModal();

        return null;
    };

    // ========================================
    // Activate and Deactivate Product
    // ========================================

    const handleToggleStatus = (id) => {

        setProducts((previous) =>
            previous.map((product) =>
                product.id === id
                    ? {
                        ...product,
                        status:
                            product.status === "Active"
                                ? "Inactive"
                                : "Active",
                    }
                    : product
            )
        );

        closeModal();
    };

    // ========================================
    // Products UI
    // ========================================

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">
                    Products
                </h1>

                <button
                    type="button"
                    onClick={() => openModal("add")}
                    className={`${primaryButton} flex items-center gap-2`}
                >
                    <Plus size={18} />
                    Add Product
                </button>

            </div>

            {/* Product Card */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Search Bar */}
                <div className="border-b border-gray-200 p-4">

                    <div className="relative w-full sm:max-w-sm">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            value={search}
                            aria-label="Search products"
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search by product name or SKU"
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />

                    </div>

                </div>

                {/* Product Table */}
                <div className="overflow-x-auto">

                    <table className="w-full">

                        <thead className="border-b border-gray-200 bg-gray-50">

                            <tr>
                                {[
                                    "Product ID",
                                    "SKU",
                                    "Product Name",
                                    "Category",
                                    "Unit",
                                    "Selling Price",
                                    "MRP",
                                    "GST Rate",
                                    "Status",
                                    "Actions",
                                ].map((heading) => (
                                    <th
                                        key={heading}
                                        className={thClass}
                                    >
                                        {heading}
                                    </th>
                                ))}
                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {paginatedProducts.map((product) => (
                                <tr
                                    key={product.id}
                                    className="transition-colors hover:bg-gray-50"
                                >

                                    <td className={`${tdClass} font-mono`}>
                                        {product.id}
                                    </td>

                                    <td className={`${tdClass} font-mono`}>
                                        {product.sku}
                                    </td>

                                    <td className={`${tdClass} font-medium text-gray-900`}>
                                        {product.name}
                                    </td>

                                    <td className={tdClass}>
                                        {product.category || "—"}
                                    </td>

                                    <td className={tdClass}>
                                        {product.unit}
                                    </td>

                                    <td className={tdClass}>
                                        {formatCurrency(product.selling_price)}
                                    </td>

                                    <td className={tdClass}>
                                        {formatCurrency(product.mrp)}
                                    </td>

                                    <td className={tdClass}>
                                        {product.gst_rate}%
                                    </td>

                                    {/* Product Status */}
                                    <td className={tdClass}>

                                        <span
                                            className={`
                                                inline-flex rounded-full
                                                px-2.5 py-1
                                                text-xs font-medium
                                                ${product.status === "Active"
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-gray-100 text-gray-600"}
                                            `}
                                        >
                                            {product.status}
                                        </span>

                                    </td>

                                    {/* Product Actions */}
                                    <td className={tdClass}>

                                        <div className="flex items-center gap-3">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openModal("view", product)
                                                }
                                                className={actionClass}
                                            >
                                                View
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openModal("edit", product)
                                                }
                                                className={actionClass}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openModal(
                                                        product.status === "Active"
                                                            ? "deactivate"
                                                            : "activate",
                                                        product
                                                    )
                                                }
                                                className={
                                                    product.status === "Active"
                                                        ? "cursor-pointer text-sm font-medium text-red-600 hover:underline"
                                                        : "cursor-pointer text-sm font-medium text-green-600 hover:underline"
                                                }
                                            >
                                                {product.status === "Active"
                                                    ? "Deactivate"
                                                    : "Activate"}
                                            </button>

                                        </div>

                                    </td>

                                </tr>
                            ))}

                            {/* Empty State */}
                            {paginatedProducts.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={10}
                                        className="px-6 py-16 text-center"
                                    >
                                        <p className="font-medium text-gray-700">
                                            No products found
                                        </p>

                                        <p className="mt-1 text-sm text-gray-500">
                                            {searchTerm
                                                ? "Try searching with a different name or SKU."
                                                : "Add your first product to get started."}
                                        </p>
                                    </td>
                                </tr>
                            )}

                        </tbody>

                    </table>

                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-5 py-4">

                    <p className="text-sm text-gray-500">

                        Showing{" "}

                        <strong className="text-gray-700">
                            {filteredProducts.length === 0
                                ? 0
                                : startIndex + 1}

                            {" – "}

                            {Math.min(
                                startIndex + PAGE_SIZE,
                                filteredProducts.length
                            )}
                        </strong>

                        {" "}of{" "}

                        <strong className="text-gray-700">
                            {filteredProducts.length}
                        </strong>

                        {" "}products

                    </p>

                    <nav
                        aria-label="Pagination"
                        className="flex items-center gap-1"
                    >

                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={currentPage === 1}
                            onClick={() => setPage(currentPage - 1)}
                            className="cursor-pointer rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft size={17} />
                        </button>

                        {Array.from(
                            { length: totalPages },
                            (_, index) => index + 1
                        ).map((pageNumber) => (
                            <button
                                type="button"
                                key={pageNumber}
                                onClick={() => setPage(pageNumber)}
                                aria-current={
                                    currentPage === pageNumber
                                        ? "page"
                                        : undefined
                                }
                                className={`
                                    h-9 min-w-9 cursor-pointer
                                    rounded-lg px-3
                                    text-sm font-medium
                                    ${currentPage === pageNumber
                                        ? "bg-blue-600 text-white"
                                        : "border border-gray-200 text-gray-600 hover:bg-gray-100"}
                                `}
                            >
                                {pageNumber}
                            </button>
                        ))}

                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={currentPage === totalPages}
                            onClick={() => setPage(currentPage + 1)}
                            className="cursor-pointer rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight size={17} />
                        </button>

                    </nav>

                </div>

            </section>

            {/* Product Modal */}
            {modal && (
                <ProductModal
                    key={`${modal.type}-${modal.product?.id || "new"}`}
                    type={modal.type}
                    product={modal.product}
                    onClose={closeModal}
                    onSave={handleSaveProduct}
                    onToggleStatus={handleToggleStatus}
                />
            )}

        </div>
    );
}