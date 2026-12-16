import { useState } from "react";
import { Plus, Search } from "lucide-react";

import ProductTable from "../components/products/ProductTable";
import ProductModal from "../components/products/ProductModal";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 15;

// PRD-1001, PRD-1002, ... one more than the highest number used so far.
const nextProductId = (products) =>
    `PRD-${products.reduce(
        (highest, product) => Math.max(highest, Number(product.id.slice(4))),
        1000
    ) + 1}`;


// The Products page: owns the product list and decides what happens on
// add / edit / activate / deactivate. The table, pop-up and page buttons
// are separate components that only display what they are given.
export default function Products() {

    const [products, setProducts] = useState([]);

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    // Which pop-up is open: { type: "add" | "edit" | "view" | "activate" | "deactivate", product }
    const [modal, setModal] = useState(null);


    // ================================
    // Search and Pagination
    // ================================

    const searchTerm = search.trim().toLowerCase();

    const filteredProducts = searchTerm
        ? products.filter(
            (product) =>
                product.name.toLowerCase().includes(searchTerm) ||
                product.sku.toLowerCase().includes(searchTerm)
        )
        : products;

    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));

    // Stays valid when the list shrinks (e.g. after searching on page 3).
    const currentPage = Math.min(page, totalPages);

    const visibleProducts = filteredProducts.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );


    // ================================
    // Actions
    // ================================

    const openModal = (type, product = null) => setModal({ type, product });

    const closeModal = () => setModal(null);

    // Gets a product that already passed the form's checks. `editing` is the
    // product being edited, or null when adding a new one.
    // Returns an error message if the SKU is taken, otherwise saves it.
    const handleSave = (data, editing) => {

        if (products.some((product) => product.sku === data.sku && product.id !== editing?.id)) {
            return "This SKU already exists.";
        }

        if (editing) {
            setProducts((previous) =>
                previous.map((product) =>
                    product.id === editing.id ? { ...product, ...data } : product
                )
            );
        } else {
            setProducts((previous) => [
                { ...data, id: nextProductId(previous), status: "Active" },
                ...previous,
            ]);

            // Show the new product at the top of page 1.
            setSearch("");
            setPage(1);
        }

        closeModal();
    };

    const handleToggleStatus = (id) => {

        setProducts((previous) =>
            previous.map((product) =>
                product.id === id
                    ? { ...product, status: product.status === "Active" ? "Inactive" : "Active" }
                    : product
            )
        );

        closeModal();
    };


    // ================================
    // Page
    // ================================

    return (
        <div className="space-y-6">

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">
                    Products
                </h1>

                <button
                    type="button"
                    onClick={() => openModal("add")}
                    className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                    <Plus size={18} />
                    Add Product
                </button>

            </div>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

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

                <ProductTable
                    products={visibleProducts}
                    emptyMessage={
                        products.length === 0
                            ? "No products added yet. Use Add Product to create the first one."
                            : "No products match your search."
                    }
                    onAction={openModal}
                />

                <Pagination
                    page={currentPage}
                    totalPages={totalPages}
                    pageSize={PAGE_SIZE}
                    total={filteredProducts.length}
                    label="products"
                    onChange={setPage}
                />

            </section>

            {modal && (
                <ProductModal
                    type={modal.type}
                    product={modal.product}
                    onClose={closeModal}
                    onSave={(data) => handleSave(data, modal.product)}
                    onToggleStatus={handleToggleStatus}
                />
            )}

        </div>
    );
}
