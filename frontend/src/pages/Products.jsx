import { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";

import ProductTable from "../components/products/ProductTable";
import ProductModal from "../components/products/ProductModal";
import Pagination from "../components/Pagination";

import { useAuth } from "../contexts/AuthContext";
import { apiFetch } from "../services/api";
import { getAllProducts } from "../services/product.service";

const PAGE_SIZE = 15;


// ========================================
// Products Page
// ========================================

export default function Products() {

    const { loading: authLoading } = useAuth();

    const [products, setProducts] = useState([]);

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");


    // ========================================
    // Fetch Products
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchProducts = async () => {

            setLoading(true);
            setServerError("");

            try {

                // all products, not just the first 20
                const productList = await getAllProducts(
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setProducts(productList);
                }

            } catch (error) {

                if (
                    error.name !== "AbortError" &&
                    !controller.signal.aborted
                ) {
                    setServerError(error.message);
                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchProducts();

        return () => controller.abort();

    }, [authLoading]);


    // ========================================
    // Search and Pagination
    // ========================================

    const searchTerm = search.trim().toLowerCase();

    const filteredProducts = searchTerm
        ? products.filter(
            (product) =>
                product.name.toLowerCase().includes(searchTerm) ||
                product.sku.toLowerCase().includes(searchTerm)
        )
        : products;

    const totalPages = Math.max(
        1,
        Math.ceil(filteredProducts.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const visibleProducts = filteredProducts.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );


    // ========================================
    // Modal Actions
    // ========================================

    const openModal = (type, product = null) => {
        setModal({ type, product });
    };

    const closeModal = () => {
        setModal(null);
    };


    // ========================================
    // Handle Saved Product
    // ========================================

    const handleSave = (savedProduct) => {

        setProducts((previous) => {

            const exists = previous.some(
                (product) =>
                    product.id === savedProduct.id
            );

            if (exists) {

                return previous.map((product) =>
                    product.id === savedProduct.id
                        ? savedProduct
                        : product
                );

            }

            return [
                savedProduct,
                ...previous,
            ];

        });

        if (modal?.type === "add") {

            setSearch("");
            setPage(1);

        }

    };


    // ========================================
    // Activate / Deactivate Product
    // ========================================

    const handleToggleStatus = async (id, status) => {

        const response = await apiFetch(
            `/products/${id}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json",
                },

                body: JSON.stringify({
                    status,
                }),
            }
        );

        const result = await response.json();

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Failed to update product status."
            );

        }

        setProducts((previous) =>
            previous.map((product) =>
                product.id === id
                    ? result.product
                    : product
            )
        );

        return result.product;

    };


    // ========================================
    // Page UI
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
                    disabled={loading}
                    className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Plus size={18} />

                    Add Product

                </button>

            </div>


            {/* Server Error */}

            {serverError && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                    {serverError}
                </div>

            )}


            {/* Products Section */}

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
                            aria-label="Search by product name or SKU"
                            placeholder="Search by product name or SKU"
                            onChange={(e) => {

                                setSearch(e.target.value);
                                setPage(1);

                            }}
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />

                    </div>

                </div>


                {/* Loading State */}

                {loading ? (

                    <div className="p-12 text-center text-sm text-gray-500">

                        Loading products...

                    </div>

                ) : (

                    <>

                        {/* Product Table */}

                        <ProductTable
                            products={visibleProducts}
                            emptyMessage={
                                serverError && products.length === 0
                                    ? "Unable to load products."
                                    : products.length === 0
                                        ? "No products added yet. Use Add Product to create the first one."
                                        : "No products match your search."
                            }
                            onAction={openModal}
                        />


                        {/* Pagination */}

                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            pageSize={PAGE_SIZE}
                            total={filteredProducts.length}
                            label="products"
                            onChange={setPage}
                        />

                    </>

                )}

            </section>


            {/* Product Modal */}

            {modal && (

                <ProductModal
                    type={modal.type}
                    product={modal.product}
                    onClose={closeModal}
                    onSave={handleSave}
                    onToggleStatus={handleToggleStatus}
                />

            )}

        </div>
    );

}