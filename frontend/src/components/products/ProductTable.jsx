import { formatCurrency } from "../../utils/format";

const COLUMNS = [
    { label: "Product ID" },
    { label: "SKU" },
    { label: "Product Name" },
    { label: "Category" },
    { label: "Unit" },
    { label: "Purchase Price", right: true },
    { label: "Selling Price", right: true },
    { label: "MRP", right: true },
    { label: "GST Rate", right: true },
    { label: "Status" },
    { label: "Actions" },
];

const thClass =
    "whitespace-nowrap px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";

const tdClass =
    "whitespace-nowrap px-4 py-3.5 text-sm text-gray-700";

const actionClass =
    "cursor-pointer text-sm font-medium hover:underline";

// Only renders rows, the page handles actions via onAction
export default function ProductTable({ products, emptyMessage, onAction }) {
    return (
        <div className="overflow-x-auto">

            <table className="w-full">

                <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                        {COLUMNS.map(({ label, right }) => (
                            <th
                                key={label}
                                className={`${thClass} ${right ? "text-right" : ""}`}
                            >
                                {label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">

                    {products.map((product) => {

                        const active = product.status === "Active";

                        return (
                            <tr
                                key={product.id}
                                className="transition-colors hover:bg-gray-50"
                            >
                                <td className={`${tdClass} font-mono`}>{product.id}</td>
                                <td className={`${tdClass} font-mono`}>{product.sku}</td>
                                <td className={`${tdClass} font-medium text-gray-900`}>{product.name}</td>
                                <td className={tdClass}>{product.category || "—"}</td>
                                <td className={tdClass}>{product.unit}</td>
                                <td className={`${tdClass} text-right`}>{formatCurrency(product.purchase_price)}</td>
                                <td className={`${tdClass} text-right`}>{formatCurrency(product.selling_price)}</td>
                                <td className={`${tdClass} text-right`}>{formatCurrency(product.mrp)}</td>
                                <td className={`${tdClass} text-right`}>{product.gst_rate}%</td>

                                <td className={tdClass}>
                                    <span
                                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                            active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {product.status}
                                    </span>
                                </td>

                                <td className={tdClass}>
                                    <div className="flex items-center gap-3">

                                        <button
                                            type="button"
                                            onClick={() => onAction("view", product)}
                                            className={`${actionClass} text-blue-600`}
                                        >
                                            View
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onAction("edit", product)}
                                            className={`${actionClass} text-blue-600`}
                                        >
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onAction(active ? "deactivate" : "activate", product)
                                            }
                                            className={`${actionClass} ${
                                                active ? "text-red-600" : "text-green-600"
                                            }`}
                                        >
                                            {active ? "Deactivate" : "Activate"}
                                        </button>

                                    </div>
                                </td>
                            </tr>
                        );
                    })}

                    {products.length === 0 && (
                        <tr>
                            <td
                                colSpan={COLUMNS.length}
                                className="px-6 py-16 text-center text-sm text-gray-500"
                            >
                                {emptyMessage}
                            </td>
                        </tr>
                    )}

                </tbody>

            </table>

        </div>
    );
}
