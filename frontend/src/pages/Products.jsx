
import { useState } from "react";

import {
    Plus,
    Search,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import ProductModal from "../components/products/ProductModal";

const PAGE_SIZE = 15;

// ================================
// Currency Formatter
// ================================

const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
    }).format(Number(amount));
};

// ================================
// Common CSS Classes
// ================================

const thClass =
    "whitespace-nowrap px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";

const tdClass =
    "whitespace-nowrap px-4 py-3.5 text-sm text-gray-700";

const actionClass =
    "cursor-pointer text-sm font-medium text-blue-600 hover:underline";

export default function Products() {

    // ================================
    // State Management
    // ================================

    const [products, setProducts] = useState([]);

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);


    // ================================
    // Search Products
    // ================================

    const searchTerm = search.trim().toLowerCase();

    const filteredProducts = products.filter(
        (product) =>
            product.name.toLowerCase().includes(searchTerm) ||
            product.sku.toLowerCase().includes(searchTerm)
    );


    // ================================
    // Pagination
    // ================================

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


    // ================================
    // Open and Close Modal
    // ================================

    const openModal = (type, product = null) => {
        setModal({ type, product });
    };

    const closeModal = () => {
        setModal(null);
    };


    // ================================
    // Add and Edit Product
    // ================================

    const handleSaveProduct = (data) => {

        const duplicateSKU = products.some(
            (product) =>
                product.sku.trim().toUpperCase() ===
                    data.sku.trim().toUpperCase() &&
                product.id !== modal.product?.id
        );

        if (duplicateSKU) {
            return "This SKU already exists.";
        }

        // Add Product

        if (modal.type === "add") {

            const nextId =
                Math.max(
                    1000,
                    ...products.map(
                        (product) =>
                            Number(product.id.split("-")[1])
                    )
                ) + 1;

            const newProduct = {
                ...data,
                id: `PRD-${nextId}`,
                sku: data.sku.trim(),
                status: "Active",
            };

            setProducts((previous) => [
                newProduct,
                ...previous,
            ]);

            setSearch("");
            setPage(1);

        }

        // Edit Product

        else if (modal.type === "edit") {

            setProducts((previous) =>
                previous.map((product) =>
                    product.id === modal.product.id
                        ? {
                            ...product,
                            ...data,
                            sku: data.sku.trim(),
                            id: product.id,
                        }
                        : product
                )
            );

        }

        closeModal();

        return null;
    };


    // ================================
    // Activate and Deactivate Product
    // ================================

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


    // ================================
    // Product Page UI
    // ================================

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
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} />

                    Add Product
                </button>

            </div>


            {/* Product Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Search Toolbar */}

                <div className="border-b border-gray-200 p-4">

                    <div className="relative w-full sm:max-w-sm">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            value={search}
                            aria-label="Search by product name or SKU"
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

                        {/* Table Header */}

                        <thead className="border-b border-gray-200 bg-gray-50">

                            <tr>

                                <th className={thClass}>
                                    Product ID
                                </th>

                                <th className={thClass}>
                                    SKU
                                </th>

                                <th className={thClass}>
                                    Product Name
                                </th>

                                <th className={thClass}>
                                    Category
                                </th>

                                <th className={thClass}>
                                    Unit
                                </th>

                                <th className={`${thClass} text-right`}>
                                    Selling Price
                                </th>

                                <th className={`${thClass} text-right`}>
                                    MRP
                                </th>

                                <th className={`${thClass} text-right`}>
                                    GST Rate
                                </th>

                                <th className={thClass}>
                                    Status
                                </th>

                                <th className={thClass}>
                                    Actions
                                </th>

                            </tr>

                        </thead>


                        {/* Table Body */}

                        <tbody className="divide-y divide-gray-100">

                            {paginatedProducts.map((product) => (

                                <tr
                                    key={product.id}
                                    className="transition-colors hover:bg-gray-50"
                                >

                                    {/* Product ID */}

                                    <td className={`${tdClass} font-mono`}>
                                        {product.id}
                                    </td>


                                    {/* SKU */}

                                    <td className={`${tdClass} font-mono`}>
                                        {product.sku}
                                    </td>


                                    {/* Product Name */}

                                    <td className={`${tdClass} font-medium text-gray-900`}>
                                        {product.name}
                                    </td>


                                    {/* Category */}

                                    <td className={tdClass}>
                                        {product.category || "—"}
                                    </td>


                                    {/* Unit */}

                                    <td className={tdClass}>
                                        {product.unit}
                                    </td>


                                    {/* Selling Price */}

                                    <td className={`${tdClass} text-right`}>
                                        {formatCurrency(product.selling_price)}
                                    </td>


                                    {/* MRP */}

                                    <td className={`${tdClass} text-right`}>
                                        {formatCurrency(product.mrp)}
                                    </td>


                                    {/* GST Rate */}

                                    <td className={`${tdClass} text-right`}>
                                        {product.gst_rate}%
                                    </td>


                                    {/* Status */}

                                    <td className={tdClass}>

                                        <span
                                            className={`
                                                inline-flex rounded-full
                                                px-2.5 py-1
                                                text-xs font-medium
                                                ${
                                                    product.status === "Active"
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-gray-100 text-gray-600"
                                                }
                                            `}
                                        >
                                            {product.status}
                                        </span>

                                    </td>


                                    {/* Actions */}

                                    <td className={tdClass}>

                                        <div className="flex items-center gap-3">

                                            {/* View Product */}

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openModal("view", product)
                                                }
                                                className={actionClass}
                                            >
                                                View
                                            </button>


                                            {/* Edit Product */}

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openModal("edit", product)
                                                }
                                                className={actionClass}
                                            >
                                                Edit
                                            </button>


                                            {/* Activate / Deactivate */}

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
                                                        ? "text-sm font-medium text-red-600 hover:underline"
                                                        : "text-sm font-medium text-green-600 hover:underline"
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
                                        className="px-6 py-12 text-center text-sm text-gray-500"
                                    >

                                        {products.length === 0 ? (

                                            <div className="flex flex-col items-center gap-3">

                                                <p className="font-medium text-gray-700">
                                                    No products added yet.
                                                </p>

                                                <p className="text-sm text-gray-500">
                                                    Add your first product to get started.
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={() => openModal("add")}
                                                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                                >
                                                    <Plus size={16} />

                                                    Add Product
                                                </button>

                                            </div>

                                        ) : (

                                            <p>
                                                No products found.
                                            </p>

                                        )}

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

                        {/* Previous Page */}

                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={currentPage === 1}
                            onClick={() => setPage(currentPage - 1)}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft size={17} />
                        </button>


                        {/* Page Numbers */}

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
                                    h-9 min-w-9 rounded-lg
                                    px-3 text-sm font-medium
                                    ${
                                        currentPage === pageNumber
                                            ? "bg-blue-600 text-white"
                                            : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                                    }
                                `}
                            >
                                {pageNumber}
                            </button>

                        ))}


                        {/* Next Page */}

                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={currentPage === totalPages}
                            onClick={() => setPage(currentPage + 1)}
                            className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronRight size={17} />
                        </button>

                    </nav>

                </div>

            </section>


            {/* Reusable Product Modal */}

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
