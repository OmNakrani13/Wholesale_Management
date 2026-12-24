import {
    Eye,
    PackageCheck,
    CircleX,
} from "lucide-react";

import { Link } from "react-router-dom";


const COLUMNS = [

    "Purchase Order Number",
    "Vendor Name",
    "Order Date",
    "Total Items",
    "Total Quantity",
    "Total Amount",
    "Status",
    "Actions",

];


const STATUS_CLASSES = {
    "Awaiting Stock": "bg-gray-100 text-gray-600",

    Pending: "bg-yellow-100 text-yellow-700",

    "Partially Received": "bg-orange-100 text-orange-700",

    Received: "bg-green-100 text-green-700",

    "Partially Closed": "bg-orange-100 text-orange-700",

    Cancelled: "bg-red-100 text-red-700",

};


const formatCurrency = (amount) => {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        minimumFractionDigits: 2,

        maximumFractionDigits: 2,

    }).format(Number(amount));

};


const formatDate = (date) => {

    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {

        day: "2-digit",

        month: "short",

        year: "numeric",

        timeZone: "Asia/Kolkata",

    });

};


export default function PurchaseOrderTable({
    orders,
    onAction,
}) {

    return (

        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                {/* Table Header */}

                <thead className="border-b border-gray-200 bg-gray-50">

                    <tr>

                        {COLUMNS.map((column, index) => (

                            <th
                                key={column}
                                className={`px-4 py-3 font-semibold text-gray-600 ${
                                    [3, 4, 5].includes(index)
                                        ? "text-right"
                                        : ""
                                }`}
                            >

                                {column}

                            </th>

                        ))}

                    </tr>

                </thead>


                {/* Table Body */}

                <tbody className="divide-y divide-gray-100">

                    {orders.length === 0 ? (

                        <tr>

                            <td
                                colSpan={COLUMNS.length}
                                className="px-4 py-12 text-center text-gray-500"
                            >

                                No purchase orders found.

                            </td>

                        </tr>

                    ) : (

                        orders.map((order) => {

                            const canReceive = [

                                "Pending",

                                "Partially Received",

                            ].includes(order.status);


                            return (

                                <tr
                                    key={order.id}
                                    className="transition-colors hover:bg-gray-50"
                                >

                                    {/* Purchase Order Number */}

                                    <td className="px-4 py-4">

                                        <Link
                                            to={`/purchase-orders/${order.id}`}
                                            className="font-medium text-blue-600 hover:underline"
                                        >

                                            {order.po_number}

                                        </Link>

                                    </td>


                                    {/* Vendor Name */}

                                    <td className="px-4 py-4 font-medium text-gray-900">

                                        {order.vendor?.vendor_name ||
                                            order.vendor_name ||
                                            "—"}

                                    </td>


                                    {/* Order Date */}

                                    <td className="px-4 py-4 text-gray-600">

                                        {formatDate(order.order_date)}

                                    </td>


                                    {/* Total Items */}

                                    <td className="px-4 py-4 text-right">

                                        {order.total_items}

                                    </td>


                                    {/* Total Quantity */}

                                    <td className="px-4 py-4 text-right">

                                        {Number(
                                            order.total_quantity
                                        ).toLocaleString("en-IN")}

                                    </td>


                                    {/* Total Amount */}

                                    <td className="px-4 py-4 text-right font-medium text-gray-900">

                                        {formatCurrency(
                                            order.total_amount
                                        )}

                                    </td>


                                    {/* Status */}

                                    <td className="px-4 py-4">

                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                                STATUS_CLASSES[order.status] ||
                                                "bg-gray-100 text-gray-600"
                                            }`}
                                        >

                                            {order.status}

                                        </span>

                                    </td>


                                    {/* Actions */}

                                    <td className="px-4 py-4">

                                        <div className="flex items-center gap-2">

                                            {/* View */}

                                            <button
                                                type="button"
                                                title="View Purchase Order"
                                                aria-label="View purchase order"
                                                onClick={() =>
                                                    onAction("view", order)
                                                }
                                                className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                            >

                                                <Eye size={16} />

                                            </button>


                                            {canReceive && (

                                                <>

                                                    {/* Receive */}

                                                    <button
                                                        type="button"
                                                        title="Receive Products"
                                                        aria-label="Receive products"
                                                        onClick={() =>
                                                            onAction(
                                                                "receive",
                                                                order
                                                            )
                                                        }
                                                        className="cursor-pointer rounded-md p-1.5 text-green-600 transition-colors hover:bg-green-50 hover:text-green-800"
                                                    >

                                                        <PackageCheck size={16} />

                                                    </button>


                                                    {/* Cancel */}

                                                    <button
                                                        type="button"
                                                        title="Cancel Purchase Order"
                                                        aria-label="Cancel purchase order"
                                                        onClick={() =>
                                                            onAction(
                                                                "cancel",
                                                                order
                                                            )
                                                        }
                                                        className="cursor-pointer rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-50 hover:text-red-800"
                                                    >

                                                        <CircleX size={16} />

                                                    </button>

                                                </>

                                            )}

                                        </div>

                                    </td>

                                </tr>

                            );

                        })

                    )}

                </tbody>

            </table>

        </div>

    );

}