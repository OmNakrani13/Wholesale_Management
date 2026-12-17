const COLUMNS = [
    "Date",
    "Product",
    "Movement Type",
    "Quantity",
    "Reference Order",
    "Remaining Stock",
    "Reason",
];


export default function StockMovementTable({
    movements,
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

                    {movements.length === 0 ? (

                        <tr>

                            <td
                                colSpan={COLUMNS.length}
                                className="py-12 text-center text-gray-500"
                            >
                                No stock movements found.
                            </td>

                        </tr>

                    ) : (

                        movements.map((movement) => {

                            const isIn =
                                movement.movement_type === "IN";

                            return (

                                <tr
                                    key={movement.id}
                                    className="hover:bg-gray-50"
                                >

                                    <td className="px-4 py-4 text-gray-600">

                                        {new Date(
                                            movement.created_at
                                        ).toLocaleDateString("en-IN", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                        })}

                                    </td>

                                    <td className="px-4 py-4 font-medium text-gray-900">
                                        {movement.product_name}
                                    </td>

                                    <td className="px-4 py-4">

                                        <span
                                            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                                                isIn
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}
                                        >
                                            {movement.movement_type}
                                        </span>

                                    </td>

                                    <td
                                        className={`px-4 py-4 font-semibold ${
                                            isIn
                                                ? "text-green-600"
                                                : "text-red-600"
                                        }`}
                                    >
                                        {isIn ? "+" : "-"}
                                        {movement.quantity}
                                    </td>

                                    <td className="px-4 py-4 font-mono text-xs text-blue-600">
                                        {movement.reference || "—"}
                                    </td>

                                    <td className="px-4 py-4 font-medium">
                                        {movement.remaining_stock}
                                    </td>

                                    <td className="px-4 py-4 text-gray-600">
                                        {movement.reason || "—"}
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