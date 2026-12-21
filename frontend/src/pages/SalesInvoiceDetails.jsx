import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";

import { getSalesInvoiceById } from "../services/invoice.service";

import {
    InvoiceDocument,
    InvoiceHead,
    InvoiceParties,
    InvoiceParty,
    InvoiceSummary,
    InvoiceTable,
} from "../components/invoices/InvoiceDocument";

import {
    minusCurrency,
    taxRows,
} from "../components/invoices/invoice.helpers";

import { formatCurrency } from "../utils/format";

import { formatDate } from "../utils/storeOrder.utils";

import {
    amountInWords,
    formatNumber,
    gstStateName,
} from "../utils/report.utils";


// ========================================
// Constants
// ========================================

const COLUMNS = [
    { label: "S.No", align: "center" },
    { label: "Product Name" },
    { label: "SKU" },
    { label: "Quantity", align: "right" },
    { label: "Unit Price", align: "right" },
    { label: "Discount", align: "right" },
    { label: "Tax", align: "right" },
    { label: "Total Amount", align: "right" },
];


// ========================================
// Sales Invoice
// Made each time products of a store order are delivered.
// Download PDF opens the print window (choose "Save as PDF" there).
// ========================================

export default function SalesInvoiceDetails() {

    const { id } = useParams();

    const { loading: authLoading } = useAuth();

    const [invoice, setInvoice] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");


    // ========================================
    // Fetch Invoice
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchInvoice = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getSalesInvoiceById(id, controller.signal);

                if (!result.invoice) {
                    throw new Error("Invalid sales invoice response");
                }

                setInvoice(result.invoice);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") return;

                setServerError(error.message || "Failed to fetch sales invoice");

            } finally {

                if (!controller.signal.aborted) setLoading(false);

            }

        };

        fetchInvoice();

        return () => controller.abort();

    }, [authLoading, id]);


    if (loading || authLoading) {

        return (

            <div className="p-12 text-center text-sm text-gray-500">

                Loading sales invoice...

            </div>

        );

    }


    if (!invoice) {

        return (

            <div className="space-y-4 p-4 sm:p-6">

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError || "Sales invoice not found"}

                </div>

                <Link
                    to="/sales-reports"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >

                    Back to Sales &amp; Invoices

                </Link>

            </div>

        );

    }


    const { store, business, totals } = invoice;

    // IGST is charged when the store is in another state; otherwise the
    // supply is within our own state.
    const placeOfSupply = gstStateName(
        invoice.is_inter_state ? store?.gst_number : business?.gst_number
    ) || "—";


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6 print:space-y-0 print:p-0">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">

                <h1 className="text-2xl font-bold text-gray-900">

                    Sales Invoice {invoice.invoice_number}

                </h1>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >

                    Download PDF

                </button>

            </div>


            <InvoiceDocument label={`Sales invoice ${invoice.invoice_number}`}>

                <InvoiceHead
                    business={business}
                    title="SALES INVOICE"
                    meta={[
                        ["Sales Invoice No.", invoice.invoice_number],
                        ["Sales Invoice Date", formatDate(invoice.invoice_date)],
                        [
                            "Reference Order",
                            <Link
                                key="order"
                                to={`/store-orders/${invoice.store_order?.id}`}
                                className="text-blue-600 hover:underline print:text-gray-900 print:no-underline"
                            >
                                {invoice.store_order?.so_number}
                            </Link>,
                        ],
                        ["Place of Supply", placeOfSupply],
                    ]}
                />


                <InvoiceParties>

                    <InvoiceParty
                        title="Store / Buyer"
                        name={store?.store_name}
                    >

                        <span className="whitespace-pre-line">{store?.billing_address}</span>

                        <br />

                        Phone {store?.phone}

                        {store?.gst_number && (

                            <>

                                <br />

                                GSTIN: {store.gst_number}

                            </>

                        )}

                    </InvoiceParty>

                    <InvoiceParty
                        title="Delivery Address"
                        name={store?.store_name}
                    >

                        <span className="whitespace-pre-line">
                            {invoice.store_order?.delivery_address || store?.delivery_address}
                        </span>

                        <br />

                        Contact: {store?.owner_name} · {store?.phone}

                    </InvoiceParty>

                </InvoiceParties>


                <InvoiceTable
                    columns={COLUMNS}
                    rows={invoice.items.map((item, index) => [
                        index + 1,
                        item.product?.name,
                        <span key="sku" className="whitespace-nowrap">{item.product?.sku}</span>,
                        formatNumber(item.quantity),
                        formatCurrency(item.unit_price),
                        Number(item.discount_percent) > 0 ? `${Number(item.discount_percent)}%` : "—",
                        `${Number(item.gst_rate)}%`,
                        formatCurrency(item.line_total),
                    ])}
                />


                <InvoiceSummary
                    words={amountInWords(totals.grand_total)}
                    rows={[
                        { label: "Subtotal", value: formatCurrency(totals.subtotal) },
                        { label: "Order Discount", value: minusCurrency(totals.discount) },
                        { label: "Taxable Amount", value: formatCurrency(totals.taxable_amount) },
                        ...taxRows(totals, invoice.is_inter_state),
                        { label: "Grand Total", value: formatCurrency(totals.grand_total), grand: true },
                        { label: "Total Benefit over MRP", value: formatCurrency(totals.total_benefit) },
                    ]}
                />

            </InvoiceDocument>

        </div>

    );

}
