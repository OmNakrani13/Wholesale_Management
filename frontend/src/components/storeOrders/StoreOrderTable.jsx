import {
    Eye,
    Truck,
    CircleX,
} from "lucide-react";

import { Link } from "react-router-dom";

import { formatCurrency } from "../../utils/format";

import {
    ORDER_STATUS_CLASSES,
    OPEN_STORE_ORDER_STATUSES,
    formatDate,
} from "../../utils/storeOrder.utils";


const COLUMNS = [

    "Order Number",
    "Store Name",
    "Order Date",
    "Total Items",
    "Ordered Quantity",
    "Delivered Quantity",
    "Total Amount",
    "Status",
    "Actions",

];

const RIGHT_ALIGNED = [3, 4, 5, 6];


export default function StoreOrderTable({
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
                                    RIGHT_ALIGNED.includes(index)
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

                                No store orders found.

                            </td>

                        </tr>

                    ) : (

                        orders.map((order) => {

                            const isOpen =
                                OPEN_STORE_ORDER_STATUSES.includes(order.status);

                            return (

                                <tr
                                    key={order.id}
                                    className="transition-colors hover:bg-gray-50"
                                >

                                    <td className="px-4 py-4">

                                        <Link
                                            to={`/store-orders/${order.id}`}
                                            className="font-medium text-blue-600 hover:underline"
                                        >

                                            {order.so_number}

                                        </Link>

                                    </td>

                                    <td className="px-4 py-4 font-medium text-gray-900">

                                        {order.store?.store_name || "—"}

                                    </td>

                                    <td className="px-4 py-4 text-gray-600">

                                        {formatDate(order.order_date)}

                                    </td>

                                    <td className="px-4 py-4 text-right">

                                        {order.total_items}

                                    </td>

                                    <td className="px-4 py-4 text-right">

                                        {Number(order.total_quantity).toLocaleString("en-IN")}

                                    </td>

                                    <td className="px-4 py-4 text-right">

                                        {Number(order.delivered_quantity).toLocaleString("en-IN")}

                                    </td>

                                    <td className="px-4 py-4 text-right font-medium text-gray-900">

                                        {formatCurrency(order.total_amount)}

                                    </td>

                                    <td className="px-4 py-4">

                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                                ORDER_STATUS_CLASSES[order.status] ||
                                                "bg-gray-100 text-gray-600"
                                            }`}
                                        >

                                            {order.status}

                                        </span>

                                    </td>


                                    {/* Actions */}

                                    <td className="px-4 py-4">

                                        <div className="flex items-center gap-2">

                                            <button
                                                type="button"
                                                title="View Store Order"
                                                aria-label="View store order"
                                                onClick={() => onAction("view", order)}
                                                className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                            >

                                                <Eye size={16} />

                                            </button>


                                            {isOpen && (

                                                <>

                                                    <button
                                                        type="button"
                                                        title="Deliver Order"
                                                        aria-label="Deliver order"
                                                        onClick={() => onAction("deliver", order)}
                                                        className="cursor-pointer rounded-md p-1.5 text-green-600 transition-colors hover:bg-green-50 hover:text-green-800"
                                                    >

                                                        <Truck size={16} />

                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Cancel Order"
                                                        aria-label="Cancel order"
                                                        onClick={() => onAction("cancel", order)}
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
