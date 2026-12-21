import { useEffect, useState } from "react";

import {
    Link,
    useLocation,
    useNavigate,
    useParams,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import { getStoreOrderById } from "../services/storeOrder.service";

import { formatCurrency } from "../utils/format";

import {
    ORDER_STATUS_CLASSES,
    OPEN_STORE_ORDER_STATUSES,
    deliveryMessage,
    formatDate,
} from "../utils/storeOrder.utils";

import StoreOrderSummary from "../components/storeOrders/StoreOrderSummary";

import DeliverStoreOrderModal from "../components/storeOrders/DeliverStoreOrderModal";

import CancelStoreOrderModal from "../components/storeOrders/CancelStoreOrderModal";


const COLUMNS = [

    "Product Name",
    "Ordered Quantity",
    "Delivered Quantity",
    "Available Stock",
    "Remaining Quantity",
    "Cancelled Quantity",
    "Unit Price",
    "Discount (%)",
    "Total Amount",

];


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


// ========================================
// Store Order Details
// Pending: Edit Order, Cancel Order, Deliver Order
// Partially Delivered: Cancel Remaining, Deliver Remaining
// ========================================

export default function StoreOrderDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const location = useLocation();

    const { loading: authLoading } = useAuth();

    const [order, setOrder] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [successMessage, setSuccessMessage] = useState(
        location.state?.successMessage || ""
    );

    // "deliver" | "cancel"
    const [action, setAction] = useState(null);


    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchOrder = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getStoreOrderById(id, controller.signal);

                if (!result.store_order) {
                    throw new Error("Invalid store order response");
                }

                setOrder(result.store_order);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") return;

                setServerError(error.message || "Failed to fetch store order");

            } finally {

                if (!controller.signal.aborted) setLoading(false);

            }

        };

        fetchOrder();

        return () => controller.abort();

    }, [authLoading, id]);


    const handleDelivered = (result) => {

        setOrder(result.store_order);

        setAction(null);

        setSuccessMessage(deliveryMessage(result));

    };


    const handleCancelled = (updated) => {

        setOrder(updated);

        setAction(null);

        setSuccessMessage(
            updated.status === "Cancelled"
                ? `${updated.so_number} cancelled. No products were delivered.`
                : `Remaining quantities on ${updated.so_number} cancelled. Order status: ${updated.status}.`
        );

    };


    if (loading || authLoading) {

        return (

            <div className="p-12 text-center text-sm text-gray-500">

                Loading store order...

            </div>

        );

    }


    if (!order) {

        return (

            <div className="space-y-4 p-4 sm:p-6">

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError || "Store order not found"}

                </div>

                <Link
                    to="/store-orders"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >

                    Back to Store Orders

                </Link>

            </div>

        );

    }


    const isPending = order.status === "Pending";

    const isOpen = OPEN_STORE_ORDER_STATUSES.includes(order.status);

    const totals = order.totals;

    const summary = {

        totalQuantity: totals.total_quantity,
        subtotal: totals.subtotal,
        discount: totals.discount,
        taxableAmount: totals.taxable_amount,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        grandTotal: totals.grand_total,
        totalBenefit: totals.total_benefit,

    };


    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="flex items-center gap-3 text-2xl font-bold text-gray-900">

                    {order.so_number}

                    <StatusBadge status={order.status} />

                </h1>

                <div className="flex flex-wrap items-center gap-3">

                    <button
                        type="button"
                        onClick={() => navigate("/store-orders")}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >

                        <ArrowLeft size={16} />

                        Back to Store Orders

                    </button>

                    {isPending && (

                        <button
                            type="button"
                            onClick={() => navigate(`/store-orders/${order.id}/edit`)}
                            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >

                            Edit Order

                        </button>

                    )}

                    {isOpen && (

                        <>

                            <button
                                type="button"
                                onClick={() => {

                                    setSuccessMessage("");

                                    setAction("cancel");

                                }}
                                className="cursor-pointer rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                            >

                                {isPending ? "Cancel Order" : "Cancel Remaining"}

                            </button>

                            <button
                                type="button"
                                onClick={() => {

                                    setSuccessMessage("");

                                    setAction("deliver");

                                }}
                                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                            >

                                {isPending ? "Deliver Order" : "Deliver Remaining"}

                            </button>

                        </>

                    )}

                </div>

            </div>


            {successMessage && (

                <div
                    role="status"
                    className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                >

                    {successMessage}

                </div>

            )}


            {/* Information Columns */}

            <section className="grid grid-cols-1 gap-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:grid-cols-3">

                <InfoColumn title="Store Information">

                    <p className="font-semibold text-gray-900">{order.store.store_name}</p>

                    <p>Owner: {order.store.owner_name}</p>

                    <p>{order.store.phone}</p>

                    <p>{order.store.email}</p>

                </InfoColumn>


                <InfoColumn title="Order">

                    <p>

                        Order Number:{" "}

                        <span className="font-mono">{order.so_number}</span>

                    </p>

                    <p>Order Date: {formatDate(order.order_date)}</p>

                    <p className="flex items-center gap-2">

                        Status: <StatusBadge status={order.status} />

                    </p>

                </InfoColumn>


                <InfoColumn title="Delivery Details">

                    <p className="whitespace-pre-line">{order.delivery_address}</p>

                    <p>

                        {order.delivered_at
                            ? `Delivered on ${formatDate(order.delivered_at)}`
                            : "Not delivered yet"}

                    </p>

                    {order.purchase_orders.length > 0 && (

                        <p>

                            {isOpen
                                ? "Remaining ordered from vendor: "
                                : "Ordered from vendor: "}

                            {order.purchase_orders.map((po, index) => (

                                <span key={po.id}>

                                    {index > 0 && ", "}

                                    <Link
                                        to={`/purchase-orders/${po.id}`}
                                        className="whitespace-nowrap font-medium text-blue-600 hover:underline"
                                    >

                                        {po.po_number}

                                    </Link>

                                </span>

                            ))}

                        </p>

                    )}

                    {order.invoices?.length > 0 && (

                        <p>

                            Sales Invoices:{" "}

                            {order.invoices.map((invoice, index) => (

                                <span key={invoice.id}>

                                    {index > 0 && ", "}

                                    <Link
                                        to={`/sales-invoices/${invoice.id}`}
                                        className="whitespace-nowrap font-medium text-blue-600 hover:underline"
                                    >

                                        {invoice.invoice_number}

                                    </Link>

                                </span>

                            ))}

                        </p>

                    )}

                </InfoColumn>

            </section>


            {/* Products */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-200 px-5 py-4">

                    <h2 className="font-semibold text-gray-900">

                        Products

                    </h2>

                </div>

                <div className="overflow-x-auto">

                    <table className="w-full whitespace-nowrap text-left text-sm">

                        <thead className="border-b border-gray-200 bg-gray-50">

                            <tr>

                                {COLUMNS.map((column, index) => (

                                    <th
                                        key={column}
                                        className={`whitespace-normal px-3 py-3 font-semibold text-gray-600 ${
                                            index > 0 ? "text-right" : ""
                                        }`}
                                    >

                                        {column}

                                    </th>

                                ))}

                            </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-100">

                            {order.items.map((item) => (

                                <tr key={item.id}>

                                    <td className="px-3 py-4 font-medium text-gray-900">

                                        {item.product.name}

                                    </td>

                                    <td className="px-3 py-4 text-right">{item.quantity}</td>

                                    <td className="px-3 py-4 text-right">{item.delivered_qty}</td>

                                    <td
                                        className={`px-3 py-4 text-right ${
                                            item.remaining_qty > item.available_stock
                                                ? "font-medium text-red-600"
                                                : ""
                                        }`}
                                    >

                                        {item.available_stock}

                                    </td>

                                    <td className="px-3 py-4 text-right">{item.remaining_qty}</td>

                                    <td className="px-3 py-4 text-right">{item.cancelled_qty}</td>

                                    <td className="px-3 py-4 text-right">{formatCurrency(item.unit_price)}</td>

                                    <td className="px-3 py-4 text-right">{item.discount_percent}%</td>

                                    <td className="px-3 py-4 text-right font-medium text-gray-900">

                                        {formatCurrency(item.line_total)}

                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            </section>


            <div className="grid grid-cols-1 xl:grid-cols-3">

                <div className="xl:col-start-3">

                    <StoreOrderSummary
                        summary={summary}
                        isInterState={totals.is_inter_state}
                    />

                </div>

            </div>


            {action === "deliver" && (

                <DeliverStoreOrderModal
                    order={order}
                    onClose={() => setAction(null)}
                    onSuccess={handleDelivered}
                />

            )}


            {action === "cancel" && (

                <CancelStoreOrderModal
                    order={order}
                    onClose={() => setAction(null)}
                    onSuccess={handleCancelled}
                />

            )}

        </div>

    );

}
