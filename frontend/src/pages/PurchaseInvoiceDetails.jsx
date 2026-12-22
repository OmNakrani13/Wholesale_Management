import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";

import { getPurchaseInvoiceById } from "../services/invoice.service";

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

import { formatNumber } from "../utils/report.utils";


// ========================================
// Constants
// ========================================

const COLUMNS = [
    { label: "S.No", align: "center" },
    { label: "Received Product" },
    { label: "Received Quantity", align: "right" },
    { label: "Defective", align: "right" },
    { label: "Purchase Price", align: "right" },
    { label: "Discount", align: "right" },
    { label: "Tax", align: "right" },
    { label: "Amount", align: "right" },
];


// ========================================
// Purchase Invoice
// one per PO receipt, Download PDF uses the browser print window
// ========================================

export default function PurchaseInvoiceDetails() {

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

                const result = await getPurchaseInvoiceById(id, controller.signal);

                if (!result.invoice) {
                    throw new Error("Invalid purchase invoice response");
                }

                setInvoice(result.invoice);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") return;

                setServerError(error.message || "Failed to fetch purchase invoice");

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

                Loading purchase invoice...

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

                    {serverError || "Purchase invoice not found"}

                </div>

                <Link
                    to="/purchase-invoice-reports"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >

                    Back to Purchase Invoice Reports

                </Link>

            </div>

        );

    }


    const { vendor, business, totals } = invoice;


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6 print:space-y-0 print:p-0">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">

                <h1 className="text-2xl font-bold text-gray-900">

                    Purchase Invoice {invoice.invoice_number}

                </h1>

                <button
                    type="button"
                    onClick={() => window.print()}
                    className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >

                    Download PDF

                </button>

            </div>


            <InvoiceDocument label={`Purchase invoice ${invoice.invoice_number}`}>

                <InvoiceHead
                    business={business}
                    title="PURCHASE INVOICE"
                    meta={[
                        ["Purchase Invoice No.", invoice.invoice_number],
                        ["Purchase Invoice Date", formatDate(invoice.invoice_date)],
                        [
                            "Purchase Order",
                            <Link
                                key="order"
                                to={`/purchase-orders/${invoice.purchase_order?.id}`}
                                className="text-blue-600 hover:underline print:text-gray-900 print:no-underline"
                            >
                                {invoice.purchase_order?.po_number}
                            </Link>,
                        ],
                    ]}
                />


                <InvoiceParties>

                    <InvoiceParty
                        title="Vendor"
                        name={vendor?.vendor_name}
                    >

                        <span className="whitespace-pre-line">{vendor?.address}</span>

                        <br />

                        {[vendor?.phone && `Phone ${vendor.phone}`, vendor?.email]
                            .filter(Boolean)
                            .join(" · ")}

                        {vendor?.gst_number && (

                            <>

                                <br />

                                GSTIN: {vendor.gst_number}

                            </>

                        )}

                    </InvoiceParty>

                    <InvoiceParty
                        title="Wholesaler"
                        name={business?.business_name}
                    >

                        <span className="whitespace-pre-line">{business?.address}</span>

                        {business?.gst_number && (

                            <>

                                <br />

                                GSTIN: {business.gst_number}

                            </>

                        )}

                    </InvoiceParty>

                </InvoiceParties>


                <InvoiceTable
                    columns={COLUMNS}
                    rows={invoice.items.map((item, index) => [
                        index + 1,
                        item.product?.name,
                        formatNumber(item.quantity),
                        Number(item.damaged_qty) > 0 ? formatNumber(item.damaged_qty) : "—",
                        formatCurrency(item.unit_price),
                        Number(item.discount_percent) > 0 ? `${Number(item.discount_percent)}%` : "—",
                        `${Number(item.gst_rate)}%`,
                        formatCurrency(item.line_total),
                    ])}
                />


                <InvoiceSummary
                    rows={[
                        { label: "Subtotal", value: formatCurrency(totals.subtotal) },
                        ...(Number(totals.discount) > 0
                            ? [{ label: "Discount", value: minusCurrency(totals.discount) }]
                            : []),
                        { label: "Taxable Amount", value: formatCurrency(totals.taxable_amount) },
                        ...taxRows(totals, invoice.is_inter_state),
                        { label: "Grand Total", value: formatCurrency(totals.grand_total), grand: true },
                    ]}
                />

            </InvoiceDocument>

        </div>

    );

}
