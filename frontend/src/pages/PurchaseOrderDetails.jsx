import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Link,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import {
    getPurchaseOrderById,
    receivePurchaseOrder,
} from "../services/purchaseOrder.service";

import { formatCurrency } from "../utils/format";

import {
    ORDER_STATUS_CLASSES,
    calculateStoreOrderSummary,
    formatDate,
} from "../utils/storeOrder.utils";

import CancelPurchaseOrderModal from "../components/purchaseOrders/CancelPurchaseOrderModal";


const OPEN_STATUSES = ["Pending", "Partially Received"];

const COLUMNS = [

    "Product Name",
    "Ordered",
    "GST (%)",

];

// extra inputs while items can still be received
const RECEIVE_COLUMNS = [

    "Receiving Qty",
    "Defective Qty",
    "Purchase Price",
    "Discount (%)",
    "Line Total",

];

const INPUT_CLASS =
    "rounded-lg border bg-white px-2.5 py-2 text-right text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const WHOLE_NUMBER = /^\d{1,7}$/;

const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

const PERCENT = /^\d{1,3}(\.\d{1,2})?$/;

const units = (value) => value.toLocaleString("en-IN");


function StatusBadge({ status }) {

    return (

        <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                ORDER_STATUS_CLASSES[status] || "bg-gray-100 text-gray-600"
            }`}
        >

            {status}

        </span>

    );

}


function InfoColumn({ title, children }) {

    return (

        <div className="space-y-1 text-sm text-gray-700">

            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">

                {title}

            </h2>

            {children}

        </div>

    );

}


function SummaryRow({ label, value }) {

    return (

        <div className="flex items-center justify-between gap-4">

            <span className="text-sm text-gray-600">{label}</span>

            <span className="text-sm font-medium text-gray-900">{value}</span>

        </div>

    );

}


// ========================================
// Receive Form
// prefilled with remaining qty, 0 defective, purchase price, 0 discount
// ========================================

const initialInputs = (po) => Object.fromEntries(

    (OPEN_STATUSES.includes(po.status) ? po.items : [])
        .filter((item) => item.remaining_qty > 0)
        .map((item) => {

            const price = Number(item.product?.purchase_price) > 0
                ? Number(item.product.purchase_price)
                : item.unit_price;

            return [item.id, {
                quantity: String(item.remaining_qty),
                defective: "0",
                price: price > 0 ? price.toFixed(2) : "",
                discount: "0",
            }];

        })

);


// one form row, empty fields count as 0
const readLine = (item, value = {}) => {

    const text = (field) => String(value[field] ?? "").trim();

    const quantityText = text("quantity");
    const defectiveText = text("defective");
    const priceText = text("price");
    const discountText = text("discount");

    const errors = {};

    if (quantityText && !WHOLE_NUMBER.test(quantityText)) {
        errors.quantity = "Receiving quantity must be a whole number.";
    }

    if (defectiveText && !WHOLE_NUMBER.test(defectiveText)) {
        errors.defective = "Defective quantity must be a whole number.";
    }

    const quantity = errors.quantity ? 0 : Number(quantityText || 0);
    const defective = errors.defective ? 0 : Number(defectiveText || 0);

    if (quantity + defective > item.remaining_qty) {
        errors.total = `Received and defective together can be at most ${item.remaining_qty}.`;
    }

    const priceValid = MONEY.test(priceText) && Number(priceText) > 0;

    if (priceText && !priceValid) {
        errors.price = "Enter a valid purchase price.";
    } else if (quantity > 0 && !priceText) {
        errors.price = "Enter the purchase price.";
    }

    if (discountText && !(PERCENT.test(discountText) && Number(discountText) <= 100)) {
        errors.discount = "Discount must be from 0 to 100%.";
    }

    return {
        item,
        quantity,
        defective,
        price: priceValid ? Number(priceText) : null,
        discount: errors.discount ? 0 : Number(discountText || 0),
        errors,
    };

};


// whole receipt: lines, live totals and the request payload
const readReceipt = (po, inputs, discountInput) => {

    const lines = OPEN_STATUSES.includes(po.status)
        ? po.items
            .filter((item) => item.remaining_qty > 0)
            .map((item) => readLine(item, inputs[item.id]))
        : [];

    const entered = lines.filter((line) => line.quantity > 0 || line.defective > 0);

    // only good units are paid for
    const paid = lines.filter((line) => line.quantity > 0 && line.price !== null);

    const discountText = discountInput.trim();

    const discountValid = !discountText || MONEY.test(discountText);

    const summary = calculateStoreOrderSummary(

        paid.map((line) => ({
            quantity: line.quantity,
            unit_price: line.price,
            discount_percent: line.discount,
            gst_rate: line.item.gst_rate,
        })),

        discountValid ? Number(discountText || 0) : 0,

        po.is_inter_state

    );

    let discountError = "";

    if (!discountValid) {
        discountError = "Enter a valid discount.";
    } else if (Number(discountText || 0) > summary.subtotal) {
        discountError = "Discount cannot be more than the subtotal.";
    }

    const hasErrors =
        lines.some((line) => Object.keys(line.errors).length > 0) || Boolean(discountError);

    return {

        lines: new Map(lines.map((line) => [line.item.id, line])),

        summary,

        discountError,

        ready: entered.length > 0 && !hasErrors,

        receivedQty: entered.reduce((total, line) => total + line.quantity, 0),

        defectiveQty: entered.reduce((total, line) => total + line.defective, 0),

        payload: {

            items: entered.map((line) => ({
                item_id: line.item.id,
                received_qty: line.quantity,
                damaged_qty: line.defective,
                ...(line.price !== null ? { unit_price: line.price } : {}),
                discount_percent: line.discount,
            })),

            discount: discountValid ? Number(discountText || 0) : 0,

        },

    };

};


// ========================================
// Purchase Order Details
// good units become a stock batch + invoice at the discounted price
// defective units are not paid and stay pending
// ========================================

export default function PurchaseOrderDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const [searchParams] = useSearchParams();

    const { loading: authLoading } = useAuth();

    const firstInputRef = useRef(null);

    const [po, setPO] = useState(null);

    const [inputs, setInputs] = useState({});

    const [receiveDiscount, setReceiveDiscount] = useState("");

    const [loading, setLoading] = useState(true);

    const [refreshKey, setRefreshKey] = useState(0);

    const [serverError, setServerError] = useState("");

    const [receiveError, setReceiveError] = useState("");

    const [successMessage, setSuccessMessage] = useState("");

    const [isReceiving, setIsReceiving] = useState(false);

    const [showCancel, setShowCancel] = useState(false);


    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchOrder = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getPurchaseOrderById(id, controller.signal);

                if (!result.purchase_order) {
                    throw new Error("Invalid purchase order response");
                }

                setPO(result.purchase_order);

                setInputs(initialInputs(result.purchase_order));

                setReceiveDiscount("0");

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") return;

                setServerError(error.message || "Failed to fetch purchase order");

            } finally {

                if (!controller.signal.aborted) setLoading(false);

            }

        };

        fetchOrder();

        return () => controller.abort();

    }, [authLoading, id, refreshKey]);


    // came from the list's Receive button, focus the first input
    const wantsReceive = searchParams.get("action") === "receive";

    useEffect(() => {

        if (wantsReceive && !loading) firstInputRef.current?.focus();

    }, [wantsReceive, loading]);


    const setInput = (itemId, field, value) => {

        setInputs((previous) => ({

            ...previous,

            [itemId]: { ...previous[itemId], [field]: value },

        }));

    };


    // defective comes out of receiving qty, sum never exceeds remaining
    const setDefective = (item, value) => {

        setInputs((previous) => {

            const current = previous[item.id] || {};

            const defective = WHOLE_NUMBER.test(value.trim()) ? Number(value) : 0;

            const quantity = Number(current.quantity) || 0;

            const fits = defective <= item.remaining_qty;

            return {

                ...previous,

                [item.id]: {
                    ...current,
                    defective: value,
                    ...(fits && quantity + defective > item.remaining_qty
                        ? { quantity: String(item.remaining_qty - defective) }
                        : {}),
                },

            };

        });

    };


    const handleReceive = async () => {

        if (!po) return;

        const receipt = readReceipt(po, inputs, receiveDiscount);

        if (!receipt.ready) return;

        setReceiveError("");

        setSuccessMessage("");

        setIsReceiving(true);

        try {

            const result = await receivePurchaseOrder(id, receipt.payload);

            const invoice = result.purchase_invoice;

            const defectiveText = receipt.defectiveQty > 0
                ? ` (${units(receipt.defectiveQty)} defective)`
                : "";

            setSuccessMessage(

                receipt.receivedQty > 0 ? (

                    <>

                        Received {units(receipt.receivedQty)} units{defectiveText}. Stock updated

                        {invoice && (

                            <>

                                {" "}and purchase invoice{" "}

                                <Link
                                    to={`/purchase-invoices/${invoice.id}`}
                                    className="font-medium underline"
                                >

                                    {invoice.invoice_number}

                                </Link>

                                {" "}created

                            </>

                        )}

                        .

                    </>

                ) : (

                    `Recorded ${units(receipt.defectiveQty)} defective units. They stay pending on this order.`

                )

            );

            setRefreshKey((previous) => previous + 1);

        } catch (error) {

            setReceiveError(error.message || "Failed to receive products.");

        } finally {

            setIsReceiving(false);

        }

    };


    if ((loading && !po) || authLoading) {

        return (

            <div className="p-12 text-center text-sm text-gray-500">

                Loading purchase order...

            </div>

        );

    }


    if (!po) {

        return (

            <div className="space-y-4 p-4 sm:p-6">

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError || "Purchase order not found"}

                </div>

                <Link
                    to="/purchase-orders"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >

                    Back to Purchase Orders

                </Link>

            </div>

        );

    }


    const isOpen = OPEN_STATUSES.includes(po.status);

    const firstReceivableId = isOpen
        ? po.items.find((item) => item.remaining_qty > 0)?.id
        : null;

    const receipt = readReceipt(po, inputs, receiveDiscount);

    const receiptTotals = receipt.summary;


    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="flex items-center gap-3 text-2xl font-bold text-gray-900">

                    {po.po_number}

                    <StatusBadge status={po.status} />

                </h1>

                <div className="flex flex-wrap items-center gap-3">

                    <button
                        type="button"
                        onClick={() => navigate("/purchase-orders")}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >

                        <ArrowLeft size={16} />

                        Back to Purchase Orders

                    </button>

                    {isOpen && (

                        <>

                            <button
                                type="button"
                                disabled={isReceiving}
                                onClick={() => {

                                    setSuccessMessage("");

                                    setShowCancel(true);

                                }}
                                className="cursor-pointer rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >

                                Cancel Remaining Products

                            </button>

                            <button
                                type="button"
                                disabled={isReceiving || loading || !receipt.ready}
                                onClick={handleReceive}
                                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >

                                {isReceiving ? "Receiving..." : "Receive Products"}

                            </button>

                        </>

                    )}

                </div>

            </div>


            {(successMessage || serverError) && (

                <div
                    role={serverError ? "alert" : "status"}
                    className={`rounded-lg border p-4 text-sm ${
                        serverError
                            ? "border-red-200 bg-red-50 text-red-600"
                            : "border-green-200 bg-green-50 text-green-700"
                    }`}
                >

                    {serverError || successMessage}

                </div>

            )}


            {/* Information Columns */}

            <section className="grid grid-cols-1 gap-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-4">

                <InfoColumn title="Purchase Order">

                    <p>

                        PO Number: <span className="font-mono">{po.po_number}</span>

                    </p>

                    <p>Order Date: {formatDate(po.order_date)}</p>

                    {po.expected_date && (

                        <p>Expected Delivery: {formatDate(po.expected_date)}</p>

                    )}

                    <p className="flex items-center gap-2">

                        Status: <StatusBadge status={po.status} />

                    </p>

                    {po.invoices?.length > 0 && (

                        <p>

                            Purchase Invoices:{" "}

                            {po.invoices.map((invoice, index) => (

                                <span key={invoice.id}>

                                    {index > 0 && ", "}

                                    <Link
                                        to={`/purchase-invoices/${invoice.id}`}
                                        className="whitespace-nowrap font-medium text-blue-600 hover:underline"
                                    >

                                        {invoice.invoice_number}

                                    </Link>

                                </span>

                            ))}

                        </p>

                    )}

                </InfoColumn>


                <InfoColumn title="Vendor Details">

                    <p className="font-semibold text-gray-900">{po.vendor?.vendor_name || "—"}</p>

                    <p>{po.vendor?.contact_person}</p>

                    <p>{[po.vendor?.phone, po.vendor?.email].filter(Boolean).join(" · ")}</p>

                </InfoColumn>


                <InfoColumn title="Vendor Address">

                    <p className="whitespace-pre-line">{po.vendor?.address || "—"}</p>

                </InfoColumn>


                {po.store_order && (

                    <InfoColumn title="For Store Order">

                        <Link
                            to={`/store-orders/${po.store_order.id}`}
                            className="font-medium text-blue-600 hover:underline"
                        >

                            {po.store_order.so_number}

                        </Link>

                    </InfoColumn>

                )}

            </section>


            {/* Products */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-200 px-5 py-4">

                    <h2 className="font-semibold text-gray-900">

                        Products

                    </h2>

                </div>

                {receiveError && (

                    <div
                        role="alert"
                        className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >

                        {receiveError}

                    </div>

                )}

                <div className="overflow-x-auto">

                    <table className="w-full whitespace-nowrap text-left text-sm">

                        <thead className="border-b border-gray-200 bg-gray-50">

                            <tr>

                                {COLUMNS.map((column, index) => (

                                    <th
                                        key={column}
                                        className={`px-3 py-3 font-semibold text-gray-600 ${
                                            index > 0 ? "text-right" : ""
                                        }`}
                                    >

                                        {column}

                                    </th>

                                ))}

                                {isOpen ? RECEIVE_COLUMNS.map((column) => (

                                    <th
                                        key={column}
                                        className="bg-blue-50 px-3 py-3 text-right font-semibold text-blue-700"
                                    >

                                        {column}

                                    </th>

                                )) : (

                                    <th className="px-3 py-3 text-right font-semibold text-gray-600">
                                        Line Total
                                    </th>

                                )}

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {po.items.map((item) => {

                                const canReceive = isOpen && item.remaining_qty > 0;

                                const value = inputs[item.id] || {};

                                const line = receipt.lines.get(item.id);

                                const errors = line?.errors || {};

                                const lineError = Object.values(errors)[0];

                                const isFirst = item.id === firstReceivableId;

                                const border = (invalid) =>
                                    invalid ? "border-red-400" : "border-gray-300";

                                return (

                                    <tr key={item.id}>

                                        <td className="min-w-40 whitespace-normal px-3 py-4 font-medium text-gray-900">

                                            {item.product?.name}

                                            {lineError && (

                                                <p className="mt-1 text-xs font-normal text-red-600">

                                                    {lineError}

                                                </p>

                                            )}

                                        </td>

                                        <td className="px-3 py-4 text-right">{item.ordered_qty}</td>

                                        <td className="px-3 py-4 text-right text-gray-600">
                                            {Number(item.gst_rate ?? item.product?.gst_rate ?? 0)}%
                                        </td>

                                        {!isOpen && (
                                            <td className="px-3 py-4 text-right font-medium text-gray-900">
                                                {formatCurrency(
                                                    Number(item.received_qty ?? item.ordered_qty ?? 0) *
                                                    Number(item.unit_price ?? 0)
                                                )}
                                            </td>
                                        )}

                                        {isOpen && (

                                            <>

                                                <td className="bg-blue-50/40 px-3 py-3 text-right">

                                                    {canReceive ? (

                                                        <input
                                                            ref={isFirst ? firstInputRef : undefined}
                                                            type="number"
                                                            min="0"
                                                            max={item.remaining_qty}
                                                            step="1"
                                                            aria-label={`Receiving quantity for ${item.product?.name}`}
                                                            value={value.quantity ?? ""}
                                                            disabled={isReceiving}
                                                            onChange={(e) =>
                                                                setInput(item.id, "quantity", e.target.value)
                                                            }
                                                            className={`w-20 ${INPUT_CLASS} ${border(errors.quantity || errors.total)}`}
                                                        />

                                                    ) : "—"}

                                                </td>

                                                <td className="bg-blue-50/40 px-3 py-3 text-right">

                                                    {canReceive ? (

                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={item.remaining_qty}
                                                            step="1"
                                                            aria-label={`Defective quantity for ${item.product?.name}`}
                                                            value={value.defective ?? ""}
                                                            disabled={isReceiving}
                                                            onChange={(e) =>
                                                                setDefective(item, e.target.value)
                                                            }
                                                            className={`w-20 ${INPUT_CLASS} ${border(errors.defective || errors.total)}`}
                                                        />

                                                    ) : "—"}

                                                </td>

                                                <td className="bg-blue-50/40 px-3 py-3 text-right">

                                                    {canReceive ? (

                                                        <div
                                                            className={`ml-auto flex w-32 overflow-hidden rounded-lg border bg-white focus-within:border-blue-600 ${border(errors.price)}`}
                                                        >

                                                            <span className="flex items-center border-r border-gray-300 bg-gray-50 px-2.5 text-gray-500">

                                                                ₹

                                                            </span>

                                                            <input
                                                                type="text"
                                                                inputMode="decimal"
                                                                aria-label={`Purchase price for ${item.product?.name}`}
                                                                value={value.price ?? ""}
                                                                disabled={isReceiving}
                                                                onChange={(e) =>
                                                                    setInput(item.id, "price", e.target.value)
                                                                }
                                                                className="w-full px-2.5 py-2 text-right text-sm outline-none"
                                                            />

                                                        </div>

                                                    ) : "—"}

                                                </td>

                                                <td className="bg-blue-50/40 px-3 py-3 text-right">

                                                    {canReceive ? (

                                                        <input
                                                            type="text"
                                                            inputMode="decimal"
                                                            aria-label={`Discount percent for ${item.product?.name}`}
                                                            value={value.discount ?? ""}
                                                            disabled={isReceiving}
                                                            onChange={(e) =>
                                                                setInput(item.id, "discount", e.target.value)
                                                            }
                                                            className={`w-20 ${INPUT_CLASS} ${border(errors.discount)}`}
                                                        />

                                                    ) : "—"}

                                                </td>

                                                <td className="px-3 py-4 text-right font-medium text-gray-900">
                                                    {canReceive
                                                        ? formatCurrency(
                                                            Number(value.quantity || 0) *
                                                            Number(value.price || 0) *
                                                            (1 - Number(value.discount || 0) / 100)
                                                        )
                                                        : "—"}
                                                </td>

                                            </>

                                        )}

                                    </tr>

                                );

                            })}

                        </tbody>

                    </table>

                </div>

            </section>


            {/* Receipt Summary */}

            {!isOpen && (() => {
                const receivedSummary = (po.items || []).reduce(
                    (acc, item) => {
                        const qty = Number(item.received_qty ?? item.ordered_qty ?? 0);
                        const price = Number(item.unit_price ?? 0);
                        const gstRate = Number(item.gst_rate ?? item.product?.gst_rate ?? 0);
                        const base = qty * price;
                        const gst = (base * gstRate) / 100;
                        return {
                            subtotal: acc.subtotal + base,
                            gst: acc.gst + gst,
                        };
                    },
                    { subtotal: 0, gst: 0 }
                );
                const discount = Number(po.discount ?? 0);
                const taxableAmount = Math.max(0, receivedSummary.subtotal - discount);
                const discountRatio = receivedSummary.subtotal > 0 ? taxableAmount / receivedSummary.subtotal : 0;
                const totalGst = receivedSummary.gst * discountRatio;
                const igst = po.is_inter_state ? totalGst : 0;
                const cgst = po.is_inter_state ? 0 : totalGst / 2;
                const sgst = po.is_inter_state ? 0 : totalGst / 2;
                const grandTotal = taxableAmount + totalGst;

                return (
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                        <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-start-3">
                            <div className="border-b border-gray-200 px-5 py-4">
                                <h2 className="font-semibold text-gray-900">
                                    Order Summary
                                </h2>
                            </div>
                            <div className="space-y-4 p-5">
                                <SummaryRow label="Subtotal" value={formatCurrency(receivedSummary.subtotal)} />
                                <SummaryRow label="Discount" value={formatCurrency(discount)} />
                                <div className="border-t border-gray-100" />
                                <SummaryRow label="Taxable Amount" value={formatCurrency(taxableAmount)} />
                                {po.is_inter_state ? (
                                    <SummaryRow label="IGST" value={formatCurrency(igst)} />
                                ) : (
                                    <>
                                        <SummaryRow label="CGST" value={formatCurrency(cgst)} />
                                        <SummaryRow label="SGST" value={formatCurrency(sgst)} />
                                    </>
                                )}
                                <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">
                                    <span className="font-semibold text-gray-900">Total (with GST)</span>
                                    <span className="text-xl font-bold text-gray-900">
                                        {formatCurrency(grandTotal)}
                                    </span>
                                </div>
                            </div>
                        </section>
                    </div>
                );
            })()}

            {isOpen && (

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

                    <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-start-3">

                        <div className="border-b border-gray-200 px-5 py-4">

                            <h2 className="font-semibold text-gray-900">

                                Receipt Summary

                            </h2>

                        </div>

                        <div className="space-y-4 p-5">

                            <SummaryRow label="Subtotal" value={formatCurrency(receiptTotals.subtotal)} />

                            <div>

                                <div className="flex items-center justify-between gap-4">

                                    <label
                                        htmlFor="receipt-discount"
                                        className="text-sm text-gray-600"
                                    >

                                        Discount

                                    </label>

                                    <div
                                        className={`flex w-36 overflow-hidden rounded-lg border focus-within:border-blue-600 ${
                                            receipt.discountError ? "border-red-400" : "border-gray-300"
                                        }`}
                                    >

                                        <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">

                                            ₹

                                        </span>

                                        <input
                                            id="receipt-discount"
                                            type="text"
                                            inputMode="decimal"
                                            aria-label="Receipt discount"
                                            value={receiveDiscount}
                                            disabled={isReceiving}
                                            onChange={(e) => setReceiveDiscount(e.target.value)}
                                            className="w-full px-3 py-2 text-right text-sm outline-none disabled:bg-gray-100"
                                        />

                                    </div>

                                </div>

                                {receipt.discountError && (

                                    <p className="mt-1 text-right text-xs text-red-600">

                                        {receipt.discountError}

                                    </p>

                                )}

                            </div>

                            <div className="border-t border-gray-100" />

                            <SummaryRow label="Taxable Amount" value={formatCurrency(receiptTotals.taxableAmount)} />

                            {po.is_inter_state ? (

                                <SummaryRow label="IGST" value={formatCurrency(receiptTotals.igst)} />

                            ) : (

                                <>

                                    <SummaryRow label="CGST" value={formatCurrency(receiptTotals.cgst)} />

                                    <SummaryRow label="SGST" value={formatCurrency(receiptTotals.sgst)} />

                                </>

                            )}

                            <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">

                                <span className="font-semibold text-gray-900">Total</span>

                                <span className="text-xl font-bold text-gray-900">

                                    {formatCurrency(receiptTotals.grandTotal)}

                                </span>

                            </div>

                        </div>

                    </section>

                </div>

            )}


            {showCancel && (

                <CancelPurchaseOrderModal
                    order={po}
                    onClose={() => setShowCancel(false)}
                    onSuccess={(updated) => {

                        setSuccessMessage(
                            updated.status === "Cancelled"
                                ? `${updated.po_number} cancelled.`
                                : `Remaining products on ${updated.po_number} cancelled. Received products stay in inventory.`
                        );

                        setRefreshKey((previous) => previous + 1);

                    }}
                />

            )}

        </div>

    );

}
