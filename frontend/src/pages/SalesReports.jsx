import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    IndianRupee,
    FileText,
    Package,
    TrendingUp,
    Receipt,
    BadgePercent,
} from "lucide-react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import { useAuth } from "../contexts/AuthContext";
import { getSalesInvoices } from "../services/invoice.service";
import { getStores } from "../services/store.service";
import { getInventory } from "../services/inventory.service";
import { formatCurrency } from "../utils/format";
import { roundMoney } from "../utils/purchaseOrder.utils";
import {
    calculateStoreOrderSummary,
    formatDate,
    lineAmount,
} from "../utils/storeOrder.utils";
import {
    DATE_RANGES,
    addDays,
    downloadCsv,
    formatNumber,
    getDateRange,
    shortCurrency,
    toIndiaDate,
    toRangeParams,
} from "../utils/report.utils";


// ========================================
// Constants
// ========================================

const CUSTOM_RANGE = "Custom Date Range";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600";

const LABEL_CLASS =
    "mb-1.5 block text-sm font-medium text-gray-700";

const thClass =
    "px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 whitespace-normal";

const tdClass =
    "px-3 py-3.5 text-sm text-gray-700";

const PRIMARY_BUTTON =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700";

const SECONDARY_BUTTON =
    "cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50";

const GHOST_BUTTON =
    "cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50";

const TABS = [
    {
        id: "dashboard",
        label: "Sales Dashboard",
    },
    {
        id: "report",
        label: "Sales Report",
    },
];


// ========================================
// Figures of One Invoice
// ========================================

// With a product chosen, only that product's lines count, with its share
// of the invoice's order discount.
const figuresOf = (invoice, productId) => {

    if (!productId) {

        const t = invoice.totals;

        return {
            lines: invoice.items,
            quantity: t.total_quantity,
            subtotal: t.subtotal,
            discount: t.discount,
            taxable: t.taxable_amount,
            cgst: t.cgst,
            sgst: t.sgst,
            igst: t.igst,
            tax: t.total_gst,
            total: t.grand_total,
            discounts: roundMoney(t.product_discount + t.discount),
        };

    }

    const lines = invoice.items.filter(
        (item) => item.product_id === productId
    );

    const partSubtotal = lines.reduce(
        (total, line) => total + lineAmount(line),
        0
    );

    const share = invoice.totals.subtotal
        ? roundMoney(invoice.totals.discount * partSubtotal / invoice.totals.subtotal)
        : 0;

    const summary = calculateStoreOrderSummary(
        lines,
        share,
        invoice.is_inter_state
    );

    const gross = roundMoney(
        lines.reduce(
            (total, line) => total + Number(line.quantity) * Number(line.unit_price),
            0
        )
    );

    return {
        lines,
        quantity: summary.totalQuantity,
        subtotal: summary.subtotal,
        discount: summary.discount,
        taxable: summary.taxableAmount,
        cgst: summary.cgst,
        sgst: summary.sgst,
        igst: summary.igst,
        tax: roundMoney(summary.cgst + summary.sgst + summary.igst),
        total: summary.grandTotal,
        discounts: roundMoney(gross - summary.subtotal + summary.discount),
    };

};

const sumOf = (rows, key) =>
    roundMoney(rows.reduce((total, row) => total + row.figures[key], 0));


// ========================================
// Filters of One Tab
// ========================================

const useSalesFilters = () => {

    const [range, setRange] = useState("This Month");

    const [fromDate, setFromDate] = useState(
        () => getDateRange("This Month")[0]
    );

    const [toDate, setToDate] = useState(
        () => getDateRange("This Month")[1]
    );

    const [storeId, setStoreId] = useState("All");

    const [productId, setProductId] = useState("All");

    const [search, setSearch] = useState("");

    const chooseRange = (name) => {

        setRange(name);

        if (name !== CUSTOM_RANGE) {

            const [from, to] = getDateRange(name);

            setFromDate(from);

            setToDate(to);

        }

    };

    const reset = () => {

        chooseRange("This Month");

        setStoreId("All");

        setProductId("All");

        setSearch("");

    };

    return {
        range,
        fromDate,
        toDate,
        storeId,
        productId,
        search,
        chooseRange,
        setFromDate: (value) => {
            setFromDate(value);
            setRange(CUSTOM_RANGE);
        },
        setToDate: (value) => {
            setToDate(value);
            setRange(CUSTOM_RANGE);
        },
        setStoreId,
        setProductId,
        setSearch,
        reset,
    };

};


// ========================================
// Sales Invoices of a Tab's Date Range
// ========================================

const useSalesInvoices = (filters, refreshKey) => {

    const { loading: authLoading } = useAuth();

    const [invoices, setInvoices] = useState([]);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const { fromDate, toDate } = filters;

    const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

    useEffect(() => {

        if (authLoading || invalidRange) return;

        const controller = new AbortController();

        const fetchInvoices = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getSalesInvoices(
                    toRangeParams(fromDate, toDate),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(result?.invoices)) {
                    throw new Error("Invalid sales invoices response");
                }

                setInvoices(result.invoices);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch sales invoices"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchInvoices();

        return () => controller.abort();

    }, [authLoading, fromDate, toDate, invalidRange, refreshKey]);

    // Invoices matching the store, product and number filters.
    const productId = filters.productId === "All" ? null : Number(filters.productId);

    const query = filters.search.trim().toLowerCase();

    const rows = invalidRange
        ? []
        : invoices
            .filter((invoice) =>
                (filters.storeId === "All" || String(invoice.store?.id) === filters.storeId) &&
                (!productId || invoice.items.some((item) => item.product_id === productId)) &&
                (
                    !query ||
                    String(invoice.invoice_number ?? "").toLowerCase().includes(query) ||
                    String(invoice.store_order?.so_number ?? "").toLowerCase().includes(query)
                )
            )
            .map((invoice) => ({
                invoice,
                figures: figuresOf(invoice, productId),
            }));

    return {
        rows,
        loading: loading || authLoading,
        serverError,
        invalidRange,
    };

};


// ========================================
// Filter Card
// ========================================

function SalesFilterCard({
    filters,
    stores,
    products,
    title,
    subtitle,
    showSearch,
    children,
}) {

    return (

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm print:hidden">

            {title && (

                <div className="border-b border-gray-100 px-5 py-4">

                    <h2 className="font-semibold text-gray-900">
                        {title}
                    </h2>

                    <p className="mt-0.5 text-sm text-gray-500">
                        {subtitle}
                    </p>

                </div>

            )}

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
                            aria-checked={filters.range === name}
                            onClick={() => filters.chooseRange(name)}
                            className={`
                                cursor-pointer rounded-full border px-3 py-1.5
                                text-xs font-medium transition-colors
                                ${filters.range === name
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
                            value={filters.fromDate}
                            max={filters.toDate || undefined}
                            onChange={(e) => filters.setFromDate(e.target.value)}
                            className={INPUT_CLASS}
                        />

                    </label>

                    <label>

                        <span className={LABEL_CLASS}>To Date</span>

                        <input
                            type="date"
                            value={filters.toDate}
                            min={filters.fromDate || undefined}
                            onChange={(e) => filters.setToDate(e.target.value)}
                            className={INPUT_CLASS}
                        />

                    </label>

                    <label>

                        <span className={LABEL_CLASS}>Store</span>

                        <select
                            value={filters.storeId}
                            onChange={(e) => filters.setStoreId(e.target.value)}
                            className={`${INPUT_CLASS} cursor-pointer`}
                        >

                            <option value="All">All Stores</option>

                            {stores.map((store) => (
                                <option key={store.id} value={String(store.id)}>
                                    {store.store_name}
                                </option>
                            ))}

                        </select>

                    </label>

                    <label>

                        <span className={LABEL_CLASS}>Product</span>

                        <select
                            value={filters.productId}
                            onChange={(e) => filters.setProductId(e.target.value)}
                            className={`${INPUT_CLASS} cursor-pointer`}
                        >

                            <option value="All">All Products</option>

                            {products.map((product) => (
                                <option key={product.id} value={String(product.id)}>
                                    {product.name}
                                </option>
                            ))}

                        </select>

                    </label>

                    {showSearch && (

                        <label className="sm:col-span-2">

                            <span className={LABEL_CLASS}>Search</span>

                            <input
                                type="search"
                                value={filters.search}
                                placeholder="Search by invoice or order number"
                                onChange={(e) => filters.setSearch(e.target.value)}
                                className={INPUT_CLASS}
                            />

                        </label>

                    )}

                </div>


                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2">
                    {children}
                </div>

            </div>

        </section>

    );

}


// ========================================
// Stat Card
// ========================================

function StatCard({ label, value, icon: Icon, color }) {

    return (

        <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon size={24} />
            </div>

            <div className="min-w-0">

                <p className="text-sm font-medium text-gray-500">
                    {label}
                </p>

                <p className="mt-1 wrap-break-word text-xl font-bold text-gray-900">
                    {value}
                </p>

            </div>

        </div>

    );

}


// ========================================
// Horizontal Bar List
// ========================================

function BarList({ items }) {

    if (!items.length) {

        return (
            <p className="text-sm text-gray-500">
                No sales in this period.
            </p>
        );

    }

    const max = items[0].value || 1;

    return (

        <ul className="space-y-3">

            {items.map((item) => (

                <li
                    key={item.key}
                    className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm"
                >

                    <span className="truncate text-gray-700" title={item.label}>
                        {item.label}
                    </span>

                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                        <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${(item.value / max * 100).toFixed(1)}%` }}
                        />
                    </div>

                    <span className="whitespace-nowrap font-medium text-gray-900">
                        {item.display}
                    </span>

                </li>

            ))}

        </ul>

    );

}


// ========================================
// Sales Dashboard Tab
// ========================================

function SalesDashboard({ filters, stores, products }) {

    const [refreshKey, setRefreshKey] = useState(0);

    const { rows, loading, serverError, invalidRange } = useSalesInvoices(
        filters,
        refreshKey
    );

    const revenue = sumOf(rows, "total");

    const statistics = [
        {
            label: "Total Sales Revenue",
            value: formatCurrency(revenue),
            icon: IndianRupee,
            color: "bg-green-50 text-green-600",
        },
        {
            label: "Sales / Invoice Count",
            value: formatNumber(rows.length),
            icon: FileText,
            color: "bg-blue-50 text-blue-600",
        },
        {
            label: "Total Units Sold",
            value: formatNumber(sumOf(rows, "quantity")),
            icon: Package,
            color: "bg-teal-50 text-teal-600",
        },
        {
            label: "Average Sale Value",
            value: formatCurrency(rows.length ? revenue / rows.length : 0),
            icon: TrendingUp,
            color: "bg-purple-50 text-purple-600",
        },
        {
            label: "Total Tax",
            value: formatCurrency(sumOf(rows, "tax")),
            icon: Receipt,
            color: "bg-purple-50 text-purple-600",
        },
        {
            label: "Total Discounts",
            value: formatCurrency(sumOf(rows, "discounts")),
            icon: BadgePercent,
            color: "bg-amber-50 text-amber-600",
        },
    ];

    // ---------- Daily bars for up to 31 days, monthly bars for longer periods

    const { fromDate, toDate } = filters;

    const days = fromDate && toDate && !invalidRange
        ? Math.round((new Date(toDate) - new Date(fromDate)) / 86400000) + 1
        : 0;

    const daily = days > 0 && days <= 31;

    const salesOn = (match) => roundMoney(
        rows
            .filter((row) => match(toIndiaDate(row.invoice.invoice_date)))
            .reduce((total, row) => total + row.figures.total, 0)
    );

    const trend = [];

    if (daily) {

        for (let i = 0; i < days; i += 1) {

            const day = addDays(fromDate, i);

            trend.push({
                label: String(Number(day.slice(8))),
                tip: formatDate(`${day}T00:00:00+05:30`),
                sales: salesOn((date) => date === day),
            });

        }

    } else if (days > 0) {

        for (
            let month = fromDate.slice(0, 7);
            month <= toDate.slice(0, 7);
            month = addDays(`${month}-01`, 32).slice(0, 7)
        ) {

            const name = MONTHS[Number(month.slice(5)) - 1];

            trend.push({
                label: name,
                tip: `${name} ${month.slice(0, 4)}`,
                sales: salesOn((date) => date.slice(0, 7) === month),
            });

        }

    }

    // ---------- Top-selling products and sales by store

    const unitsByProduct = new Map();

    const salesByStore = new Map();

    rows.forEach((row) => {

        row.figures.lines.forEach((line) => {

            const entry = unitsByProduct.get(line.product_id) || {
                key: line.product_id,
                label: line.product?.name || "",
                value: 0,
            };

            entry.value += Number(line.quantity);

            unitsByProduct.set(line.product_id, entry);

        });

        const store = row.invoice.store;

        const entry = salesByStore.get(store?.id) || {
            key: store?.id,
            label: store?.store_name || "",
            value: 0,
        };

        entry.value = roundMoney(entry.value + row.figures.total);

        salesByStore.set(store?.id, entry);

    });

    const topProducts = [...unitsByProduct.values()]
        .sort((a, b) => b.value - a.value)
        .slice(0, 7)
        .map((item) => ({ ...item, display: `${formatNumber(item.value)} units` }));

    const topStores = [...salesByStore.values()]
        .sort((a, b) => b.value - a.value)
        .slice(0, 10)
        .map((item) => ({
            ...item,
            display: formatCurrency(item.value).replace(/\.\d\d$/, ""),
        }));

    return (

        <div className="space-y-6">

            <SalesFilterCard
                filters={filters}
                stores={stores}
                products={products}
                title="Dashboard Filters"
                subtitle="Choose what sales metrics and charts to review."
            >

                <button
                    type="button"
                    onClick={() => setRefreshKey((previous) => previous + 1)}
                    className={PRIMARY_BUTTON}
                >
                    Apply Dashboard Filters
                </button>

                <button
                    type="button"
                    onClick={filters.reset}
                    className={GHOST_BUTTON}
                >
                    Reset Filters
                </button>

            </SalesFilterCard>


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


            {loading ? (

                <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
                    Loading sales...
                </div>

            ) : (

                <>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

                        {statistics.map((stat) => (
                            <StatCard key={stat.label} {...stat} />
                        ))}

                    </div>


                    {/* Sales Trend */}
                    <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">

                        <div className="border-b border-gray-100 px-5 py-4">

                            <h2 className="font-semibold text-gray-900">
                                {daily ? "Daily Sales Trend" : "Monthly Sales Trend"}
                            </h2>

                        </div>

                        <div className="h-72 p-4">

                            <ResponsiveContainer
                                width="100%"
                                height="100%"
                            >

                                <BarChart data={trend}>

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="#e5e7eb"
                                    />

                                    <XAxis
                                        dataKey="label"
                                        fontSize={11}
                                        axisLine={false}
                                        tickLine={false}
                                    />

                                    <YAxis
                                        tickFormatter={shortCurrency}
                                        fontSize={11}
                                        axisLine={false}
                                        tickLine={false}
                                        width={64}
                                    />

                                    <Tooltip
                                        cursor={{ fill: "#f3f4f6" }}
                                        labelFormatter={(label, payload) =>
                                            payload?.[0]?.payload?.tip ?? label
                                        }
                                        formatter={(value) => [
                                            formatCurrency(value),
                                            "Sales",
                                        ]}
                                    />

                                    <Bar
                                        dataKey="sales"
                                        name="Sales"
                                        fill="#2563eb"
                                        radius={[4, 4, 0, 0]}
                                        maxBarSize={32}
                                    />

                                </BarChart>

                            </ResponsiveContainer>

                        </div>

                    </section>


                    {/* Top Products and Stores */}
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

                        <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">

                            <div className="border-b border-gray-100 px-5 py-4">
                                <h2 className="font-semibold text-gray-900">
                                    Top-Selling Products
                                </h2>
                            </div>

                            <div className="p-5">
                                <BarList items={topProducts} />
                            </div>

                        </section>

                        <section className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">

                            <div className="border-b border-gray-100 px-5 py-4">
                                <h2 className="font-semibold text-gray-900">
                                    Sales by Store
                                </h2>
                            </div>

                            <div className="p-5">
                                <BarList items={topStores} />
                            </div>

                        </section>

                    </div>

                </>

            )}

        </div>

    );

}


// ========================================
// Sales Report Tab
// ========================================

function SalesReport({ filters, stores, products }) {

    const [refreshKey, setRefreshKey] = useState(0);

    const { rows, loading, serverError, invalidRange } = useSalesInvoices(
        filters,
        refreshKey
    );

    const exportCsv = () => {

        downloadCsv("sales-report", [
            [
                "Date",
                "Sales Invoice Number",
                "Store",
                "Store Order",
                "Quantity",
                "Subtotal",
                "Discount",
                "Taxable Amount",
                "CGST",
                "SGST",
                "IGST",
                "Tax",
                "Grand Total",
            ],
            ...rows.map(({ invoice, figures }) => [
                toIndiaDate(invoice.invoice_date),
                invoice.invoice_number,
                invoice.store?.store_name ?? "",
                invoice.store_order?.so_number ?? "",
                figures.quantity,
                figures.subtotal,
                figures.discount,
                figures.taxable,
                figures.cgst,
                figures.sgst,
                figures.igst,
                figures.tax,
                figures.total,
            ]),
        ]);

    };

    return (

        <div className="space-y-6">

            <SalesFilterCard
                filters={filters}
                stores={stores}
                products={products}
                showSearch
            >

                <button
                    type="button"
                    onClick={() => setRefreshKey((previous) => previous + 1)}
                    className={PRIMARY_BUTTON}
                >
                    Generate Report
                </button>

                <button
                    type="button"
                    onClick={filters.reset}
                    className={GHOST_BUTTON}
                >
                    Reset Filters
                </button>

                <span className="ml-auto" />

                <button
                    type="button"
                    onClick={exportCsv}
                    disabled={loading}
                    className={`${SECONDARY_BUTTON} disabled:opacity-50`}
                >
                    Export CSV
                </button>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className={SECONDARY_BUTTON}
                >
                    Export PDF
                </button>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className={SECONDARY_BUTTON}
                >
                    Print
                </button>

            </SalesFilterCard>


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


            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-100 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Sales &amp; Invoice Transactions
                    </h2>
                </div>

                {loading ? (

                    <div className="p-12 text-center text-sm text-gray-500">
                        Loading sales...
                    </div>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full whitespace-nowrap">

                            <thead className="bg-gray-50">
                                <tr>
                                    <th className={thClass}>Sale / Invoice Date</th>
                                    <th className={thClass}>Sales Invoice Number</th>
                                    <th className={thClass}>Store Name</th>
                                    <th className={thClass}>Store Order</th>
                                    <th className={`${thClass} text-right`}>Quantity Sold</th>
                                    <th className={`${thClass} text-right`}>Subtotal</th>
                                    <th className={`${thClass} text-right`}>Discount</th>
                                    <th className={`${thClass} text-right`}>Tax</th>
                                    <th className={`${thClass} text-right`}>Grand Total</th>
                                    <th className={`${thClass} print:hidden`}>Actions</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">

                                {rows.length === 0 ? (

                                    <tr>
                                        <td
                                            colSpan={10}
                                            className="px-5 py-10 text-center text-sm text-gray-500"
                                        >
                                            No sales for these filters.
                                        </td>
                                    </tr>

                                ) : (

                                    rows.map(({ invoice, figures }) => (

                                        <tr
                                            key={invoice.id}
                                            className="hover:bg-gray-50"
                                        >

                                            <td className={tdClass}>
                                                {formatDate(invoice.invoice_date)}
                                            </td>

                                            <td className={tdClass}>
                                                <Link
                                                    to={`/sales-invoices/${invoice.id}`}
                                                    className="font-medium text-blue-600 hover:underline"
                                                >
                                                    {invoice.invoice_number}
                                                </Link>
                                            </td>

                                            <td className={tdClass}>
                                                {invoice.store?.store_name}
                                            </td>

                                            <td className={tdClass}>
                                                <Link
                                                    to={`/store-orders/${invoice.store_order?.id}`}
                                                    className="font-medium text-blue-600 hover:underline"
                                                >
                                                    {invoice.store_order?.so_number}
                                                </Link>
                                            </td>

                                            <td className={`${tdClass} text-right`}>
                                                {formatNumber(figures.quantity)}
                                            </td>

                                            <td className={`${tdClass} text-right`}>
                                                {formatCurrency(figures.subtotal)}
                                            </td>

                                            <td className={`${tdClass} text-right`}>
                                                {formatCurrency(figures.discount)}
                                            </td>

                                            <td className={`${tdClass} text-right`}>
                                                {formatCurrency(figures.tax)}
                                            </td>

                                            <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                                {formatCurrency(figures.total)}
                                            </td>

                                            <td className={`${tdClass} print:hidden`}>
                                                <Link
                                                    to={`/sales-invoices/${invoice.id}`}
                                                    className="font-medium text-blue-600 hover:underline"
                                                >
                                                    View Sales Invoice
                                                </Link>
                                            </td>

                                        </tr>

                                    ))

                                )}

                            </tbody>

                            <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold text-gray-900">
                                <tr>
                                    <td colSpan={4} className={`${tdClass} font-semibold text-gray-900`}>
                                        Total
                                    </td>
                                    <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                        {formatNumber(sumOf(rows, "quantity"))}
                                    </td>
                                    <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                        {formatCurrency(sumOf(rows, "subtotal"))}
                                    </td>
                                    <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                        {formatCurrency(sumOf(rows, "discount"))}
                                    </td>
                                    <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                        {formatCurrency(sumOf(rows, "tax"))}
                                    </td>
                                    <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                        {formatCurrency(sumOf(rows, "total"))}
                                    </td>
                                    <td className="print:hidden" />
                                </tr>
                            </tfoot>

                        </table>

                    </div>

                )}

            </section>

        </div>

    );

}


// ========================================
// Sales & Invoices Page
// ========================================

export default function SalesReports() {

    const { loading: authLoading } = useAuth();

    const [activeTab, setActiveTab] = useState("dashboard");

    const [stores, setStores] = useState([]);

    const [products, setProducts] = useState([]);

    const [listError, setListError] = useState("");

    // Each tab keeps its own filters, also while the other tab is open.
    const dashboardFilters = useSalesFilters();

    const reportFilters = useSalesFilters();


    // ========================================
    // Fetch Stores and Products for the Filters
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchLists = async () => {

            try {

                setListError("");

                const [storeResult, inventoryResult] = await Promise.all([
                    getStores(controller.signal),
                    getInventory(controller.signal),
                ]);

                if (controller.signal.aborted) return;

                setStores(Array.isArray(storeResult?.stores) ? storeResult.stores : []);

                setProducts(
                    Array.isArray(inventoryResult?.inventory)
                        ? inventoryResult.inventory
                        : []
                );

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setListError(
                    error.message ||
                    "Failed to fetch stores and products"
                );

            }

        };

        fetchLists();

        return () => controller.abort();

    }, [authLoading]);


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6">

            {/* Page Header */}
            <h1 className="text-2xl font-bold text-gray-900">
                Sales &amp; Invoices
            </h1>

            {listError && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                    {listError}
                </div>
            )}


            {/* Tabs */}
            <div
                role="tablist"
                className="flex overflow-x-auto border-b border-gray-200 print:hidden"
            >

                {TABS.map((tab) => (

                    <button
                        type="button"
                        key={tab.id}
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`
                            cursor-pointer whitespace-nowrap border-b-2
                            px-5 py-3 text-sm font-medium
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


            {activeTab === "dashboard" ? (

                <SalesDashboard
                    filters={dashboardFilters}
                    stores={stores}
                    products={products}
                />

            ) : (

                <SalesReport
                    filters={reportFilters}
                    stores={stores}
                    products={products}
                />

            )}

        </div>

    );

}
