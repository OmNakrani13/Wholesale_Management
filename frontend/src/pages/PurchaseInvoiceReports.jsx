import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    FileText,
    IndianRupee,
    Receipt,
    Package,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { getPurchaseInvoices } from "../services/invoice.service";
import { getVendors } from "../services/vendor.service";
import { formatCurrency } from "../utils/format";
import { roundMoney } from "../utils/purchaseOrder.utils";
import { formatDate } from "../utils/storeOrder.utils";
import {
    downloadCsv,
    formatNumber,
    getDateRange,
    toIndiaDate,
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

const sumOf = (invoices, key) =>
    roundMoney(invoices.reduce((total, invoice) => total + invoice.totals[key], 0));


// ========================================
// Purchase Invoice Reports Page
// ========================================

export default function PurchaseInvoiceReports() {

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [invoices, setInvoices] = useState([]);

    const [vendors, setVendors] = useState([]);

    const [fromDate, setFromDate] = useState(
        () => getDateRange("This Month")[0]
    );

    const [toDate, setToDate] = useState(
        () => getDateRange("This Month")[1]
    );

    const [vendorFilter, setVendorFilter] = useState("All");

    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);


    // ========================================
    // Fetch Vendors
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchVendors = async () => {

            try {

                const result = await getVendors(controller.signal);

                if (controller.signal.aborted) return;

                setVendors(Array.isArray(result?.vendors) ? result.vendors : []);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch vendors"
                );

            }

        };

        fetchVendors();

        return () => controller.abort();

    }, [authLoading]);


    // ========================================
    // Fetch Purchase Invoices
    // ========================================

    useEffect(() => {

        if (authLoading || invalidRange) return;

        const controller = new AbortController();

        const fetchInvoices = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getPurchaseInvoices(
                    toRangeParams(fromDate, toDate),
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(result?.invoices)) {
                    throw new Error("Invalid purchase invoices response");
                }

                setInvoices(result.invoices);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch purchase invoices"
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


    // ========================================
    // Vendor and Number Filters
    // ========================================

    const query = search.trim().toLowerCase();

    const rows = invalidRange
        ? []
        : invoices.filter((invoice) =>
            (vendorFilter === "All" || String(invoice.vendor?.id) === vendorFilter) &&
            (
                String(invoice.invoice_number ?? "").toLowerCase().includes(query) ||
                String(invoice.purchase_order?.po_number ?? "").toLowerCase().includes(query)
            )
        );

    const statistics = [
        {
            label: "Total Purchase Invoices",
            value: formatNumber(rows.length),
            icon: FileText,
            color: "bg-blue-50 text-blue-600",
        },
        {
            label: "Total Purchase Amount",
            value: formatCurrency(sumOf(rows, "grand_total")),
            icon: IndianRupee,
            color: "bg-green-50 text-green-600",
        },
        {
            label: "Total Purchase Tax",
            value: formatCurrency(sumOf(rows, "total_gst")),
            icon: Receipt,
            color: "bg-purple-50 text-purple-600",
        },
        {
            label: "Total Quantity Purchased",
            value: formatNumber(sumOf(rows, "total_quantity")),
            icon: Package,
            color: "bg-teal-50 text-teal-600",
        },
    ];

    const exportCsv = () => {

        downloadCsv("purchase-invoices", [
            [
                "Purchase Invoice Number",
                "Date",
                "Vendor",
                "Purchase Order",
                "Received Quantity",
                "Subtotal",
                "Discount",
                "Taxable Amount",
                "CGST",
                "SGST",
                "IGST",
                "Tax",
                "Grand Total",
            ],
            ...rows.map((invoice) => [
                invoice.invoice_number,
                toIndiaDate(invoice.invoice_date),
                invoice.vendor?.vendor_name ?? "",
                invoice.purchase_order?.po_number ?? "",
                invoice.totals.total_quantity,
                invoice.totals.subtotal,
                invoice.totals.discount,
                invoice.totals.taxable_amount,
                invoice.totals.cgst,
                invoice.totals.sgst,
                invoice.totals.igst,
                invoice.totals.total_gst,
                invoice.totals.grand_total,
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
                Purchase Invoice Reports
            </h1>


            {/* Filters */}
            <section className="rounded-xl border border-gray-200 bg-white shadow-sm print:hidden">

                <div className="space-y-4 p-5">

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <label>

                            <span className={LABEL_CLASS}>From Date</span>

                            <input
                                type="date"
                                value={fromDate}
                                max={toDate || undefined}
                                onChange={(e) => setFromDate(e.target.value)}
                                className={INPUT_CLASS}
                            />

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>To Date</span>

                            <input
                                type="date"
                                value={toDate}
                                min={fromDate || undefined}
                                onChange={(e) => setToDate(e.target.value)}
                                className={INPUT_CLASS}
                            />

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>Vendor</span>

                            <select
                                value={vendorFilter}
                                onChange={(e) => setVendorFilter(e.target.value)}
                                className={`${INPUT_CLASS} cursor-pointer`}
                            >

                                <option value="All">All Vendors</option>

                                {vendors.map((vendor) => (
                                    <option key={vendor.id} value={String(vendor.id)}>
                                        {vendor.vendor_name}
                                    </option>
                                ))}

                            </select>

                        </label>

                        <label>

                            <span className={LABEL_CLASS}>Search</span>

                            <input
                                type="search"
                                value={search}
                                placeholder="Search by invoice or PO number"
                                onChange={(e) => setSearch(e.target.value)}
                                className={INPUT_CLASS}
                            />

                        </label>

                    </div>


                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">

                        <button
                            type="button"
                            onClick={() => setRefreshKey((previous) => previous + 1)}
                            className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                        >
                            Generate Report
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
                    Loading purchase invoices...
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


                    {/* Purchase Invoices Table */}
                    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                        <div className="border-b border-gray-100 px-5 py-4">
                            <h2 className="font-semibold text-gray-900">
                                Purchase Invoices
                            </h2>
                        </div>

                        <div className="overflow-x-auto">

                            <table className="w-full whitespace-nowrap">

                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className={thClass}>Purchase Invoice Number</th>
                                        <th className={thClass}>Purchase Invoice Date</th>
                                        <th className={thClass}>Vendor Name</th>
                                        <th className={thClass}>Purchase Order Number</th>
                                        <th className={`${thClass} text-right`}>Received Quantity</th>
                                        <th className={`${thClass} text-right`}>Subtotal</th>
                                        <th className={`${thClass} text-right`}>Discount</th>
                                        <th className={`${thClass} text-right`}>Tax Amount</th>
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
                                                No purchase invoices for these filters.
                                            </td>
                                        </tr>

                                    ) : (

                                        rows.map((invoice) => (

                                            <tr
                                                key={invoice.id}
                                                className="hover:bg-gray-50"
                                            >

                                                <td className={tdClass}>
                                                    <Link
                                                        to={`/purchase-invoices/${invoice.id}`}
                                                        className="font-medium text-blue-600 hover:underline"
                                                    >
                                                        {invoice.invoice_number}
                                                    </Link>
                                                </td>

                                                <td className={tdClass}>
                                                    {formatDate(invoice.invoice_date)}
                                                </td>

                                                <td className={tdClass}>
                                                    {invoice.vendor?.vendor_name}
                                                </td>

                                                <td className={tdClass}>
                                                    <Link
                                                        to={`/purchase-orders/${invoice.purchase_order?.id}`}
                                                        className="font-medium text-blue-600 hover:underline"
                                                    >
                                                        {invoice.purchase_order?.po_number}
                                                    </Link>
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {formatNumber(invoice.totals.total_quantity)}
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {formatCurrency(invoice.totals.subtotal)}
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {formatCurrency(invoice.totals.discount)}
                                                </td>

                                                <td className={`${tdClass} text-right`}>
                                                    {formatCurrency(invoice.totals.total_gst)}
                                                </td>

                                                <td className={`${tdClass} text-right font-semibold text-gray-900`}>
                                                    {formatCurrency(invoice.totals.grand_total)}
                                                </td>

                                                <td className={`${tdClass} print:hidden`}>
                                                    <Link
                                                        to={`/purchase-invoices/${invoice.id}`}
                                                        className="font-medium text-blue-600 hover:underline"
                                                    >
                                                        View Purchase Invoice
                                                    </Link>
                                                </td>

                                            </tr>

                                        ))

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
