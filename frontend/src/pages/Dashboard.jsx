import { useState } from "react";
import { Link } from "react-router-dom";

import {
    Menu,
    Package,
    Truck,
    Store,
    Layers,
    IndianRupee,
    ClipboardList,
    ShoppingCart,
    ChevronRight,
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

import Sidebar from "../components/Sidebar";


// ================================
// Dashboard Statistics
// ================================

const statistics = [
    {
        label: "Total Products",
        value: "48",
        icon: Package,
        color: "bg-blue-50 text-blue-600",
    },
    {
        label: "Total Vendors",
        value: "9",
        icon: Truck,
        color: "bg-teal-50 text-teal-600",
    },
    {
        label: "Total Stores",
        value: "24",
        icon: Store,
        color: "bg-purple-50 text-purple-600",
    },
    {
        label: "Total Inventory Value",
        value: "₹18,42,650.00",
        icon: Layers,
        color: "bg-slate-100 text-slate-600",
    },
    {
        label: "Total Sales",
        value: "₹8,04,913.22",
        icon: IndianRupee,
        color: "bg-green-50 text-green-600",
        wide: true,
    },
    {
        label: "Pending Purchase Orders",
        value: "4",
        icon: ClipboardList,
        color: "bg-amber-50 text-amber-600",
    },
    {
        label: "Pending Store Orders",
        value: "4",
        icon: ShoppingCart,
        color: "bg-amber-50 text-amber-600",
    },
];


// ================================
// Chart Data
// ================================

const monthlySales = [
    { month: "Jan", sales: 11.24 },
    { month: "Feb", sales: 10.38 },
    { month: "Mar", sales: 12.86 },
    { month: "Apr", sales: 11.92 },
    { month: "May", sales: 13.41 },
    { month: "Jun", sales: 12.08 },
    { month: "Jul", sales: 13.76 },
    { month: "Aug", sales: 14.62 },
    { month: "Sep", sales: 13.18 },
    { month: "Oct", sales: 16.94 },
    { month: "Nov", sales: 15.37 },
    { month: "Dec", sales: 8.05 },
];

const purchasesVsSales = [
    { month: "Jul", sales: 13.76, purchases: 11.58 },
    { month: "Aug", sales: 14.62, purchases: 12.94 },
    { month: "Sep", sales: 13.18, purchases: 10.82 },
    { month: "Oct", sales: 16.94, purchases: 15.26 },
    { month: "Nov", sales: 15.37, purchases: 12.41 },
    { month: "Dec", sales: 8.05, purchases: 9.23 },
];


// ================================
// Purchase Orders
// ================================

const purchaseOrders = [
    {
        id: "PO-2026-0091",
        vendor: "Brahmaputra Tea Estates",
        amount: "₹58,275.00",
        status: "Pending",
    },
    {
        id: "PO-2026-0090",
        vendor: "Shree Ganesh Agro Foods",
        amount: "₹2,82,198.00",
        status: "Pending",
    },
    {
        id: "PO-2026-0089",
        vendor: "Annapurna Grains & Flour Mills",
        amount: "₹1,18,965.00",
        status: "Pending",
    },
    {
        id: "PO-2026-0088",
        vendor: "Rasoi Spices & Masala Co.",
        amount: "₹75,967.50",
        status: "Received",
    },
    {
        id: "PO-2026-0087",
        vendor: "Kaveri Edible Oils Pvt. Ltd.",
        amount: "₹2,01,201.00",
        status: "Partially Received",
    },
];


// ================================
// Store Orders
// ================================

const storeOrders = [
    {
        id: "SO-2026-0151",
        store: "Daily Needs Mart",
        amount: "₹35,861.76",
        status: "Pending",
    },
    {
        id: "SO-2026-0150",
        store: "Patel Provision Mart",
        amount: "₹6,651.75",
        status: "Pending",
    },
    {
        id: "SO-2026-0149",
        store: "City Mart Grocers",
        amount: "₹32,844.00",
        status: "Pending",
    },
    {
        id: "SO-2026-0148",
        store: "Krishna General Stores",
        amount: "₹92,605.59",
        status: "Pending",
    },
    {
        id: "SO-2026-0147",
        store: "Om Sai Traders",
        amount: "₹27,878.30",
        status: "Delivered",
    },
];


// ================================
// Low Stock Products
// ================================

const lowStockProducts = [
    {
        sku: "OIL-MST-01",
        name: "Kachi Ghani Mustard Oil (1 L)",
        available: 0,
        minimum: 100,
        status: "Out of Stock",
    },
    {
        sku: "HMC-DET-01",
        name: "Detergent Powder (1 kg)",
        available: 0,
        minimum: 80,
        status: "Out of Stock",
    },
    {
        sku: "SPC-TRM-200",
        name: "Turmeric Powder (200 g)",
        available: 8,
        minimum: 50,
        status: "Low Stock",
    },
    {
        sku: "FLR-ATA-10",
        name: "Chakki Fresh Atta (10 kg)",
        available: 12,
        minimum: 40,
        status: "Low Stock",
    },
    {
        sku: "BEV-GRT-100",
        name: "Green Tea (100 g)",
        available: 14,
        minimum: 30,
        status: "Low Stock",
    },
];


// ================================
// Reusable Status Badge
// ================================

function StatusBadge({ status }) {

    const colors = {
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

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [selectedRange, setSelectedRange] =
        useState("This Month");

    const [fromDate, setFromDate] =
        useState("2026-12-01");

    const [toDate, setToDate] =
        useState("2026-12-13");

    const [activeTab, setActiveTab] =
        useState("purchase");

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
        <div className="min-h-screen bg-gray-50">

            {/* Sidebar */}
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            {/* Main Content */}
            <div className="min-w-0 lg:ml-64">

                {/* Topbar */}
                <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-gray-200 bg-white px-5 lg:px-7">

                    <button
                        type="button"
                        aria-label="Open sidebar"
                        onClick={() => setSidebarOpen(true)}
                        className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
                    >
                        <Menu size={22} />
                    </button>

                    <nav className="flex items-center gap-2 text-sm">

                        <Link
                            to="/dashboard"
                            className="text-gray-500 hover:text-blue-600"
                        >
                            Home
                        </Link>

                        <ChevronRight
                            size={15}
                            className="text-gray-400"
                        />

                        <span className="font-medium text-gray-900">
                            Dashboard
                        </span>

                    </nav>

                </header>

                <main className="space-y-6 p-4 sm:p-6">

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
                                            setSelectedRange(range)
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
                                            {stat.value}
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

                                <span className="text-xs text-gray-500">
                                    2026 · Dec to date
                                </span>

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
                                            domain={[0, 20]}
                                            ticks={[0, 5, 10, 15, 20]}
                                            tickFormatter={(value) =>
                                                value === 0
                                                    ? "₹0"
                                                    : `₹${value} L`
                                            }
                                            fontSize={11}
                                            axisLine={false}
                                            tickLine={false}
                                        />

                                        <Tooltip
                                            formatter={(value) => [
                                                `₹${Number(value).toFixed(2)} L`,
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
                                            domain={[0, 20]}
                                            ticks={[0, 5, 10, 15, 20]}
                                            tickFormatter={(value) =>
                                                value === 0
                                                    ? "₹0"
                                                    : `₹${value} L`
                                            }
                                            fontSize={11}
                                            axisLine={false}
                                            tickLine={false}
                                        />

                                        <Tooltip
                                            formatter={(value, name) => [
                                                `₹${Number(value).toFixed(2)} L`,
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
                                                        {order.id}
                                                    </Link>
                                                </td>

                                                <td className={tdClass}>
                                                    {order.vendor}
                                                </td>

                                                <td className={`${tdClass} text-right font-medium`}>
                                                    {order.amount}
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
                                                        {order.id}
                                                    </Link>
                                                </td>

                                                <td className={tdClass}>
                                                    {order.store}
                                                </td>

                                                <td className={`${tdClass} text-right font-medium`}>
                                                    {order.amount}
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

                                        {lowStockProducts.map((product) => (
                                            <tr
                                                key={product.sku}
                                                className="hover:bg-gray-50"
                                            >
                                                <td className={`${tdClass} font-mono`}>
                                                    {product.sku}
                                                </td>

                                                <td className={tdClass}>
                                                    {product.name}
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {product.available}
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {product.minimum}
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

                </main>

            </div>

        </div>
    );
}