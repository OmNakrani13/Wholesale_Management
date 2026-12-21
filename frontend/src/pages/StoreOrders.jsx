import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    Plus,
    Search,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import Pagination from "../components/Pagination";

import StoreOrderTable from "../components/storeOrders/StoreOrderTable";

import DeliverStoreOrderModal from "../components/storeOrders/DeliverStoreOrderModal";

import CancelStoreOrderModal from "../components/storeOrders/CancelStoreOrderModal";

import { getStoreOrders } from "../services/storeOrder.service";

import { getStores } from "../services/store.service";

import {
    STORE_ORDER_STATUSES,
    deliveryMessage,
    toDateInput,
} from "../utils/storeOrder.utils";


// ========================================
// Constants
// ========================================

const PAGE_SIZE = 10;

const INPUT_CLASS =
    "rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600";


// ========================================
// Store Orders Page
// ========================================

export default function StoreOrders() {

    const navigate = useNavigate();

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [orders, setOrders] = useState([]);

    const [stores, setStores] = useState([]);

    const [search, setSearch] = useState("");

    const [storeFilter, setStoreFilter] = useState("All");

    const [statusFilter, setStatusFilter] = useState("All");

    const [fromDate, setFromDate] = useState("");

    const [toDate, setToDate] = useState("");

    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [successMessage, setSuccessMessage] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    // { type: "deliver" | "cancel", order }
    const [action, setAction] = useState(null);


    // ========================================
    // Fetch Store Orders and Stores
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchData = async () => {

            try {

                setLoading(true);

                setServerError("");

                const [orderResult, storeResult] = await Promise.all([

                    getStoreOrders(controller.signal),

                    getStores(controller.signal),

                ]);

                if (controller.signal.aborted) return;

                if (!Array.isArray(orderResult?.orders)) {

                    throw new Error("Invalid store orders response");

                }

                if (!Array.isArray(storeResult?.stores)) {

                    throw new Error("Invalid stores response");

                }

                setOrders(orderResult.orders);

                setStores(storeResult.stores);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch store orders"
                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        };

        fetchData();

        return () => controller.abort();

    }, [authLoading, refreshKey]);


    // ========================================
    // Search and Filters
    // ========================================

    const invalidDateRange = fromDate && toDate && fromDate > toDate;

    const query = search.trim().toLowerCase();

    const filteredOrders = orders.filter((order) => {

        const orderDate = toDateInput(order.order_date);

        return (

            !invalidDateRange &&

            (
                String(order.so_number ?? "").toLowerCase().includes(query) ||
                String(order.store?.store_name ?? "").toLowerCase().includes(query)
            ) &&

            (storeFilter === "All" || String(order.store_id) === storeFilter) &&

            (statusFilter === "All" || order.status === statusFilter) &&

            (!fromDate || orderDate >= fromDate) &&

            (!toDate || orderDate <= toDate)

        );

    });


    // ========================================
    // Pagination
    // ========================================

    const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

    const currentPage = Math.min(page, totalPages);

    const paginatedOrders = filteredOrders.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );


    // ========================================
    // Table Actions
    // ========================================

    const handleAction = (type, order) => {

        if (type === "view") {

            navigate(`/store-orders/${order.id}`);

            return;

        }

        setSuccessMessage("");

        setAction({ type, order });

    };


    // Replace the changed order in the list.
    const updateOrder = (updated) => {

        setOrders((previous) =>
            previous.map((order) =>
                order.id === updated.id
                    ? { ...order, ...updated }
                    : order
            )
        );

    };


    const handleDelivered = (result) => {

        updateOrder(result.store_order);

        setAction(null);

        setSuccessMessage(deliveryMessage(result));

    };


    const handleCancelled = (updated) => {

        updateOrder(updated);

        setAction(null);

        setSuccessMessage(`${updated.so_number} is now ${updated.status}.`);

    };


    const resetFilters = () => {

        setSearch("");

        setStoreFilter("All");

        setStatusFilter("All");

        setFromDate("");

        setToDate("");

        setPage(1);

    };


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">

                    Store Orders

                </h1>

                <div className="flex items-center gap-3">

                    <button
                        type="button"
                        onClick={() => {

                            setSuccessMessage("");

                            setRefreshKey((previous) => previous + 1);

                        }}
                        disabled={loading || authLoading}
                        title="Refresh Store Orders"
                        aria-label="Refresh store orders"
                        className="cursor-pointer rounded-lg border border-gray-300 bg-white p-2.5 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    >

                        <RefreshCw
                            size={17}
                            className={loading ? "animate-spin" : ""}
                        />

                    </button>

                    <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => navigate("/store-orders/create")}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        <Plus size={17} />

                        Create Store Order

                    </button>

                </div>

            </div>


            {serverError && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError}

                </div>

            )}


            {successMessage && (

                <div
                    role="status"
                    className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >

                    {successMessage}

                </div>

            )}


            {/* Main Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Toolbar */}

                <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-4">

                    <div className="relative min-w-[230px] flex-1">

                        <Search
                            size={17}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            aria-label="Search store orders"
                            placeholder="Search by order number or store"
                            value={search}
                            onChange={(e) => {

                                setSearch(e.target.value);

                                setPage(1);

                            }}
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                        />

                    </div>


                    <select
                        aria-label="Filter by store"
                        value={storeFilter}
                        onChange={(e) => {

                            setStoreFilter(e.target.value);

                            setPage(1);

                        }}
                        className={`${INPUT_CLASS} max-w-[230px] cursor-pointer`}
                    >

                        <option value="All">All Stores</option>

                        {stores.map((store) => (

                            <option key={store.id} value={String(store.id)}>

                                {store.store_name}

                            </option>

                        ))}

                    </select>


                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => {

                            setStatusFilter(e.target.value);

                            setPage(1);

                        }}
                        className={`${INPUT_CLASS} cursor-pointer`}
                    >

                        <option value="All">All Statuses</option>

                        {STORE_ORDER_STATUSES.map((status) => (

                            <option key={status} value={status}>

                                {status}

                            </option>

                        ))}

                    </select>


                    <div className="flex flex-wrap items-center gap-2">

                        <input
                            type="date"
                            aria-label="From date"
                            value={fromDate}
                            max={toDate || undefined}
                            onChange={(e) => {

                                setFromDate(e.target.value);

                                setPage(1);

                            }}
                            className={INPUT_CLASS}
                        />

                        <span className="text-sm text-gray-500">to</span>

                        <input
                            type="date"
                            aria-label="To date"
                            value={toDate}
                            min={fromDate || undefined}
                            onChange={(e) => {

                                setToDate(e.target.value);

                                setPage(1);

                            }}
                            className={INPUT_CLASS}
                        />

                    </div>


                    <button
                        type="button"
                        onClick={resetFilters}
                        className="cursor-pointer text-sm font-medium text-blue-600 hover:underline"
                    >

                        Clear Filters

                    </button>

                </div>


                {invalidDateRange && (

                    <p className="px-4 py-3 text-sm text-red-600">

                        From date cannot be after To date.

                    </p>

                )}


                {loading || authLoading ? (

                    <div className="p-12 text-center text-sm text-gray-500">

                        Loading store orders...

                    </div>

                ) : (

                    <>

                        <StoreOrderTable
                            orders={paginatedOrders}
                            onAction={handleAction}
                        />

                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            pageSize={PAGE_SIZE}
                            total={filteredOrders.length}
                            label="store orders"
                            onChange={setPage}
                        />

                    </>

                )}

            </section>


            {action?.type === "deliver" && (

                <DeliverStoreOrderModal
                    key={action.order.id}
                    order={action.order}
                    onClose={() => setAction(null)}
                    onSuccess={handleDelivered}
                />

            )}


            {action?.type === "cancel" && (

                <CancelStoreOrderModal
                    key={action.order.id}
                    order={action.order}
                    onClose={() => setAction(null)}
                    onSuccess={handleCancelled}
                />

            )}

        </div>

    );

}
