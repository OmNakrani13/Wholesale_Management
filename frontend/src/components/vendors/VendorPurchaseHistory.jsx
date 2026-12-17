import { Eye } from "lucide-react";

import { Link } from "react-router-dom";

import { formatCurrency } from "../../utils/format";


const COLUMNS = [
    "PO Number",
    "Order Date",
    "Total Items",
    "Total Quantity",
    "Total Amount",
    "Status",
    "Actions",
];


const STATUS_CLASSES = {

    Pending: "bg-yellow-100 text-yellow-700",

    Ordered: "bg-blue-100 text-blue-700",

    Received: "bg-green-100 text-green-700",

    "Partially Received": "bg-orange-100 text-orange-700",

    Cancelled: "bg-red-100 text-red-700",

};


const formatDate = (value) => {

    if (!value) return "—";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

};


export default function VendorPurchaseHistory({
    orders,
}) {

    return (

        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="border-b border-gray-200 bg-gray-50">

                    <tr>

                        {COLUMNS.map((column) => (

                            <th
                                key={column}
                                className="px-4 py-3 font-semibold text-gray-600"
                            >
                                {column}
                            </th>

                        ))}

                    </tr>

                </thead>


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

                        orders.map((order) => (

                            <tr
                                key={order.id}
                                className="hover:bg-gray-50"
                            >

                                <td className="px-4 py-4">

                                    <Link
                                        to={`/purchase-orders/${order.id}`}
                                        className="font-medium text-blue-600 hover:underline"
                                    >
                                        {order.po_number}
                                    </Link>

                                </td>


                                <td className="px-4 py-4 text-gray-600">
                                    {formatDate(order.order_date)}
                                </td>


                                <td className="px-4 py-4">
                                    {order.total_items}
                                </td>


                                <td className="px-4 py-4">
                                    {order.total_quantity}
                                </td>


                                <td className="px-4 py-4 font-medium">
                                    {formatCurrency(
                                        Number(order.total_amount)
                                    )}
                                </td>


                                <td className="px-4 py-4">

                                    <span
                                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                            STATUS_CLASSES[order.status] ||
                                            "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {order.status}
                                    </span>

                                </td>


                                <td className="px-4 py-4">

                                    <Link
                                        to={`/purchase-orders/${order.id}`}
                                        title="View Purchase Order"
                                        aria-label="View purchase order"
                                        className="inline-flex rounded-md p-1.5 text-blue-600 hover:bg-blue-50"
                                    >
                                        <Eye size={16} />
                                    </Link>

                                </td>

                            </tr>

                        ))

                    )}

                </tbody>

            </table>

        </div>

    );

}