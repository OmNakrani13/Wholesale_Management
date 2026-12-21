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
    formatDate,
} from "../utils/storeOrder.utils";

import CancelPurchaseOrderModal from "../components/purchaseOrders/CancelPurchaseOrderModal";


const OPEN_STATUSES = ["Pending", "Partially Received"];

const COLUMNS = [

    "Product Name",
    "Ordered Quantity",
    "Previously Received",
    "Remaining Quantity",
    "Receiving Quantity",
    "Purchase Price",

];

const INPUT_CLASS =
    "w-28 rounded-lg border border-gray-300 bg-white px-3 py-2 text-right text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";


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


// Receiving quantities and prices start at what is left and the order price.
const startingInputs = (po) => Object.fromEntries(

    po.items.map((item) => [

        item.id,

        {
            quantity: String(item.remaining_qty),
            price: item.unit_price.toFixed(2),
        },

    ])

);


// ========================================
// Purchase Order Details
// Receive products: each receipt becomes its own stock batch
// with the price paid. Cancel what is left.
// ========================================

export default function PurchaseOrderDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const [searchParams] = useSearchParams();

    const { loading: authLoading } = useAuth();

    const firstInputRef = useRef(null);

    const [po, setPO] = useState(null);

    const [inputs, setInputs] = useState({});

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

                setInputs(startingInputs(result.purchase_order));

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


    // Opened with the list's Receive action: go to the first receiving input.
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


    const handleReceive = async (items) => {

        setReceiveError("");

        setSuccessMessage("");

        const entries = [];

        for (const item of items) {

            if (item.remaining_qty <= 0) continue;

            const value = inputs[item.id] || {};

            const quantity = value.quantity === "" ? 0 : Number(value.quantity);

            if (!Number.isInteger(quantity) || quantity < 0) {

                setReceiveError("Receiving quantity must be a whole number.");

                return;

            }

            if (quantity > item.remaining_qty) {

                setReceiveError(`You can receive at most ${item.remaining_qty} of ${item.product.name}.`);

                return;

            }

            if (quantity === 0) continue;

            if (!/^\d{1,10}(\.\d{1,2})?$/.test(String(value.price).trim()) || Number(value.price) <= 0) {

                setReceiveError(`Enter a valid purchase price for ${item.product.name}.`);

                return;

            }

            entries.push({

                item_id: item.id,

                received_qty: quantity,

                unit_price: value.price,

            });

        }

        if (entries.length === 0) {

            setReceiveError("Enter a receiving quantity for at least one product.");

            return;

        }

        setIsReceiving(true);

        try {

            await receivePurchaseOrder(id, { items: entries });

            const units = entries.reduce((total, entry) => total + entry.received_qty, 0);

            setSuccessMessage(`Received ${units.toLocaleString("en-IN")} units. Stock updated.`);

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

    const totals = po.totals;

    const firstReceivableId = isOpen
        ? po.items.find((item) => item.remaining_qty > 0)?.id
        : null;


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
                                disabled={isReceiving || loading}
                                onClick={() => handleReceive(po?.items ?? [])}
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
                                        className={`px-4 py-3 font-semibold text-gray-600 ${
                                            index > 0 ? "text-right" : ""
                                        }`}
                                    >

                                        {column}

                                    </th>

                                ))}

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {po.items.map((item) => {

                                const canReceive = isOpen && item.remaining_qty > 0;

                                const value = inputs[item.id] || {};

                                const isFirst = item.id === firstReceivableId;

                                return (

                                    <tr key={item.id}>

                                        <td className="px-4 py-4 font-medium text-gray-900">

                                            {item.product?.name}

                                        </td>

                                        <td className="px-4 py-4 text-right">{item.ordered_qty}</td>

                                        <td className="px-4 py-4 text-right">{item.received_qty}</td>

                                        <td className="px-4 py-4 text-right">{item.remaining_qty}</td>

                                        <td className="px-4 py-3 text-right">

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
                                                    className={INPUT_CLASS}
                                                />

                                            ) : "—"}

                                        </td>

                                        <td className="px-4 py-3 text-right">

                                            {canReceive ? (

                                                <div className="ml-auto flex w-36 overflow-hidden rounded-lg border border-gray-300 focus-within:border-blue-600">

                                                    <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-gray-500">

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
                                                        className="w-full px-3 py-2 text-right text-sm outline-none"
                                                    />

                                                </div>

                                            ) : formatCurrency(item.unit_price)}

                                        </td>

                                    </tr>

                                );

                            })}

                        </tbody>

                    </table>

                </div>

            </section>


            {/* Order Summary */}

            <div className="grid grid-cols-1 xl:grid-cols-3">

                <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-start-3">

                    <div className="border-b border-gray-200 px-5 py-4">

                        <h2 className="font-semibold text-gray-900">

                            Order Summary

                        </h2>

                    </div>

                    <div className="space-y-4 p-5">

                        <SummaryRow
                            label="Total Quantity"
                            value={Number(totals.total_quantity).toLocaleString("en-IN")}
                        />

                        <SummaryRow label="Subtotal" value={formatCurrency(totals.subtotal)} />

                        <SummaryRow label="Discount" value={formatCurrency(totals.discount)} />

                        <div className="border-t border-gray-100" />

                        <SummaryRow label="Taxable Amount" value={formatCurrency(totals.taxable_amount)} />

                        {totals.is_inter_state ? (

                            <SummaryRow label="IGST" value={formatCurrency(totals.igst)} />

                        ) : (

                            <>

                                <SummaryRow label="CGST" value={formatCurrency(totals.cgst)} />

                                <SummaryRow label="SGST" value={formatCurrency(totals.sgst)} />

                            </>

                        )}

                        <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">

                            <span className="font-semibold text-gray-900">Grand Total</span>

                            <span className="text-xl font-bold text-gray-900">

                                {formatCurrency(totals.grand_total)}

                            </span>

                        </div>

                    </div>

                </section>

            </div>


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
