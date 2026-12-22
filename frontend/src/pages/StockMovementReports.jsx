import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeftRight,
    PackagePlus,
    PackageMinus,
    Scale,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import {
    getInventory,
    getStockMovementReport,
} from "../services/inventory.service";
import { formatCurrency } from "../utils/format";
import {
    DATE_RANGES,
    downloadCsv,
    formatNumber,
    getDateRange,
    toRangeParams,
} from "../utils/report.utils";


// ========================================
// Constants
// ========================================

const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600";

const LABEL_CLASS =
    "mb-1.5 block text-sm font-medium text-gray-700";

const thClass =
    "px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 whitespace-normal";

const tdClass =
    "px-3 py-3.5 text-sm text-gray-700";

const SECONDARY_BUTTON =
    "cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";

const CUSTOM_RANGE = "Custom Date Range";

const TYPE_LABELS = {
    PURCHASE_RECEIPT: "Purchase Receipt",
    SALE: "Sale",
    ADJUSTMENT: "Adjustment",
    RETURN: "Return",
};

const TYPE_OPTIONS = ["PURCHASE_RECEIPT", "SALE", "ADJUSTMENT"];

const TYPE_CLASSES = {
    PURCHASE_RECEIPT: "bg-green-50 text-green-700",
    SALE: "bg-blue-50 text-blue-700",
    ADJUSTMENT: "bg-amber-50 text-amber-700",
    RETURN: "bg-purple-50 text-purple-700",
};

// made once, a new formatter per row is slow
const dateTime = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
});

const formatDateTime = (date) =>
    date ? dateTime.format(new Date(date)) : "—";

// PO / SO number, or "Manual"
const referenceText = (movement) => {

    if (movement.reference_type === "PURCHASE_ORDER" && movement.reference_id) {
        return movement.reference_number || `PO #${movement.reference_id}`;
    }

    if (movement.reference_type === "STORE_ORDER" && movement.reference_id) {
        return movement.reference_number || `SO #${movement.reference_id}`;
    }

    return "Manual";

};

const referenceLink = (movement) => {

    if (movement.reference_type === "PURCHASE_ORDER" && movement.reference_id) {
        return `/purchase-orders/${movement.reference_id}`;
    }

    if (movement.reference_type === "STORE_ORDER" && movement.reference_id) {
        return `/store-orders/${movement.reference_id}`;
    }

    return null;

};


// ========================================
// Stock Movement Reports Page
// ========================================

export default function StockMovementReports() {

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [movements, setMovements] = useState([]);

    const [products, setProducts] = useState([]);

    const [range, setRange] = useState("This Month");

    const [fromDate, setFromDate] = useState(
        () => getDateRange("This Month")[0]
    );

    const [toDate, setToDate] = useState(
        () => getDateRange("This Month")[1]
    );

    const [productId, setProductId] = useState("All");

    const [type, setType] = useState("All");

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);


    // ========================================
    // Date Range
    // ========================================

    const chooseRange = (name) => {

        setRange(name);

        if (name !== CUSTOM_RANGE) {

            const [from, to] = getDateRange(name);

            setFromDate(from);

            setToDate(to);

        }

    };

    const resetFilters = () => {

        chooseRange("This Month");

        setProductId("All");

        setType("All");

        setSearch("");

    };


    // ========================================
    // Fetch Products
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchProducts = async () => {

            try {

                const result = await getInventory(controller.signal);

                if (controller.signal.aborted) return;

                setProducts(Array.isArray(result?.inventory) ? result.inventory : []);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch products"
                );

            }

        };

        fetchProducts();

        return () => controller.abort();

    }, [authLoading]);


    // ========================================
    // Fetch Stock Movements
    // ========================================

    useEffect(() => {

        if (authLoading || invalidRange) return;

        const controller = new AbortController();

        const fetchMovements = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getStockMovementReport(
                    {
                        ...toRangeParams(fromDate, toDate),
                        product_id: productId === "All" ? "" : productId,
                        type: type === "All" ? "" : type,
                    },
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(result?.movements)) {
                    throw new Error("Invalid stock movements response");
                }

                setMovements(result.movements);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch stock movements"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchMovements();

        return () => controller.abort();

    }, [authLoading, fromDate, toDate, productId, type, invalidRange, refreshKey]);


    // ========================================
    // Search and Figures
    // ========================================

    const query = search.trim().toLowerCase();

    const rows = invalidRange
        ? []
        : movements.filter((movement) =>
            referenceText(movement).toLowerCase().includes(query) ||
            String(movement.reason ?? "").toLowerCase().includes(query)
        );

    const unitsIn = rows.reduce(
        (total, movement) => total + Math.max(movement.quantity_change, 0),
        0
    );

    const unitsOut = rows.reduce(
        (total, movement) => total + Math.max(-movement.quantity_change, 0),
        0
    );

    const netChange = unitsIn - unitsOut;

    const statistics = [
        {
            label: "Total Movements",
            value: formatNumber(rows.length),
            icon: ArrowLeftRight,
            color: "bg-blue-50 text-blue-600",
        },
        {
            label: "Units In",
            value: formatNumber(unitsIn),
            icon: PackagePlus,
            color: "bg-green-50 text-green-600",
        },
        {
            label: "Units Out",
            value: formatNumber(unitsOut),
            icon: PackageMinus,
            color: "bg-red-50 text-red-600",
        },
        {
            label: "Net Change",
            value: `${netChange > 0 ? "+" : ""}${formatNumber(netChange)}`,
            icon: Scale,
            color: "bg-purple-50 text-purple-600",
        },
    ];

    const exportCsv = () => {

        downloadCsv("stock-movements", [
            [
                "Date & Time",
                "Product",
                "SKU",
                "Type",
                "Reference",
                "Quantity",
                "Stock Before",
                "Stock After",
                "Unit Cost",
                "Value",
                "Reason",
            ],
            ...rows.map((movement) => [
                formatDateTime(movement.created_at),
                movement.product?.name ?? "",
                movement.product?.sku ?? "",
                TYPE_LABELS[movement.type] ?? movement.type,
                referenceText(movement),
                movement.quantity_change,
                movement.previous_stock,
                movement.new_stock,
                movement.unit_price ?? "",
                movement.value ?? "",
                movement.reason ?? "",
            ]),
        ]);

    };


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6">

            {/* Page Header */}
            <h1 className="text-2xl font-bold text-gray-900">
                Stock Movements
            </h1>


            {/* Filters */}
            <section className="rounded-xl border border-gray-200 bg-white shadow-sm print:hidden">

                <div className="space-y-4 p-5">

                    {/* Date Range Chips */}
                    <div
                        role="radiogroup"
                        aria-label="Date range"
                        className="flex flex-wrap gap-2"
                    >

                        {[...DATE_RANGES, CUSTOM_RANGE].map((name) => (

                            <button
                                type="button"
                                key={name}
                                role="radio"
                                aria-checked={range === name}
                                onClick={() => chooseRange(name)}
                                className={`
                                    cursor-pointer rounded-full border px-3 py-1.5
                                    text-xs font-medium transition-colors
                                    ${range === name
                                        ? "border-blue-600 bg-blue-600 text-white"
                                        : "border-gray-300 bg-white text-gray-600 hover:bg-gray-100"}
                                `}
                            >
                                {name}
                            </button>

                        ))}

                    </div>


                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <label>

                            <span className={LABEL_CLASS}>From Date</span>

                            <input
                                type="date"
                                value={fromDate}
                                max={toDate || undefined}
                                onChange={(e) => {
                                    setFromDate(e.target.value);
                                    setRange(CUSTOM_RANGE);
                                }}
                                className={INPUT_CLASS}
                            />

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>To Date</span>

                            <input
                                type="date"
                                value={toDate}
                                min={fromDate || undefined}
                                onChange={(e) => {
                                    setToDate(e.target.value);
                                    setRange(CUSTOM_RANGE);
                                }}
                                className={INPUT_CLASS}
                            />

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>Product</span>

                            <select
                                value={productId}
                                onChange={(e) => setProductId(e.target.value)}
                                className={`${INPUT_CLASS} cursor-pointer`}
                            >

                                <option value="All">All Products</option>

                                {products.map((product) => (
                                    <option key={product.id} value={String(product.id)}>
                                        {product.name} — {product.sku}
                                    </option>
                                ))}

                            </select>

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>Movement Type</span>

                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className={`${INPUT_CLASS} cursor-pointer`}
                            >

                                <option value="All">All Types</option>

                                {TYPE_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                        {TYPE_LABELS[option]}
                                    </option>
                                ))}

                            </select>

                        </label>

                    </div>


                    <label className="block md:max-w-md">

                        <span className={LABEL_CLASS}>Search</span>

                        <input
                            type="search"
                            value={search}
                            placeholder="Search by reference or reason"
                            onChange={(e) => setSearch(e.target.value)}
                            className={INPUT_CLASS}
                        />

                    </label>


                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">

                        <button
                            type="button"
                            onClick={() => setRefreshKey((previous) => previous + 1)}
                            className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                        >
                            Generate Report
                        </button>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                        >
                            Reset Filters
                        </button>

                        <span className="ml-auto" />

                        <button
                            type="button"
                            onClick={exportCsv}
                            disabled={loading}
                            className={SECONDARY_BUTTON}
                        >
                            Export CSV
                        </button>

                        <button
                            type="button"
                            onClick={() => window.print()}
                            className={SECONDARY_BUTTON}
                        >
                            Print
                        </button>

                    </div>

                </div>

            </section>


            {invalidRange && (
                <p className="text-sm text-red-600">
                    From date cannot be after To date.
                </p>
            )}

            {serverError && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                    {serverError}
                </div>
            )}


            {loading || authLoading ? (

                <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
                    Loading stock movements...
                </div>

            ) : (

                <>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        {statistics.map((stat) => {

                            const Icon = stat.icon;

                            return (

                                <div
                                    key={stat.label}
                                    className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                                >

                                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
                                        <Icon size={24} />
                                    </div>

                                    <div className="min-w-0">

                                        <p className="text-sm font-medium text-gray-500">
                                            {stat.label}
                                        </p>

                                        <p className="mt-1 wrap-break-word text-xl font-bold text-gray-900">
                                            {stat.value}
                                        </p>

                                    </div>

                                </div>

                            );

                        })}

                    </div>


                    {/* Stock Movements Table */}
                    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                        <div className="border-b border-gray-100 px-5 py-4">
                            <h2 className="font-semibold text-gray-900">
                                Stock Movements
                            </h2>
                        </div>

                        <div className="overflow-x-auto">

                            <table className="w-full whitespace-nowrap">

                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className={thClass}>Date & Time</th>
                                        <th className={thClass}>Product</th>
                                        <th className={thClass}>Type</th>
                                        <th className={thClass}>Reference</th>
                                        <th className={`${thClass} text-right`}>Quantity</th>
                                        <th className={`${thClass} text-right`}>Stock Before</th>
                                        <th className={`${thClass} text-right`}>Stock After</th>
                                        <th className={`${thClass} text-right`}>Unit Cost</th>
                                        <th className={`${thClass} text-right`}>Value</th>
                                        <th className={thClass}>Reason</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">

                                    {rows.length === 0 ? (

                                        <tr>
                                            <td
                                                colSpan={10}
                                                className="px-5 py-10 text-center text-sm text-gray-500"
                                            >
                                                No stock movements for these filters.
                                            </td>
                                        </tr>

                                    ) : (

                                        rows.map((movement) => {

                                            const isIn = movement.quantity_change >= 0;

                                            const link = referenceLink(movement);

                                            return (

                                                <tr
                                                    key={movement.id}
                                                    className="hover:bg-gray-50"
                                                >

                                                    <td className={tdClass}>
                                                        {formatDateTime(movement.created_at)}
                                                    </td>

                                                    <td className={tdClass}>

                                                        <p className="font-medium text-gray-900">
                                                            {movement.product?.name}
                                                        </p>

                                                        <p className="text-xs text-gray-500">
                                                            {movement.product?.sku}
                                                        </p>

                                                    </td>

                                                    <td className={tdClass}>
                                                        <span
                                                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${TYPE_CLASSES[movement.type] ?? "bg-gray-100 text-gray-700"}`}
                                                        >
                                                            {TYPE_LABELS[movement.type] ?? movement.type}
                                                        </span>
                                                    </td>

                                                    <td className={tdClass}>

                                                        {link ? (
                                                            <Link
                                                                to={link}
                                                                className="font-medium text-blue-600 hover:underline"
                                                            >
                                                                {referenceText(movement)}
                                                            </Link>
                                                        ) : (
                                                            referenceText(movement)
                                                        )}

                                                    </td>

                                                    <td
                                                        className={`${tdClass} text-right font-semibold ${isIn ? "text-green-600" : "text-red-600"}`}
                                                    >
                                                        {isIn ? "+" : "−"}
                                                        {formatNumber(Math.abs(movement.quantity_change))}
                                                    </td>

                                                    <td className={`${tdClass} text-right`}>
                                                        {formatNumber(movement.previous_stock)}
                                                    </td>

                                                    <td className={`${tdClass} text-right`}>
                                                        {formatNumber(movement.new_stock)}
                                                    </td>

                                                    <td className={`${tdClass} text-right`}>
                                                        {movement.unit_price === null
                                                            ? "—"
                                                            : formatCurrency(movement.unit_price)}
                                                    </td>

                                                    <td className={`${tdClass} text-right`}>
                                                        {movement.value === null
                                                            ? "—"
                                                            : formatCurrency(movement.value)}
                                                    </td>

                                                    <td className={`${tdClass} whitespace-normal`}>
                                                        {movement.reason || "—"}
                                                    </td>

                                                </tr>

                                            );

                                        })

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>

                </>

            )}

        </div>

    );

}
