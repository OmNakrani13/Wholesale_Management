import {
    Package,
    Layers,
    AlertTriangle,
    Ban,
    IndianRupee,
} from "lucide-react";

import { formatCurrency } from "../../utils/format";


export default function InventoryStats({ summary }) {

    const stats = [
        {
            label: "Total Products",
            value: summary.total_products,
            icon: Package,
            color: "bg-blue-100 text-blue-600",
        },
        {
            label: "Total Stock Units",
            value: summary.total_stock_units,
            icon: Layers,
            color: "bg-teal-100 text-teal-600",
        },
        {
            label: "Low Stock Products",
            value: summary.low_stock_products,
            icon: AlertTriangle,
            color: "bg-amber-100 text-amber-600",
        },
        {
            label: "Out of Stock Products",
            value: summary.out_of_stock_products,
            icon: Ban,
            color: "bg-red-100 text-red-600",
        },
        {
            label: "Total Inventory Value",
            value: formatCurrency(
                summary.total_inventory_value
            ),
            icon: IndianRupee,
            color: "bg-green-100 text-green-600",
        },
    ];

    return (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

            {stats.map((stat) => {

                const Icon = stat.icon;

                return (

                    <div
                        key={stat.label}
                        className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                    >

                        <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${stat.color}`}
                        >
                            <Icon size={22} />
                        </div>

                        <div>

                            <p className="text-xs font-medium text-gray-500">
                                {stat.label}
                            </p>

                            <p className="mt-1 text-lg font-bold text-gray-900">
                                {stat.value}
                            </p>

                        </div>

                    </div>

                );

            })}

        </div>

    );

}