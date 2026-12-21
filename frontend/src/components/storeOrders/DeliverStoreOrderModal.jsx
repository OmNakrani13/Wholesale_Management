import {
    useEffect,
    useRef,
    useState,
} from "react";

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


// Everything in stock: confirm and deliver.
// Something short: the Insufficient Stock view lists what is delivered now
// and what is ordered from which vendor; confirming does both.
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
    // What the Insufficient Stock view says
    // ========================================

    const canAct = plan && (plan.deliver_qty > 0 || plan.order_qty > 0);

    let blockedMessage = "";

    let warning = "";

    if (plan && !plan.full) {

        const noVendor = plan.lines
            .filter((line) => line.no_vendor)
            .map((line) => line.product_name);

        const covered = poNumbers(
            plan.lines.filter(
                (line) =>
                    line.on_order ||
                    (line.order_qty > 0 && line.order_qty < line.short_qty)
            )
        );

        if (!canAct) {

            blockedMessage = noVendor.length

                ? `No vendor supplies ${noVendor.join(", ")}. Add it to a vendor first, then deliver again.`

                : `Nothing can be delivered yet: no remaining product is in stock, and the shortage is already on order (${poNumbers(plan.lines)}).`;

        } else {

            warning = plan.deliver_qty > 0
                ? "Some products have insufficient stock. Available quantities will be delivered now"
                : "No remaining product in this order is in stock, so nothing is delivered now";

            if (plan.order_qty > 0) {

                warning += ` and the shortage will be ordered from the vendor (${plan.vendor_count} purchase order${plan.vendor_count > 1 ? "s" : ""})`;

            }

            warning += ".";

            if (covered) warning += ` Already on order: ${covered}.`;

            if (noVendor.length) warning += ` No vendor supplies ${noVendor.join(", ")}, so it is not ordered.`;

            const after = plan.deliver_qty > 0 ? "Partially Delivered" : order.status;

            warning += ` Status ${plan.deliver_qty > 0 && isFirstDelivery ? "changes to" : "stays"} ${after}.`;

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
                                        <th className="px-3 py-2 font-semibold text-gray-600">Order From Vendor</th>

                                    </tr>

                                </thead>

                                <tbody className="divide-y divide-gray-100">

                                    {plan.lines.map((line) => {

                                        let vendorCell = "—";

                                        if (line.no_vendor) {

                                            vendorCell = <span className="font-medium text-red-600">No vendor</span>;

                                        } else if (line.order_qty > 0 && line.order_qty < line.short_qty) {

                                            vendorCell = `${line.vendor.vendor_name} (${number(line.order_qty)})`;

                                        } else if (line.order_qty > 0) {

                                            vendorCell = line.vendor.vendor_name;

                                        } else if (line.on_order) {

                                            vendorCell = `On order: ${poNumbers([line])}`;

                                        }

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

                                                <td className="px-3 py-2">{vendorCell}</td>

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
                                    ["Vendor Order Quantity", number(plan.order_qty)],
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

                        {isSubmitting
                            ? "Saving..."
                            : plan.deliver_qty > 0
                                ? "Confirm Delivery"
                                : "Order from Vendor"}

                    </button>

                )}

            </Footer>

        </dialog>

    );

}
