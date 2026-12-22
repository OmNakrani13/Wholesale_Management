import { useEffect, useState } from "react";

import {
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import InventoryStats from "../components/inventory/InventoryStats";

import InventoryTable from "../components/inventory/InventoryTable";

import StockAdjustModal from "../components/inventory/StockAdjustModal";

import {
    getInventory,
    getInventorySummary,
} from "../services/inventory.service";


const PAGE_SIZE = 15;


const INITIAL_SUMMARY = {
    total_products: 0,
    total_stock_units: 0,
    low_stock_products: 0,
    out_of_stock_products: 0,
    total_inventory_value: 0,
};


// ========================================
// Pagination Component
// ========================================

function InventoryPagination({
    page,
    total,
    pageSize,
    onChange,
}) {

    const totalPages = Math.max(
        1,
        Math.ceil(total / pageSize)
    );

    return (

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4">

            <p className="text-sm text-gray-500">

                Showing{" "}

                <strong>
                    {total === 0 ? 0 : (page - 1) * pageSize + 1}
                    –
                    {Math.min(page * pageSize, total)}
                </strong>

                {" "}of <strong>{total}</strong> records

            </p>

            <div className="flex items-center gap-2">

                <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page === 1}
                    onClick={() => onChange(page - 1)}
                    className="cursor-pointer rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft size={16} />
                </button>

                <span className="px-2 text-sm">
                    {page} / {totalPages}
                </span>

                <button
                    type="button"
                    aria-label="Next page"
                    disabled={page >= totalPages}
                    onClick={() => onChange(page + 1)}
                    className="cursor-pointer rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronRight size={16} />
                </button>

            </div>

        </div>

    );

}


// ========================================
// Inventory Page
// ========================================

export default function Inventory() {

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [summary, setSummary] = useState(
        INITIAL_SUMMARY
    );

    const [inventory, setInventory] = useState([]);

    const [search, setSearch] = useState("");

    const [stockFilter, setStockFilter] = useState("all");

    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [selectedProduct, setSelectedProduct] = useState(null);

    const [refreshKey, setRefreshKey] = useState(0);


    // ========================================
    // Fetch Inventory and Summary
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();


        const fetchInventory = async () => {

            setLoading(true);

            setServerError("");

            try {

                const [
                    summaryResult,
                    inventoryResult,
                ] = await Promise.all([

                    getInventorySummary(controller.signal),

                    getInventory(controller.signal),

                ]);


                if (controller.signal.aborted) return;


                // Validate API Response

                if (
                    !summaryResult?.summary ||
                    !Array.isArray(inventoryResult?.inventory)
                ) {

                    throw new Error(
                        "Invalid inventory response"
                    );

                }


                setSummary(summaryResult.summary);

                setInventory(inventoryResult.inventory);


            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }


                setServerError(
                    error.message || "Failed to fetch inventory"
                );


            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        };


        fetchInventory();


        return () => {

            controller.abort();

        };

    }, [authLoading, refreshKey]);


    // ========================================
    // Search and Filter
    // ========================================

    const query = search.trim().toLowerCase();


    const filteredInventory = inventory.filter((item) => {

        const matchesSearch =

            String(item.name ?? "")
                .toLowerCase()
                .includes(query) ||

            String(item.sku ?? "")
                .toLowerCase()
                .includes(query);


        const stock = Number(item.available_stock);

        const minStock = Number(item.min_stock);


        let matchesStock = true;


        if (stockFilter === "in_stock") {

            matchesStock =
                stock >= minStock && stock > 0;

        } else if (stockFilter === "low_stock") {

            matchesStock =
                stock > 0 && stock < minStock;

        } else if (stockFilter === "out_of_stock") {

            matchesStock = stock === 0;

        }


        return matchesSearch && matchesStock;

    });


    // ========================================
    // Inventory Pagination
    // ========================================

    const currentPage = Math.min(

        page,

        Math.max(
            1,
            Math.ceil(filteredInventory.length / PAGE_SIZE)
        )

    );


    const paginatedInventory = filteredInventory.slice(

        (currentPage - 1) * PAGE_SIZE,

        currentPage * PAGE_SIZE

    );


    // ========================================
    // Refresh Inventory
    // ========================================

    const refreshInventory = () => {

        setRefreshKey((previous) => previous + 1);

    };


    // ========================================
    // Handle Stock Adjustment Success
    // ========================================

    const handleAdjustmentSuccess = () => {

        setSelectedProduct(null);

        refreshInventory();

    };


    // ========================================
    // Refresh Button Loading State
    // ========================================

    const isRefreshing =

        authLoading ||

        loading;


    // ========================================
    // Render
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">


            {/* Page Header */}

            <div className="flex items-center justify-between">

                <div>

                    <h1 className="text-2xl font-bold text-gray-900">
                        Inventory
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage stock levels.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={refreshInventory}
                    disabled={isRefreshing}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <RefreshCw
                        size={16}
                        className={
                            isRefreshing
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Refresh

                </button>

            </div>


            {/* Error Message */}

            {serverError && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError}

                </div>

            )}


            {/* Statistics */}

            <InventoryStats summary={summary} />


            {/* Inventory Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">


                {/* Search and Filters */}

                <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-5">

                    <div className="relative w-full sm:max-w-sm">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {

                                setSearch(e.target.value);

                                setPage(1);

                            }}
                            placeholder="Search product or SKU..."
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                        />

                    </div>


                    <select
                        value={stockFilter}
                        onChange={(e) => {

                            setStockFilter(e.target.value);

                            setPage(1);

                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none"
                    >

                        <option value="all">
                            All Stock Status
                        </option>

                        <option value="in_stock">
                            In Stock
                        </option>

                        <option value="low_stock">
                            Low Stock
                        </option>

                        <option value="out_of_stock">
                            Out of Stock
                        </option>

                    </select>

                </div>


                {/* Inventory Loading */}

                {loading || authLoading ? (

                    <div className="py-16 text-center text-sm text-gray-500">

                        Loading inventory...

                    </div>

                ) : !serverError ? (

                    <>

                        {/* Inventory Table */}

                        <InventoryTable
                            inventory={paginatedInventory}
                            onAdjust={setSelectedProduct}
                        />


                        {/* Inventory Pagination */}

                        <InventoryPagination
                            page={currentPage}
                            total={filteredInventory.length}
                            pageSize={PAGE_SIZE}
                            onChange={setPage}
                        />

                    </>

                ) : null}

            </section>


            {/* Stock Adjustment Modal */}

            {selectedProduct && (

                <StockAdjustModal
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                    onSuccess={handleAdjustmentSuccess}
                />

            )}

        </div>

    );

}