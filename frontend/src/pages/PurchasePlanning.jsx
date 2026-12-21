import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    TriangleAlert,
    TrendingDown,
    ClipboardList,
    Truck,
    IndianRupee,
    Info,
    RefreshCw,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import { getPurchasePlan } from "../services/purchasePlanning.service";

import { formatCurrency } from "../utils/format";

import { formatNumber } from "../utils/report.utils";


// ========================================
// Constants
// ========================================

const TH =
    "px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";

const TH_RIGHT = `${TH} text-right`;

const TD = "px-5 py-3.5 text-sm text-gray-700";

const TD_RIGHT = `${TD} text-right`;

const LINK = "whitespace-nowrap font-medium text-blue-600 hover:underline";

const STOCK_BADGE_CLASSES = {
    "Out of Stock": "bg-red-100 text-red-700",
    "Low Stock": "bg-amber-100 text-amber-700",
};


// ========================================
// Links: SO-1, SO-2
// ========================================

function OrderLinks({ orders, path, field }) {

    return orders.map((order, index) => (

        <span key={order.id}>

            {index > 0 && ", "}

            <Link
                to={`${path}/${order.id}`}
                className={LINK}
            >
                {order[field]}
            </Link>

        </span>

    ));

}


// ========================================
// Why a Purchase Order Is Suggested
// "store orders SO-1, SO-2 and min stock"
// ========================================

function PlanReason({ group }) {

    const hasOrders = group.store_orders.length > 0;

    if (!hasOrders && !group.restock) return null;

    return (

        <p className="mt-1 text-sm text-gray-500">

            For{" "}

            {hasOrders && (
                <>
                    store orders{" "}
                    <OrderLinks
                        orders={group.store_orders}
                        path="/store-orders"
                        field="so_number"
                    />
                </>
            )}

            {hasOrders && group.restock && " and "}

            {group.restock && "min stock"}

        </p>

    );

}


// ========================================
// Purchase Planning Page
// ========================================

export default function PurchasePlanning() {

    const navigate = useNavigate();

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [plan, setPlan] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);


    // ========================================
    // Fetch Purchase Plan
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchPlan = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getPurchasePlan(controller.signal);

                if (controller.signal.aborted) return;

                if (!Array.isArray(result?.plan?.rows)) {
                    throw new Error("Invalid purchase plan response");
                }

                setPlan(result.plan);

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch purchase plan"
                );

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchPlan();

        return () => controller.abort();

    }, [authLoading, refreshKey]);


    // ========================================
    // Totals
    // ========================================

    const rows = plan?.rows ?? [];

    const groups = plan?.groups ?? [];

    const noVendor = plan?.no_vendor ?? [];

    const statistics = [
        {
            label: "Products Short",
            value: formatNumber(rows.length),
            icon: TriangleAlert,
            color: "bg-red-50 text-red-600",
        },
        {
            label: "Below Min Stock",
            value: formatNumber(rows.filter((row) => row.low).length),
            icon: TrendingDown,
            color: "bg-amber-50 text-amber-600",
        },
        {
            label: "Units to Order",
            value: formatNumber(
                groups.reduce((total, group) => total + group.quantity, 0)
            ),
            icon: ClipboardList,
            color: "bg-amber-50 text-amber-600",
        },
        {
            label: "Already on Order",
            value: formatNumber(
                rows.reduce(
                    (total, row) => total + Math.min(row.on_order, row.shortage),
                    0
                )
            ),
            icon: Truck,
            color: "bg-blue-50 text-blue-600",
        },
        {
            label: "Estimated Purchase Cost",
            value: formatCurrency(
                groups.reduce((total, group) => total + group.cost, 0)
            ),
            icon: IndianRupee,
            color: "bg-green-50 text-green-600",
        },
    ];

    const isLoading = loading || authLoading;


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">
                    Purchase Planning
                </h1>

                <button
                    type="button"
                    onClick={() => setRefreshKey((previous) => previous + 1)}
                    disabled={isLoading}
                    title="Refresh Purchase Plan"
                    aria-label="Refresh purchase plan"
                    className="cursor-pointer rounded-lg border border-gray-300 bg-white p-2.5 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={17}
                        className={isLoading ? "animate-spin" : ""}
                    />
                </button>

            </div>


            {serverError && (
                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >
                    {serverError}
                </div>
            )}


            {/* Statistics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                        >
                            <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
                            >
                                <Icon size={24} />
                            </div>

                            <div className="min-w-0">

                                <p className="text-sm font-medium text-gray-500">
                                    {stat.label}
                                </p>

                                <p className="mt-1 break-words text-xl font-bold text-gray-900">
                                    {isLoading && !plan ? "—" : stat.value}
                                </p>

                            </div>
                        </div>
                    );
                })}

            </div>


            {/* How the Plan Is Made */}
            <div
                role="note"
                className="flex gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800"
            >
                <Info
                    size={18}
                    className="mt-0.5 shrink-0"
                />

                <p>
                    Open store orders (Pending and Partially Delivered) and each
                    product&apos;s min stock are compared with stock and with purchase
                    orders still to arrive.{" "}
                    <strong>
                        To Order = Needed + Min Stock − In Stock − On Order
                    </strong>
                    , bought from the vendor with the lowest purchase price.
                </p>
            </div>


            {isLoading && !plan ? (

                <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
                    Loading purchase plan...
                </div>

            ) : plan && (

                <>

                    {/* Suggested Purchase Orders */}
                    <section className="space-y-4">

                        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Suggested Purchase Orders
                        </h2>


                        {noVendor.length > 0 && (
                            <div
                                role="alert"
                                className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                            >
                                <TriangleAlert
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                />

                                <p>
                                    No vendor supplies{" "}

                                    {noVendor.map((row, index) => (
                                        <span key={row.product_id}>
                                            {index > 0 && ", "}
                                            <strong>{row.name}</strong>
                                            {` (${formatNumber(row.to_order)} to order)`}
                                        </span>
                                    ))}

                                    . Add it to a vendor on the Vendors page to order it.
                                </p>
                            </div>
                        )}


                        {groups.length === 0 && (
                            <div
                                role="status"
                                className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                            >
                                Nothing to order. Stock and the purchase orders already
                                placed cover every open store order and every
                                product&apos;s min stock.
                            </div>
                        )}


                        {groups.map((group) => (

                            <section
                                key={group.vendor.id}
                                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                            >

                                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">

                                    <div className="min-w-0">

                                        <h3 className="font-semibold text-gray-900">
                                            {group.vendor.vendor_name}
                                        </h3>

                                        <PlanReason group={group} />

                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            navigate(
                                                `/purchase-orders/create?vendor=${group.vendor.id}&from=planning`
                                            )
                                        }
                                        className="cursor-pointer rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                                    >
                                        Create Purchase Order
                                    </button>

                                </div>

                                <div className="overflow-x-auto">

                                    <table className="w-full whitespace-nowrap">

                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className={TH}>Product Name</th>
                                                <th className={TH}>SKU</th>
                                                <th className={TH_RIGHT}>Needed</th>
                                                <th className={TH_RIGHT}>Min Stock</th>
                                                <th className={TH_RIGHT}>In Stock</th>
                                                <th className={TH_RIGHT}>On Order</th>
                                                <th className={TH_RIGHT}>To Order</th>
                                                <th className={TH_RIGHT}>Purchase Price</th>
                                                <th className={TH_RIGHT}>Line Total</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">

                                            {group.rows.map((row) => (
                                                <tr
                                                    key={row.product_id}
                                                    className="hover:bg-gray-50"
                                                >
                                                    <td className={TD}>{row.name}</td>
                                                    <td className={`${TD} font-mono`}>{row.sku}</td>
                                                    <td className={TD_RIGHT}>{formatNumber(row.needed)}</td>
                                                    <td className={TD_RIGHT}>{formatNumber(row.min_stock)}</td>
                                                    <td className={TD_RIGHT}>{formatNumber(row.stock)}</td>
                                                    <td className={TD_RIGHT}>{formatNumber(row.on_order)}</td>
                                                    <td className={`${TD_RIGHT} font-semibold text-gray-900`}>
                                                        {formatNumber(row.to_order)}
                                                    </td>
                                                    <td className={TD_RIGHT}>{formatCurrency(row.price)}</td>
                                                    <td className={TD_RIGHT}>
                                                        {formatCurrency(row.to_order * row.price)}
                                                    </td>
                                                </tr>
                                            ))}

                                        </tbody>

                                        <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold text-gray-900">
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className={`${TD} font-semibold text-gray-900`}
                                                >
                                                    Total
                                                </td>
                                                <td className={`${TD_RIGHT} font-semibold text-gray-900`}>
                                                    {formatNumber(group.quantity)}
                                                </td>
                                                <td className={TD} />
                                                <td className={`${TD_RIGHT} font-semibold text-gray-900`}>
                                                    {formatCurrency(group.cost)}
                                                </td>
                                            </tr>
                                        </tfoot>

                                    </table>

                                </div>

                            </section>

                        ))}

                    </section>


                    {/* Shortage by Product */}
                    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                        <div className="border-b border-gray-100 px-5 py-4">
                            <h2 className="font-semibold text-gray-900">
                                Shortage by Product
                            </h2>
                        </div>

                        <div className="overflow-x-auto">

                            <table className="w-full whitespace-nowrap">

                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className={TH}>Product Name</th>
                                        <th className={TH}>Store Orders</th>
                                        <th className={TH_RIGHT}>Needed</th>
                                        <th className={TH_RIGHT}>Min Stock</th>
                                        <th className={TH_RIGHT}>In Stock</th>
                                        <th className={TH_RIGHT}>Shortage</th>
                                        <th className={TH}>On Order</th>
                                        <th className={TH_RIGHT}>To Order</th>
                                        <th className={TH}>Vendor</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">

                                    {rows.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={9}
                                                className={`${TD} text-center text-gray-500`}
                                            >
                                                No shortages. Stock covers every open store
                                                order and every product&apos;s min stock.
                                            </td>
                                        </tr>
                                    )}

                                    {rows.map((row) => (
                                        <tr
                                            key={row.product_id}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className={TD}>

                                                {row.name}

                                                {row.low && (
                                                    <span
                                                        className={`ml-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${STOCK_BADGE_CLASSES[row.stock_status] || "bg-amber-100 text-amber-700"}`}
                                                    >
                                                        {row.stock_status}
                                                    </span>
                                                )}

                                            </td>

                                            <td className={TD}>
                                                {row.store_orders.length > 0 ? (
                                                    <OrderLinks
                                                        orders={row.store_orders}
                                                        path="/store-orders"
                                                        field="so_number"
                                                    />
                                                ) : "—"}
                                            </td>

                                            <td className={TD_RIGHT}>{formatNumber(row.needed)}</td>

                                            <td className={TD_RIGHT}>{formatNumber(row.min_stock)}</td>

                                            <td className={TD_RIGHT}>{formatNumber(row.stock)}</td>

                                            <td className={`${TD_RIGHT} font-medium text-red-600`}>
                                                {formatNumber(row.shortage)}
                                            </td>

                                            <td className={TD}>
                                                {row.purchase_orders.length > 0 ? (
                                                    <>
                                                        {formatNumber(row.on_order)} ·{" "}
                                                        <OrderLinks
                                                            orders={row.purchase_orders}
                                                            path="/purchase-orders"
                                                            field="po_number"
                                                        />
                                                    </>
                                                ) : "—"}
                                            </td>

                                            <td className={TD_RIGHT}>
                                                {row.to_order > 0 ? (
                                                    <span className="font-semibold text-gray-900">
                                                        {formatNumber(row.to_order)}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                                                        Covered
                                                    </span>
                                                )}
                                            </td>

                                            <td className={TD}>
                                                {row.vendor ? (
                                                    <Link
                                                        to={`/vendors/${row.vendor.id}`}
                                                        className={LINK}
                                                    >
                                                        {row.vendor.vendor_name}
                                                    </Link>
                                                ) : (
                                                    <span className="font-medium text-red-600">
                                                        No vendor
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}

                                </tbody>

                            </table>

                        </div>

                    </section>

                </>

            )}

        </div>

    );

}
