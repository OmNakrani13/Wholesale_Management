import { Eye, Pencil, Power, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const COLUMNS = [
    "Vendor ID",
    "Vendor Name",
    "Contact Person",
    "Phone Number",
    "Email",
    "Total Products",
    "Status",
    "Actions",
];

export default function VendorTable({
    vendors,
    onAction,
}) {
    const navigate = useNavigate();
    return (
        <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

                {/* Table Header */}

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

                {/* Table Body */}

                <tbody className="divide-y divide-gray-100">

                    {vendors.length === 0 ? (

                        <tr>
                            <td
                                colSpan={COLUMNS.length}
                                className="px-4 py-12 text-center text-gray-500"
                            >
                                No vendors found.
                            </td>
                        </tr>

                    ) : (

                        vendors.map((vendor) => {

                            const isActive =
                                vendor.status === "Active";

                            return (

                                <tr
                                    key={vendor.id}
                                    className="hover:bg-gray-50"
                                >

                                    {/* Vendor ID */}

                                    <td className="px-4 py-4 font-mono text-xs text-gray-600">
                                        V-{vendor.id}
                                    </td>

                                    {/* Vendor Name */}

                                    <td className="px-4 py-4 font-medium text-gray-900">
                                        {vendor.vendor_name}
                                    </td>

                                    {/* Contact Person */}

                                    <td className="px-4 py-4 text-gray-600">
                                        {vendor.contact_person}
                                    </td>

                                    {/* Phone */}

                                    <td className="px-4 py-4 text-gray-600">
                                        {vendor.phone}
                                    </td>

                                    {/* Email */}

                                    <td className="px-4 py-4 text-gray-600">
                                        {vendor.email}
                                    </td>

                                    {/* Total Products */}

                                    <td className="px-4 py-4 font-medium">
                                        {vendor.total_products ?? 0}
                                    </td>

                                    {/* Status */}

                                    <td className="px-4 py-4">
                                        <span
                                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                                isActive
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-gray-100 text-gray-600"
                                            }`}
                                        >
                                            {vendor.status}
                                        </span>
                                    </td>

                                    {/* Actions */}

                                    <td className="px-4 py-4">

                                        <div className="flex items-center gap-2">

                                            {/* View Details */}

                                            <button
                                                type="button"
                                                title="View Details"
                                                aria-label="View vendor details"
                                                onClick={() =>
                                                    onAction("view", vendor)
                                                }
                                                className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                            >
                                                <Eye size={16} />
                                            </button>

                                            {/* Edit Vendor */}

                                            <button
                                                type="button"
                                                title="Edit Vendor"
                                                aria-label="Edit vendor"
                                                onClick={() =>
                                                    onAction("edit", vendor)
                                                }
                                                className="cursor-pointer rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            {/* Activate / Deactivate */}

                                            <button
                                                type="button"
                                                title={
                                                    isActive
                                                        ? "Deactivate Vendor"
                                                        : "Activate Vendor"
                                                }
                                                aria-label={
                                                    isActive
                                                        ? "Deactivate vendor"
                                                        : "Activate vendor"
                                                }
                                                onClick={() =>
                                                    onAction(
                                                        isActive
                                                            ? "deactivate"
                                                            : "activate",
                                                        vendor
                                                    )
                                                }
                                                className={`cursor-pointer rounded-md p-1.5 transition-colors ${
                                                    isActive
                                                        ? "text-red-600 hover:bg-red-50 hover:text-red-800"
                                                        : "text-green-600 hover:bg-green-50 hover:text-green-800"
                                                }`}
                                            >
                                                <Power size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                title="View Details"
                                                aria-label="View vendor details"
                                                onClick={() =>
                                                    navigate(`/vendors/${vendor.id}`)
                                                }
                                                className="cursor-pointer rounded-md pl-5 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-800"
                                            >
                                                <ArrowRight size={16} />
                                            </button>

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