import { SlidersHorizontal } from "lucide-react";

import { formatCurrency } from "../../utils/format";


const COLUMNS = [
    "SKU",
    "Product Name",
    "Unit",
    "Available Stock",
    "Min Stock",
    "Purchase Cost",
    "Selling Price",
    "Stock Value",
    "Stock Status",
    "Actions",
];


function StockStatus({ stock, minStock }) {

    let label = "In Stock";

    let color = "bg-green-100 text-green-700";

    if (stock === 0) {

        label = "Out of Stock";

        color = "bg-red-100 text-red-700";

    } else if (stock <= minStock) {

        label = "Low Stock";

        color = "bg-amber-100 text-amber-700";

    }

    return (

        <span
            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${color}`}
        >
            {label}
        </span>

    );

}


export default function InventoryTable({
    inventory,
    onAdjust,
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

                    {inventory.length === 0 ? (

                        <tr>

                            <td
                                colSpan={COLUMNS.length}
                                className="px-4 py-12 text-center text-gray-500"
                            >
                                No inventory products found.
                            </td>

                        </tr>

                    ) : (

                        inventory.map((item) => (

                            <tr
                                key={item.product_id}
                                className="hover:bg-gray-50"
                            >

                                <td className="px-4 py-4 font-mono text-xs text-gray-600">
                                    {item.sku}
                                </td>

                                <td className="px-4 py-4 font-medium text-gray-900">
                                    {item.name}
                                </td>

                                <td className="px-4 py-4 text-gray-600">
                                    {item.unit}
                                </td>

                                <td className="px-4 py-4 font-semibold">
                                    {item.available_stock}
                                </td>

                                <td className="px-4 py-4 text-gray-600">
                                    {item.min_stock}
                                </td>

                                <td className="px-4 py-4">
                                    {formatCurrency(item.purchase_cost)}
                                </td>

                                <td className="px-4 py-4">
                                    {formatCurrency(item.selling_price)}
                                </td>

                                <td className="px-4 py-4 font-medium">
                                    {formatCurrency(item.stock_value)}
                                </td>

                                <td className="px-4 py-4">

                                    <StockStatus
                                        stock={Number(item.available_stock)}
                                        minStock={Number(item.min_stock)}
                                    />

                                </td>

                                <td className="px-4 py-4">

                                    <button
                                        type="button"
                                        onClick={() => onAdjust(item)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-blue-600 hover:text-blue-800"
                                    >

                                        <SlidersHorizontal size={15} />

                                        Adjust

                                    </button>

                                </td>

                            </tr>

                        ))

                    )}

                </tbody>

            </table>

        </div>

    );

}