import { Pencil, Trash2 } from "lucide-react";

import { formatCurrency } from "../../utils/format";


const COLUMNS = [
    "SKU",
    "Product Name",
    "Purchase Price",
    "Unit",
    "Actions",
];


export default function VendorInventoryTable({
    products,
    onAction,
}) {
    return (

        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="border-b border-gray-200 bg-gray-50">

                    <tr>
                        {COLUMNS.map((column) => (

                            <th
                                key={column}
                                className={`px-4 py-3 font-semibold text-gray-600 ${
                                    column === "Purchase Price"
                                        ? "text-right"
                                        : ""
                                }`}
                            >
                                {column}
                            </th>

                        ))}
                    </tr>

                </thead>


                <tbody className="divide-y divide-gray-100">

                    {products.length === 0 ? (

                        <tr>
                            <td
                                colSpan={COLUMNS.length}
                                className="px-4 py-12 text-center text-gray-500"
                            >
                                No products assigned to this vendor.
                            </td>
                        </tr>

                    ) : (

                        products.map((item) => (

                            <tr
                                key={item.id}
                                className="hover:bg-gray-50"
                            >

                                {/* SKU */}

                                <td className="px-4 py-4 font-mono text-xs text-gray-600">
                                    {item.product.sku}
                                </td>


                                {/* Product Name */}

                                <td className="px-4 py-4 font-medium text-gray-900">
                                    {item.product.name}
                                </td>


                                {/* Purchase Price */}

                                <td className="px-4 py-4 text-right font-medium">
                                    {formatCurrency(
                                        Number(item.purchase_price)
                                    )}
                                </td>


                                {/* Unit */}

                                <td className="px-4 py-4 text-gray-600">
                                    {item.product.unit}
                                </td>


                                {/* Actions */}

                                <td className="px-4 py-4">

                                    <div className="flex items-center gap-2">

                                        <button
                                            type="button"
                                            title="Edit Purchase Price"
                                            aria-label="Edit purchase price"
                                            onClick={() =>
                                                onAction("edit", item)
                                            }
                                            className="cursor-pointer rounded-md p-1.5 text-blue-600 hover:bg-blue-50 hover:text-blue-800"
                                        >
                                            <Pencil size={16} />
                                        </button>


                                        <button
                                            type="button"
                                            title="Remove Product"
                                            aria-label="Remove vendor product"
                                            onClick={() =>
                                                onAction("remove", item)
                                            }
                                            className="cursor-pointer rounded-md p-1.5 text-red-600 hover:bg-red-50 hover:text-red-800"
                                        >
                                            <Trash2 size={16} />
                                        </button>

                                    </div>

                                </td>

                            </tr>

                        ))

                    )}

                </tbody>

            </table>

        </div>

    );
}