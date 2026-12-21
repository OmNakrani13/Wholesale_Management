import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
    Package,
    Truck,
    Store,
    Layers,
    IndianRupee,
    ClipboardList,
    ShoppingCart,
} from "lucide-react";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";

import { useAuth } from "../contexts/AuthContext";

import {
    getDashboard,
    getDashboardSales,
} from "../services/dashboard.service";

import { formatCurrency } from "../utils/format";

import { ORDER_STATUS_CLASSES } from "../utils/storeOrder.utils";

import {
    formatNumber,
    getDateRange,
    shortCurrency,
    toRangeParams,
} from "../utils/report.utils";


// ================================
// Dashboard Statistics
// key: field of dashboard.stats ("total_sales" comes from the chosen period)
// ================================

const statistics = [
    {
        label: "Total Products",
        key: "total_products",
        icon: Package,
        color: "bg-blue-50 text-blue-600",
    },
    {
        label: "Total Vendors",
        key: "total_vendors",
        icon: Truck,
        color: "bg-teal-50 text-teal-600",
    },
    {
        label: "Total Stores",
        key: "total_stores",
        icon: Store,
        color: "bg-purple-50 text-purple-600",
    },
    {
        label: "Total Inventory Value",
        key: "inventory_value",
        money: true,
        icon: Layers,
        color: "bg-slate-100 text-slate-600",
    },
    {
        label: "Total Sales",
        key: "total_sales",
        money: true,
        icon: IndianRupee,
        color: "bg-green-50 text-green-600",
        wide: true,
    },
    {
        label: "Pending Purchase Orders",
        key: "pending_purchase_orders",
        icon: ClipboardList,
        color: "bg-amber-50 text-amber-600",
    },
    {
        label: "Pending Store Orders",
        key: "pending_store_orders",
        icon: ShoppingCart,
        color: "bg-amber-50 text-amber-600",
    },
];


// ================================
// Reusable Status Badge
// ================================

function StatusBadge({ status }) {

    const colors = {
        ...ORDER_STATUS_CLASSES,
        Pending: "bg-amber-100 text-amber-700",
        Received: "bg-green-100 text-green-700",
        Delivered: "bg-green-100 text-green-700",
        "Partially Received": "bg-orange-100 text-orange-700",
        "Out of Stock": "bg-red-100 text-red-700",
        "Low Stock": "bg-amber-100 text-amber-700",
    };

    return (
        <span
            className={`
                inline-flex whitespace-nowrap rounded-full
                px-2.5 py-1 text-xs font-medium
                ${colors[status] || "bg-gray-100 text-gray-600"}
            `}
        >
            {status}
        </span>
    );
}


// ================================
// Dashboard Component
// ================================

export default function Dashboard() {

    const { loading: authLoading } = useAuth();

    const [selectedRange, setSelectedRange] =
        useState("This Month");

    const [fromDate, setFromDate] =
        useState(() => getDateRange("This Month")[0]);

    const [toDate, setToDate] =
        useState(() => getDateRange("This Month")[1]);

    const [activeTab, setActiveTab] =
        useState("purchase");

    const [dashboard, setDashboard] =
        useState(null);

    // { range: "from|to", total } of the last period fetched
    const [sales, setSales] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [serverError, setServerError] =
        useState("");

    const invalidRange =
        !fromDate || !toDate || fromDate > toDate;


    // ================================
    // Fetch Dashboard
    // ================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchDashboard = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getDashboard(controller.signal);

                if (controller.signal.aborted) return;

                if (!result?.dashboard?.stats) {
                    throw new Error("Invalid dashboard response");
                }

                setDashboard(result.dashboard);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch dashboard"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchDashboard();

        return () => controller.abort();

    }, [authLoading]);


    // ================================
    // Fetch Total Sales of the Chosen Period
    // ================================

    useEffect(() => {

        if (authLoading || invalidRange) return;

        const controller = new AbortController();

        const fetchSales = async () => {

            try {

                const result = await getDashboardSales(
                    toRangeParams(fromDate, toDate),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setSales({
                    range: `${fromDate}|${toDate}`,
                    total: result.total_sales,
                });

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch total sales"
                );

            }

        };

        fetchSales();

        return () => controller.abort();

    }, [authLoading, fromDate, toDate, invalidRange]);


    // ================================
    // Date Range
    // ================================

    const chooseRange = (range) => {

        setSelectedRange(range);

        if (range === "Custom Range") return;

        const [from, to] = getDateRange(range);

        setFromDate(from);

        setToDate(to);

    };


    // ================================
    // Values
    // ================================

    const statValue = (stat) => {

        const value =
            stat.key === "total_sales"
                ? sales?.range === `${fromDate}|${toDate}`
                    ? sales.total
                    : null
                : dashboard?.stats?.[stat.key];

        if (value === null || value === undefined) return "—";

        return stat.money
            ? formatCurrency(value)
            : formatNumber(value);

    };

    const monthlySales = dashboard?.monthly_sales ?? [];

    const purchasesVsSales = dashboard?.purchases_vs_sales ?? [];

    const purchaseOrders = dashboard?.recent_purchase_orders ?? [];

    const storeOrders = dashboard?.recent_store_orders ?? [];

    const lowStockProducts = dashboard?.low_stock ?? [];

    const isLoading = loading || authLoading;

    const dateRanges = [
        "Today",
        "This Week",
        "This Month",
        "This Year",
        "Custom Range",
    ];

    const tabs = [
        {
            id: "purchase",
            label: "Recent Purchase Orders",
        },
        {
            id: "store",
            label: "Recent Store Orders",
        },
        {
            id: "stock",
            label: "Low-Stock Products",
        },
    ];

    const thClass =
        "px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";

    const tdClass =
        "px-5 py-3.5 text-sm text-gray-700";

    const dateClass =
        "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600";

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">
                    Dashboard
                </h1>

                <div className="flex flex-wrap items-center gap-3">

                    {/* Date Range Buttons */}
                    <div className="flex flex-wrap rounded-lg border border-gray-200 bg-white p-1">

                        {dateRanges.map((range) => (
                            <button
                                type="button"
                                key={range}
                                onClick={() =>
                                    chooseRange(range)
                                }
                                className={`
                                    rounded-md px-3 py-2
                                    text-xs font-medium
                                    transition-colors
                                    ${selectedRange === range
                                        ? "bg-blue-600 text-white"
                                        : "text-gray-600 hover:bg-gray-100"}
                                `}
                            >
                                {range}
                            </button>
                        ))}

                    </div>

                    {/* Date Inputs */}
                    <label className="flex items-center gap-2 text-sm text-gray-600">

                        From

                        <input
                            type="date"
                            value={fromDate}
                            max={toDate}
                            onChange={(e) => {
                                setFromDate(e.target.value);
                                setSelectedRange("Custom Range");
                            }}
                            className={dateClass}
                        />

                    </label>

                    <label className="flex items-center gap-2 text-sm text-gray-600">

                        To

                        <input
                            type="date"
                            value={toDate}
                            min={fromDate}
                            onChange={(e) => {
                                setToDate(e.target.value);
                                setSelectedRange("Custom Range");
                            }}
                            className={dateClass}
                        />

                    </label>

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

            {invalidRange && (
                <p className="text-sm text-red-600">
                    From date cannot be after To date.
                </p>
            )}


            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className={`
                                flex items-center gap-4
                                rounded-xl border border-gray-200
                                bg-white p-5 shadow-sm
                                ${stat.wide ? "xl:col-span-2" : ""}
                            `}
                        >
                            <div
                                className={`
                                    flex h-12 w-12 shrink-0
                                    items-center justify-center
                                    rounded-xl ${stat.color}
                                `}
                            >
                                <Icon size={24} />
                            </div>

                            <div className="min-w-0">

                                <p className="text-sm font-medium text-gray-500">
                                    {stat.label}
                                </p>

                                <p className="mt-1 break-words text-xl font-bold text-gray-900">
                                    {statValue(stat)}
                                </p>

                            </div>

                        </div>
                    );
                })}

            </div>


            {/* Charts */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                {/* Monthly Sales */}
                <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-4">

                        <h2 className="font-semibold text-gray-900">
                            Monthly Sales Overview
                        </h2>

                        {dashboard && (
                            <span className="text-xs text-gray-500">
                                {dashboard.year} · {dashboard.month} to date
                            </span>
                        )}

                    </div>

                    <div className="h-72 p-4">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <BarChart data={monthlySales}>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e5e7eb"
                                />

                                <XAxis
                                    dataKey="month"
                                    fontSize={11}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <YAxis
                                    tickFormatter={shortCurrency}
                                    width={64}
                                    fontSize={11}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <Tooltip
                                    formatter={(value) => [
                                        formatCurrency(value),
                                        "Sales",
                                    ]}
                                />

                                <Bar
                                    dataKey="sales"
                                    fill="#2563eb"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={32}
                                />

                            </BarChart>
                        </ResponsiveContainer>

                    </div>

                </section>


                {/* Purchases vs Sales */}
                <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="border-b border-gray-100 px-5 py-4">

                        <h2 className="font-semibold text-gray-900">
                            Purchases vs Sales
                        </h2>

                    </div>

                    <div className="h-72 p-4">

                        <ResponsiveContainer
                            width="100%"
                            height="100%"
                        >
                            <BarChart data={purchasesVsSales}>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="#e5e7eb"
                                />

                                <XAxis
                                    dataKey="month"
                                    fontSize={11}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <YAxis
                                    tickFormatter={shortCurrency}
                                    width={64}
                                    fontSize={11}
                                    axisLine={false}
                                    tickLine={false}
                                />

                                <Tooltip
                                    formatter={(value, name) => [
                                        formatCurrency(value),
                                        name,
                                    ]}
                                />

                                <Legend />

                                <Bar
                                    dataKey="sales"
                                    name="Sales"
                                    fill="#2563eb"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={25}
                                />

                                <Bar
                                    dataKey="purchases"
                                    name="Purchases"
                                    fill="#14b8a6"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={25}
                                />

                            </BarChart>
                        </ResponsiveContainer>

                    </div>

                </section>

            </div>


            {/* Orders and Stock Table */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Tabs */}
                <div className="flex overflow-x-auto border-b border-gray-200">

                    {tabs.map((tab) => (
                        <button
                            type="button"
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`
                                whitespace-nowrap border-b-2
                                px-5 py-4 text-sm font-medium
                                transition-colors
                                ${activeTab === tab.id
                                    ? "border-blue-600 text-blue-600"
                                    : "border-transparent text-gray-500 hover:text-gray-900"}
                            `}
                        >
                            {tab.label}
                        </button>
                    ))}

                </div>


                {/* Purchase Orders Table */}
                {activeTab === "purchase" && (

                    <div className="overflow-x-auto">

                        <table className="w-full whitespace-nowrap">

                            <thead className="bg-gray-50">
                                <tr>
                                    <th className={thClass}>
                                        PO Number
                                    </th>

                                    <th className={thClass}>
                                        Vendor
                                    </th>

                                    <th className={`${thClass} text-right`}>
                                        Amount
                                    </th>

                                    <th className={thClass}>
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">

                                {purchaseOrders.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className={`${tdClass} text-center text-gray-500`}
                                        >
                                            {isLoading
                                                ? "Loading purchase orders..."
                                                : "No purchase orders yet."}
                                        </td>
                                    </tr>
                                )}

                                {purchaseOrders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className={tdClass}>
                                            <Link
                                                to={`/purchase-orders/${order.id}`}
                                                className="font-medium text-blue-600 hover:underline"
                                            >
                                                {order.po_number}
                                            </Link>
                                        </td>

                                        <td className={tdClass}>
                                            {order.vendor_name}
                                        </td>

                                        <td className={`${tdClass} text-right font-medium`}>
                                            {formatCurrency(order.total_amount)}
                                        </td>

                                        <td className={tdClass}>
                                            <StatusBadge
                                                status={order.status}
                                            />
                                        </td>
                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>
                )}


                {/* Store Orders Table */}
                {activeTab === "store" && (

                    <div className="overflow-x-auto">

                        <table className="w-full whitespace-nowrap">

                            <thead className="bg-gray-50">
                                <tr>
                                    <th className={thClass}>
                                        Order Number
                                    </th>

                                    <th className={thClass}>
                                        Store
                                    </th>

                                    <th className={`${thClass} text-right`}>
                                        Amount
                                    </th>

                                    <th className={thClass}>
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">

                                {storeOrders.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className={`${tdClass} text-center text-gray-500`}
                                        >
                                            {isLoading
                                                ? "Loading store orders..."
                                                : "No store orders yet."}
                                        </td>
                                    </tr>
                                )}

                                {storeOrders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className={tdClass}>
                                            <Link
                                                to={`/store-orders/${order.id}`}
                                                className="font-medium text-blue-600 hover:underline"
                                            >
                                                {order.so_number}
                                            </Link>
                                        </td>

                                        <td className={tdClass}>
                                            {order.store_name}
                                        </td>

                                        <td className={`${tdClass} text-right font-medium`}>
                                            {formatCurrency(order.total_amount)}
                                        </td>

                                        <td className={tdClass}>
                                            <StatusBadge
                                                status={order.status}
                                            />
                                        </td>
                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>
                )}


                {/* Low Stock Products Table */}
                {activeTab === "stock" && (

                    <div className="overflow-x-auto">

                        <table className="w-full whitespace-nowrap">

                            <thead className="bg-gray-50">
                                <tr>
                                    <th className={thClass}>
                                        SKU
                                    </th>

                                    <th className={thClass}>
                                        Product
                                    </th>

                                    <th className={`${thClass} text-right`}>
                                        Available Stock
                                    </th>

                                    <th className={`${thClass} text-right`}>
                                        Min Stock
                                    </th>

                                    <th className={thClass}>
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">

                                {lowStockProducts.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className={`${tdClass} text-center text-gray-500`}
                                        >
                                            {isLoading
                                                ? "Loading products..."
                                                : "No products are low on stock."}
                                        </td>
                                    </tr>
                                )}

                                {lowStockProducts.map((product) => (
                                    <tr
                                        key={product.id}
                                        className="hover:bg-gray-50"
                                    >
                                        <td className={`${tdClass} font-mono`}>
                                            {product.sku}
                                        </td>

                                        <td className={tdClass}>
                                            {product.name}
                                        </td>

                                        <td className={`${tdClass} text-right`}>
                                            {formatNumber(product.stock)}
                                        </td>

                                        <td className={`${tdClass} text-right`}>
                                            {formatNumber(product.min_stock)}
                                        </td>

                                        <td className={tdClass}>
                                            <StatusBadge
                                                status={product.status}
                                            />
                                        </td>
                                    </tr>
                                ))}

                            </tbody>

                        </table>

                    </div>
                )}

            </section>

        </div>
    );
}