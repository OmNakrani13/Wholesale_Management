import { Eye, Pencil } from "lucide-react";

import { formatCurrency } from "../../utils/format";


const COLUMNS = [
    "Store ID",
    "Store Name",
    "Owner Name",
    "Phone Number",
    "Email",
    "Total Orders",
    "Total Sales",
    "Actions",
];


export default function StoreTable({
    stores,
    onAction,
}) {

    return (

        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                {/* Table Header */}

                <thead className="border-b border-gray-200 bg-gray-50">

                    <tr>

                        {COLUMNS.map((column) => (

                            <th
                                key={column}
                                className={`px-4 py-3 font-semibold text-gray-600 ${
                                    ["Total Orders", "Total Sales"].includes(column)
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

                    {stores.length === 0 ? (

                        <tr>

                            <td
                                colSpan={COLUMNS.length}
                                className="px-4 py-12 text-center text-gray-500"
                            >

                                No stores found.

                            </td>

                        </tr>

                    ) : (

                        stores.map((store) => (

                            <tr
                                key={store.id}
                                className="hover:bg-gray-50"
                            >

                                {/* Store ID */}

                                <td className="px-4 py-4 font-mono text-xs text-gray-600">

                                    ST-{store.id}

                                </td>


                                {/* Store Name */}

                                <td className="px-4 py-4 font-medium text-gray-900">

                                    {store.store_name}

                                </td>


                                {/* Owner Name */}

                                <td className="px-4 py-4 text-gray-600">

                                    {store.owner_name}

                                </td>


                                {/* Phone Number */}

                                <td className="px-4 py-4 text-gray-600">

                                    {store.phone}

                                </td>


                                {/* Email */}

                                <td className="px-4 py-4 text-gray-600">

                                    {store.email}

                                </td>


                                {/* Total Orders */}

                                <td className="px-4 py-4 text-right font-medium">

                                    {store.total_orders ?? 0}

                                </td>


                                {/* Total Sales */}

                                <td className="px-4 py-4 text-right font-medium">

                                    {formatCurrency(
                                        Number(store.total_sales ?? 0)
                                    )}

                                </td>


                                {/* Actions */}

                                <td className="px-4 py-4">

                                    <div className="flex items-center gap-2">

                                        {/* View Details */}

                                        <button
                                            type="button"
                                            title="View Store Details"
                                            aria-label="View store details"
                                            onClick={() =>
                                                onAction("view", store)
                                            }
                                            className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                        >

                                            <Eye size={16} />

                                        </button>


                                        {/* Edit Store */}

                                        <button
                                            type="button"
                                            title="Edit Store"
                                            aria-label="Edit store"
                                            onClick={() =>
                                                onAction("edit", store)
                                            }
                                            className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                        >

                                            <Pencil size={16} />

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