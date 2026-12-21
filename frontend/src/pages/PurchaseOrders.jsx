import { useEffect, useState } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import {
    Plus,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import PurchaseOrderTable from "../components/purchaseOrders/PurchaseOrderTable";

import CancelPurchaseOrderModal from "../components/purchaseOrders/CancelPurchaseOrderModal";

import {
    getPurchaseOrders,
} from "../services/purchaseOrder.service";

import {
    getVendors,
} from "../services/vendor.service";


// ========================================
// Constants
// ========================================

const PAGE_SIZE = 10;

const STATUSES = [
    "Pending",
    "Partially Received",
    "Received",
    "Partially Closed",
    "Cancelled",
];

const INPUT_CLASS =
    "rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600";


// ========================================
// Helper: Format Date
// ========================================

const getDateKey = (value) => {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",

        year: "numeric",

        month: "2-digit",

        day: "2-digit",

    }).formatToParts(date);

    const getPart = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

};


// ========================================
// Purchase Orders Page
// ========================================

export default function PurchaseOrders({

    title = "Purchase Orders",

}) {

    const navigate = useNavigate();

    const location = useLocation();

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [orders, setOrders] = useState([]);

    const [vendors, setVendors] = useState([]);

    const [search, setSearch] = useState("");

    const [vendorFilter, setVendorFilter] =
        useState("All");

    const [statusFilter, setStatusFilter] =
        useState("All");

    const [fromDate, setFromDate] =
        useState("");

    const [toDate, setToDate] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [loading, setLoading] =
        useState(true);

    const [serverError, setServerError] =
        useState("");

    // Shown after creating a purchase order.
    const [successMessage, setSuccessMessage] =
        useState(location.state?.successMessage || "");

    const [refreshKey, setRefreshKey] =
        useState(0);

    const [selectedOrder, setSelectedOrder] =
        useState(null);


    // ========================================
    // Fetch Purchase Orders and Vendors
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchData = async () => {

            try {

                setLoading(true);

                setServerError("");

                const [orderResult, vendorResult] =
                    await Promise.all([

                        getPurchaseOrders(
                            controller.signal
                        ),

                        getVendors(
                            controller.signal
                        ),

                    ]);

                if (controller.signal.aborted) return;


                // Validate API Responses

                if (!Array.isArray(orderResult?.orders)) {

                    throw new Error(
                        "Invalid purchase orders response"
                    );

                }

                if (!Array.isArray(vendorResult?.vendors)) {

                    throw new Error(
                        "Invalid vendors response"
                    );

                }


                setOrders(orderResult.orders);

                setVendors(vendorResult.vendors);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch purchase orders"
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

    const invalidDateRange =
        fromDate && toDate && fromDate > toDate;


    const filteredOrders = orders.filter((order) => {

        const query = search.trim().toLowerCase();


        // Search by Purchase Order Number

        const matchesSearch = String(
            order.po_number ?? ""
        ).toLowerCase().includes(query);


        // Vendor Filter

        const matchesVendor =

            vendorFilter === "All" ||

            String(
                order.vendor_id ?? order.vendor?.id
            ) === vendorFilter;


        // Status Filter

        const matchesStatus =

            statusFilter === "All" ||

            order.status === statusFilter;


        // Date Range Filter

        const orderDate = getDateKey(
            order.order_date
        );


        const matchesFromDate =

            !fromDate ||

            (orderDate && orderDate >= fromDate);


        const matchesToDate =

            !toDate ||

            (orderDate && orderDate <= toDate);


        return (

            !invalidDateRange &&

            matchesSearch &&

            matchesVendor &&

            matchesStatus &&

            matchesFromDate &&

            matchesToDate

        );

    });


    // ========================================
    // Pagination
    // ========================================

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredOrders.length / PAGE_SIZE
        )

    );


    const currentPage = Math.min(
        page,
        totalPages
    );


    const startIndex =
        (currentPage - 1) * PAGE_SIZE;


    const paginatedOrders = filteredOrders.slice(

        startIndex,

        startIndex + PAGE_SIZE

    );


    const showingFrom =

        filteredOrders.length === 0

            ? 0

            : startIndex + 1;


    const showingTo = Math.min(

        startIndex + PAGE_SIZE,

        filteredOrders.length

    );


    const visiblePages = Array.from(

        new Set([

            1,

            currentPage - 1,

            currentPage,

            currentPage + 1,

            totalPages,

        ])

    )
        .filter((number) =>
            number >= 1 && number <= totalPages
        )
        .sort((a, b) => a - b);


    // ========================================
    // Handle Table Actions
    // ========================================

    const handleAction = (type, order) => {

        if (type === "view") {

            navigate(
                `/purchase-orders/${order.id}`
            );

            return;

        }


        if (type === "receive") {

            navigate(
                `/purchase-orders/${order.id}?action=receive`
            );

            return;

        }


        if (type === "cancel") {

            setSuccessMessage("");

            setSelectedOrder(order);

        }

    };


    // ========================================
    // Handle Successful Cancellation
    // ========================================

    const handleCancelSuccess = (updatedOrder) => {

        setOrders((previous) =>

            previous.map((order) =>

                order.id === updatedOrder.id

                    ? {
                        ...order,
                        ...updatedOrder,
                    }

                    : order

            )

        );


        setSelectedOrder(null);


        setSuccessMessage(

            updatedOrder.status === "Partially Closed"

                ? "Purchase order partially closed successfully."

                : "Purchase order cancelled successfully."

        );

    };


    // ========================================
    // Refresh Data
    // ========================================

    const handleRefresh = () => {

        setSuccessMessage("");

        setRefreshKey((previous) => previous + 1);

    };


    // ========================================
    // Reset Filters
    // ========================================

    const resetFilters = () => {

        setSearch("");

        setVendorFilter("All");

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

                    {title}

                </h1>


                <div className="flex items-center gap-3">

                    {/* Refresh Button */}

                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={loading || authLoading}
                        title="Refresh Purchase Orders"
                        aria-label="Refresh purchase orders"
                        className="cursor-pointer rounded-lg border border-gray-300 bg-white p-2.5 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    >

                        <RefreshCw
                            size={17}
                            className={
                                loading ? "animate-spin" : ""
                            }
                        />

                    </button>


                    {/* Create Purchase Order */}

                    <button
                        type="button"
                        disabled={authLoading}
                        onClick={() =>
                            navigate("/purchase-orders/create")
                        }
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        <Plus size={17} />

                        Create Purchase Order

                    </button>

                </div>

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


            {/* Success Message */}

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

                    {/* Search */}

                    <div className="relative min-w-[230px] flex-1">

                        <Search
                            size={17}
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            aria-label="Search purchase order number"
                            placeholder="Search by purchase order number"
                            value={search}
                            onChange={(e) => {

                                setSearch(e.target.value);

                                setPage(1);

                            }}
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                        />

                    </div>


                    {/* Vendor Filter */}

                    <select
                        aria-label="Filter by vendor"
                        value={vendorFilter}
                        onChange={(e) => {

                            setVendorFilter(e.target.value);

                            setPage(1);

                        }}
                        className={`${INPUT_CLASS} max-w-[230px] cursor-pointer`}
                    >

                        <option value="All">

                            All Vendors

                        </option>


                        {vendors.map((vendor) => (

                            <option
                                key={vendor.id}
                                value={String(vendor.id)}
                            >

                                {vendor.vendor_name}

                            </option>

                        ))}

                    </select>


                    {/* Status Filter */}

                    <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => {

                            setStatusFilter(e.target.value);

                            setPage(1);

                        }}
                        className={`${INPUT_CLASS} cursor-pointer`}
                    >

                        <option value="All">

                            All Statuses

                        </option>


                        {STATUSES.map((status) => (

                            <option
                                key={status}
                                value={status}
                            >

                                {status}

                            </option>

                        ))}

                    </select>


                    {/* Date Range */}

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


                        <span className="text-sm text-gray-500">

                            to

                        </span>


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


                    {/* Clear Filters */}

                    <button
                        type="button"
                        onClick={resetFilters}
                        className="cursor-pointer text-sm font-medium text-blue-600 hover:underline"
                    >

                        Clear Filters

                    </button>

                </div>


                {/* Invalid Date Range */}

                {invalidDateRange && (

                    <p className="px-4 py-3 text-sm text-red-600">

                        From date cannot be after To date.

                    </p>

                )}


                {/* Loading / Table */}

                {loading || authLoading ? (

                    <div className="p-12 text-center text-sm text-gray-500">

                        Loading purchase orders...

                    </div>

                ) : (

                    <PurchaseOrderTable

                        orders={paginatedOrders}

                        onAction={handleAction}

                    />

                )}


                {/* Pagination */}

                {!loading && !authLoading && (

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-4">

                        <p className="text-sm text-gray-500">

                            Showing{" "}

                            <strong className="text-gray-700">

                                {showingFrom}–{showingTo}

                            </strong>

                            {" "}of{" "}

                            <strong className="text-gray-700">

                                {filteredOrders.length}

                            </strong>

                            {" "}purchase orders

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
                                onClick={() =>
                                    setPage(currentPage - 1)
                                }
                                className="cursor-pointer rounded-md border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >

                                <ChevronLeft size={16} />

                            </button>


                            {/* Page Numbers */}

                            {visiblePages.map((number, index) => (

                                <span
                                    key={number}
                                    className="flex items-center gap-1"
                                >

                                    {index > 0 &&
                                        number - visiblePages[index - 1] > 1 && (

                                            <span className="px-2 text-gray-400">

                                                ...

                                            </span>

                                        )}


                                    <button
                                        type="button"
                                        aria-current={
                                            currentPage === number
                                                ? "page"
                                                : undefined
                                        }
                                        onClick={() =>
                                            setPage(number)
                                        }
                                        className={`min-w-9 cursor-pointer rounded-md border px-3 py-2 text-sm font-medium ${
                                            currentPage === number

                                                ? "border-blue-600 bg-blue-600 text-white"

                                                : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                        }`}
                                    >

                                        {number}

                                    </button>

                                </span>

                            ))}


                            {/* Next Page */}

                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={
                                    currentPage === totalPages
                                }
                                onClick={() =>
                                    setPage(currentPage + 1)
                                }
                                className="cursor-pointer rounded-md border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >

                                <ChevronRight size={16} />

                            </button>

                        </nav>

                    </div>

                )}

            </section>


            {/* Cancel Purchase Order Modal */}

            {selectedOrder && (

                <CancelPurchaseOrderModal

                    key={selectedOrder.id}

                    order={selectedOrder}

                    onClose={() =>
                        setSelectedOrder(null)
                    }

                    onSuccess={handleCancelSuccess}

                />

            )}

        </div>

    );

}