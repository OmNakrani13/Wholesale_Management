import {
    useEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import { X } from "lucide-react";

import Footer from "../common/Footer";

import { formatCurrency } from "../../utils/format";

import {
    getDeliveryPlan,
    deliverStoreOrder,
} from "../../services/storeOrder.service";


const number = (value) => Number(value || 0).toLocaleString("en-IN");

const poNumbers = (lines) => [

    ...new Set(
        lines.flatMap((line) =>
            line.purchase_orders.map((po) => po.po_number)
        )
    ),

].join(", ");


// Delivers what's in stock, the shortage shows in Purchase Planning
export default function DeliverStoreOrderModal({

    order,

    onClose,

    onSuccess,

}) {

    const dialogRef = useRef(null);

    const [plan, setPlan] = useState(null);

    const [loading, setLoading] = useState(true);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [serverError, setServerError] = useState("");

    const isFirstDelivery = order.status === "Pending";


    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog.open) {

            dialog.showModal();

        }

        return () => {

            if (dialog.open) {

                dialog.close();

            }

        };

    }, []);


    useEffect(() => {

        const controller = new AbortController();

        getDeliveryPlan(order.id, controller.signal)

            .then((result) => {

                if (!result.plan) {
                    throw new Error("Invalid server response.");
                }

                setPlan(result.plan);

            })

            .catch((error) => {

                if (error.name === "AbortError") return;

                setServerError(
                    error.message ||
                    "Failed to check stock for delivery."
                );

            })

            .finally(() => {

                if (!controller.signal.aborted) setLoading(false);

            });

        return () => controller.abort();

    }, [order.id]);


    const handleDeliver = async () => {

        if (isSubmitting) return;

        setIsSubmitting(true);

        setServerError("");

        try {

            const result = await deliverStoreOrder(order.id);

            if (!result.store_order) {
                throw new Error("Invalid server response.");
            }

            onSuccess(result);

        } catch (error) {

            setServerError(
                error.message ||
                "Failed to deliver store order."
            );

        } finally {

            setIsSubmitting(false);

        }

    };


    // ========================================
    // Insufficient Stock Message
    // ========================================

    const canAct = plan && plan.deliver_qty > 0;

    let blockedMessage = "";

    let warning = "";

    if (plan && !plan.full) {

        // Open POs that already cover the short products
        const onOrder = poNumbers(plan.lines.filter((line) => line.short_qty > 0));

        if (!canAct) {

            blockedMessage = "Nothing can be delivered yet: none of the remaining products are in stock.";

            if (onOrder) blockedMessage += ` Already on order: ${onOrder}.`;

        } else {

            warning = "Some products have insufficient stock. Available quantities will be delivered now; the rest stays pending on this order and shows in Purchase Planning.";

            if (onOrder) warning += ` Already on order: ${onOrder}.`;

            warning += ` Status ${isFirstDelivery ? "changes to" : "stays"} Partially Delivered.`;

        }

    }

    const title = !plan || plan.full

        ? (isFirstDelivery ? "Deliver Order" : "Deliver Remaining")

        : "Insufficient Stock";

    const quantityLabel = isFirstDelivery ? "Ordered" : "Remaining";


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="deliver-so-title"
            onCancel={(e) => {

                e.preventDefault();

                if (!isSubmitting) onClose();

            }}
            onClick={(e) => {

                if (e.target === dialogRef.current && !isSubmitting) {

                    onClose();

                }

            }}
            className={`fixed inset-0 m-auto w-[calc(100%-2rem)] rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50 ${
                plan && !plan.full ? "max-w-4xl" : "max-w-md"
            }`}
        >

            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="deliver-so-title"
                    className="text-lg font-semibold text-gray-900"
                >

                    {title}

                </h2>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    aria-label="Close modal"
                    className="cursor-pointer rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >

                    <X size={20} />

                </button>

            </div>


            {/* Modal Body */}

            <div className="space-y-4 p-6">

                {serverError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >

                        {serverError}

                    </div>

                )}


                {loading && (

                    <p className="text-sm text-gray-500">

                        Checking stock...

                    </p>

                )}


                {plan?.full && (

                    <p className="text-sm leading-relaxed text-gray-700">

                        Deliver the {isFirstDelivery ? "" : "remaining "}quantities of
                        {" "}<strong>{order.so_number}</strong> that are now in stock?
                        Delivered quantities are deducted from inventory and the status changes to
                        {" "}<strong>Delivered</strong>.

                    </p>

                )}


                {blockedMessage && (

                    <div
                        role="alert"
                        className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700"
                    >

                        {blockedMessage}

                    </div>

                )}


                {warning && (

                    <>

                        <div
                            role="alert"
                            className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800"
                        >

                            {warning}

                        </div>


                        <div className="overflow-x-auto rounded-lg border border-gray-200">

                            <table className="w-full whitespace-nowrap text-left text-sm">

                                <thead className="border-b border-gray-200 bg-gray-50">

                                    <tr>

                                        <th className="px-3 py-2 font-semibold text-gray-600">Product Name</th>
                                        <th className="px-3 py-2 text-right font-semibold text-gray-600">{quantityLabel} Quantity</th>
                                        <th className="px-3 py-2 text-right font-semibold text-gray-600">Available Quantity</th>
                                        <th className="px-3 py-2 text-right font-semibold text-gray-600">Deliverable Quantity</th>
                                        <th className="px-3 py-2 text-right font-semibold text-gray-600">Shortage Quantity</th>
                                        <th className="px-3 py-2 font-semibold text-gray-600">On Order</th>

                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-gray-100">

                                    {plan.lines.map((line) => {

                                        const onOrder = line.short_qty > 0 ? line.purchase_orders : [];

                                        const onOrderCell = onOrder.length > 0
                                            ? onOrder.map((po, index) => (

                                                <span key={po.id}>

                                                    {index > 0 && ", "}

                                                    <Link
                                                        to={`/purchase-orders/${po.id}`}
                                                        className="font-medium text-blue-600 hover:underline"
                                                    >

                                                        {po.po_number}

                                                    </Link>

                                                </span>

                                            ))
                                            : "—";

                                        return (

                                            <tr key={line.item_id}>

                                                <td className="px-3 py-2 text-gray-900">{line.product_name}</td>

                                                <td className="px-3 py-2 text-right">{number(line.remaining_qty)}</td>

                                                <td className={`px-3 py-2 text-right ${line.available_qty < line.remaining_qty ? "font-medium text-red-600" : ""}`}>
                                                    {number(line.available_qty)}
                                                </td>

                                                <td className="px-3 py-2 text-right">{number(line.deliver_qty)}</td>

                                                <td className={`px-3 py-2 text-right ${line.short_qty > 0 ? "font-medium text-red-600" : ""}`}>
                                                    {number(line.short_qty)}
                                                </td>

                                                <td className="px-3 py-2">{onOrderCell}</td>

                                            </tr>

                                        );

                                    })}

                                </tbody>

                            </table>

                        </div>


                        {/* Delivery Summary */}

                        <div>

                            <p className="mb-2 text-sm font-semibold text-gray-700">

                                Delivery Summary

                            </p>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                                {[
                                    [`Total ${quantityLabel} Quantity`, number(plan.remaining_qty)],
                                    ["Deliverable Quantity", number(plan.deliver_qty)],
                                    ["Shortage Quantity", number(plan.short_qty)],
                                    ["Deliverable Amount", formatCurrency(plan.deliver_amount)],
                                ].map(([label, value]) => (

                                    <div
                                        key={label}
                                        className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                                    >

                                        <p className="text-xs text-gray-500">{label}</p>

                                        <p className="mt-1 font-semibold text-gray-900">{value}</p>

                                    </div>

                                ))}

                            </div>

                        </div>

                    </>

                )}

            </div>


            <Footer>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >

                    Go Back

                </button>

                {canAct && (

                    <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={handleDeliver}
                        className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >

                        {isSubmitting ? "Saving..." : "Confirm Delivery"}

                    </button>

                )}

            </Footer>

        </dialog>

    );

}
