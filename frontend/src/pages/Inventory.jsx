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

import StockMovementTable from "../components/inventory/StockMovementTable";

import StockAdjustModal from "../components/inventory/StockAdjustModal";

import {
    getInventory,
    getInventorySummary,
    getStockMovements,
} from "../services/inventory.service";


const PAGE_SIZE = 15;

const MOVEMENT_PAGE_SIZE = 10;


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

    const [movements, setMovements] = useState([]);

    const [movementTotal, setMovementTotal] = useState(0);

    const [activeTab, setActiveTab] = useState("inventory");

    const [search, setSearch] = useState("");

    const [stockFilter, setStockFilter] = useState("all");

    const [page, setPage] = useState(1);

    const [movementPage, setMovementPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [movementLoading, setMovementLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [movementError, setMovementError] = useState("");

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
    // Fetch Stock Movement History
    // ========================================

    useEffect(() => {

        if (
            authLoading ||
            activeTab !== "movements"
        ) {
            return;
        }


        const controller = new AbortController();


        const fetchMovements = async () => {

            setMovementLoading(true);

            setMovementError("");


            try {

                const result = await getStockMovements(

                    movementPage,

                    MOVEMENT_PAGE_SIZE,

                    controller.signal

                );


                if (controller.signal.aborted) return;


                // Validate API Response

                const total = Number(
                    result?.pagination?.total ?? result?.total
                );


                if (
                    !Array.isArray(result?.movements) ||
                    !Number.isSafeInteger(total) ||
                    total < 0
                ) {

                    throw new Error(
                        "Invalid stock movement response"
                    );

                }


                const totalPages = Math.max(
                    1,
                    Math.ceil(total / MOVEMENT_PAGE_SIZE)
                );


                // Correct page if total records have changed

                if (movementPage > totalPages) {

                    setMovementPage(totalPages);

                    return;

                }


                setMovements(result.movements);

                setMovementTotal(total);


            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }


                setMovementError(
                    error.message ||
                    "Failed to fetch stock movements"
                );


            } finally {

                if (!controller.signal.aborted) {

                    setMovementLoading(false);

                }

            }

        };


        fetchMovements();


        return () => {

            controller.abort();

        };

    }, [
        activeTab,
        authLoading,
        movementPage,
        refreshKey,
    ]);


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
    // Handle Tab Change
    // ========================================

    const handleTabChange = (tab) => {

        if (tab === activeTab) return;

        if (tab === "movements") {

            setMovementLoading(true);

            setMovementError("");

        }

        setActiveTab(tab);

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

        loading ||

        (
            activeTab === "movements" &&
            movementLoading
        );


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
                        Manage stock and monitor inventory movements.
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


                {/* Tabs */}

                <div className="flex gap-6 border-b border-gray-200 px-5">

                    <button
                        type="button"
                        onClick={() =>
                            handleTabChange("inventory")
                        }
                        className={`cursor-pointer border-b-2 py-4 text-sm font-semibold ${
                            activeTab === "inventory"
                                ? "border-blue-600 text-blue-600"
                                : "border-transparent text-gray-500"
                        }`}
                    >

                        Current Inventory

                    </button>


                    <button
                        type="button"
                        onClick={() =>
                            handleTabChange("movements")
                        }
                        className={`cursor-pointer border-b-2 py-4 text-sm font-semibold ${
                            activeTab === "movements"
                                ? "border-blue-600 text-blue-600"
                                : "border-transparent text-gray-500"
                        }`}
                    >

                        Stock Movement History

                    </button>

                </div>


                {/* Current Inventory */}

                {activeTab === "inventory" && (

                    <>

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

                    </>

                )}


                {/* Stock Movement History */}

                {activeTab === "movements" && (

                    <>

                        {/* Movement Error */}

                        {movementError && (

                            <div
                                role="alert"
                                className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                            >

                                {movementError}

                            </div>

                        )}


                        {/* Movement Loading */}

                        {movementLoading || authLoading ? (

                            <div className="py-16 text-center text-sm text-gray-500">

                                Loading stock movements...

                            </div>

                        ) : !movementError ? (

                            <>

                                {/* Stock Movement Table */}

                                <StockMovementTable
                                    movements={movements}
                                />


                                {/* Movement Pagination */}

                                <InventoryPagination
                                    page={movementPage}
                                    total={movementTotal}
                                    pageSize={MOVEMENT_PAGE_SIZE}
                                    onChange={(nextPage) => {

                                        setMovementLoading(true);

                                        setMovementPage(nextPage);

                                    }}
                                />

                            </>

                        ) : null}

                    </>

                )}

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