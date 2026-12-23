import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";

import { EMPTY_ITEM } from "../../utils/purchaseOrder.utils";


// ========================================
// Constants
// ========================================

const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const READONLY_CLASS =
    "w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-right text-sm text-gray-600 outline-none";

const COLUMNS = [
    "Select Product",
    "Quantity",
    "GST (%)",
    "MRP (₹)",
    "Purchase Price (₹)",
    "Line Total (₹)",
    "Remove Item",
];


// ========================================
// Purchase Order Items
// ========================================

export default function PurchaseOrderItems({

    fields,
    items = [],
    register,
    append,
    remove,
    errors = {},
    products = [],
    loading = false,
    disabled = false,

}) {

    const [productSearch, setProductSearch] = useState("");

    const formatCurrency = (val) =>
        `₹${Number(val || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    const totals = items.reduce(
        (acc, item) => {
            const product = products.find(
                (p) => String(p.id) === String(item?.product_id)
            );
            const qty = Number(item?.quantity || 0);
            const price = Number(product?.purchase_price || 0);
            const gstRate = Number(product?.gst_rate || 0);
            const base = qty * price;
            const gst = (base * gstRate) / 100;
            return {
                subtotal: acc.subtotal + base,
                gst: acc.gst + gst,
                grandTotal: acc.grandTotal + base + gst,
            };
        },
        { subtotal: 0, gst: 0, grandTotal: 0 }
    );

    const normalizedSearch = productSearch.trim().toLowerCase();

    return (

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* ========================================
                Card Header
            ======================================== */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">
                    Products
                </h2>

                <div className="relative w-full sm:w-72">
                    <Search
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Search product by name or SKU..."
                        className="w-full rounded-lg border border-gray-300 bg-white py-1.5 pl-9 pr-3 text-sm outline-none focus:border-blue-600"
                    />
                </div>

            </div>


            {/* ========================================
                Product Table
            ======================================== */}

            <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                    {/* Table Header */}

                    <thead className="border-b border-gray-200 bg-gray-50">

                        <tr>

                            {COLUMNS.map((column, index) => (

                                <th
                                    key={column}
                                    className={`whitespace-nowrap px-4 py-3 font-semibold text-gray-600 ${
                                        index === 0
                                            ? "text-left"
                                            : index === 6
                                                ? "text-center"
                                                : "text-right"
                                    }`}
                                >

                                    {column}

                                </th>

                            ))}

                        </tr>

                    </thead>


                    {/* ========================================
                        Table Body
                    ======================================== */}

                    <tbody className="divide-y divide-gray-100">

                        {loading ? (

                            <tr>

                                <td
                                    colSpan={COLUMNS.length}
                                    className="p-10 text-center text-gray-500"
                                >

                                    Loading products...

                                </td>

                            </tr>

                        ) : products.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={COLUMNS.length}
                                    className="p-10 text-center text-gray-500"
                                >

                                    No active products found.

                                </td>

                            </tr>

                        ) : fields.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={COLUMNS.length}
                                    className="p-10 text-center text-gray-500"
                                >

                                    No products added.

                                </td>

                            </tr>

                        ) : (

                            fields.map((field, index) => {

                                const itemErrors =
                                    errors.items?.[index];


                                // ========================================
                                // Find Selected Product
                                // ========================================

                                const selectedProduct = products.find(
                                    (product) =>
                                        String(product.id) ===
                                        String(items[index]?.product_id)
                                );


                                return (

                                    <tr
                                        key={field.id}
                                        className="align-top"
                                    >

                                        {/* ========================================
                                            Product Selection
                                        ======================================== */}

                                        <td className="min-w-[260px] px-4 py-4">

                                            <select
                                                {...register(
                                                    `items.${index}.product_id`
                                                )}
                                                aria-label={`Product ${index + 1}`}
                                                disabled={disabled}
                                                className={INPUT_CLASS}
                                            >

                                                <option value="">

                                                    Select a product...

                                                </option>


                                                {products
                                                    .filter((product) => {
                                                        if (!normalizedSearch) return true;
                                                        if (String(product.id) === String(items[index]?.product_id)) {
                                                            return true;
                                                        }
                                                        return (
                                                            product.name?.toLowerCase().includes(normalizedSearch) ||
                                                            product.sku?.toLowerCase().includes(normalizedSearch)
                                                        );
                                                    })
                                                    .map((product) => {

                                                    const alreadySelected =
                                                        items.some(

                                                            (other, otherIndex) =>

                                                                otherIndex !== index &&

                                                                String(other.product_id) ===
                                                                String(product.id)

                                                        );


                                                    return (

                                                        <option
                                                            key={product.id}
                                                            value={String(product.id)}
                                                            disabled={alreadySelected}
                                                        >

                                                            {product.name}
                                                            {" — "}
                                                            {product.sku}

                                                        </option>

                                                    );

                                                })}

                                            </select>


                                            {itemErrors?.product_id && (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.product_id.message}

                                                </p>

                                            )}

                                        </td>


                                        {/* ========================================
                                            Quantity
                                        ======================================== */}

                                        <td className="w-40 min-w-[130px] px-4 py-4">

                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                aria-label={`Quantity ${index + 1}`}
                                                disabled={disabled}
                                                {...register(
                                                    `items.${index}.quantity`
                                                )}
                                                className={`${INPUT_CLASS} text-right`}
                                            />


                                            {itemErrors?.quantity && (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.quantity.message}

                                                </p>

                                            )}

                                        </td>


                                        {/* ========================================
                                            GST - Read Only
                                        ======================================== */}

                                        <td className="w-28 min-w-[100px] px-4 py-4">

                                            <input
                                                type="text"
                                                aria-label={`GST ${index + 1}`}
                                                value={
                                                    selectedProduct?.gst_rate ?? ""
                                                }
                                                placeholder="—"
                                                readOnly
                                                className={READONLY_CLASS}
                                            />

                                        </td>


                                        {/* ========================================
                                            MRP - Read Only
                                        ======================================== */}

                                        <td className="w-40 min-w-[130px] px-4 py-4">

                                            <input
                                                type="text"
                                                aria-label={`MRP ${index + 1}`}
                                                value={
                                                    selectedProduct?.mrp ?? ""
                                                }
                                                placeholder="—"
                                                readOnly
                                                className={READONLY_CLASS}
                                            />

                                        </td>


                                        {/* ========================================
                                            Purchase Price - Read Only
                                        ======================================== */}

                                        <td className="w-40 min-w-[150px] px-4 py-4">

                                            <input
                                                type="text"
                                                aria-label={`Purchase Price ${index + 1}`}
                                                value={
                                                    selectedProduct?.purchase_price ?? ""
                                                }
                                                placeholder="—"
                                                readOnly
                                                disabled
                                                className={READONLY_CLASS}
                                            />

                                        </td>


                                        {/* ========================================
                                            Line Total (Subtotal)
                                        ======================================== */}

                                        <td className="w-40 min-w-[140px] px-4 py-4 text-right font-medium text-gray-900">
                                            {(() => {
                                                const qty = Number(items[index]?.quantity || 0);
                                                const price = Number(selectedProduct?.purchase_price || 0);
                                                const lineTotal = qty * price;
                                                return selectedProduct ? formatCurrency(lineTotal) : "—";
                                            })()}
                                        </td>


                                        {/* ========================================
                                            Remove Product
                                        ======================================== */}

                                        <td className="px-4 py-4 text-center">

                                            <button
                                                type="button"
                                                title="Remove item"
                                                aria-label={`Remove item ${index + 1}`}
                                                disabled={disabled}
                                                onClick={() => remove(index)}
                                                className="cursor-pointer rounded-md p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                            >

                                                <Trash2 size={17} />

                                            </button>

                                        </td>

                                    </tr>

                                );

                            })

                        )}

                    </tbody>

                </table>

            </div>

            {/* Totals Summary */}
            <div className="flex flex-col items-end gap-1.5 border-t border-gray-200 bg-gray-50 px-5 py-4 text-sm">
                <div className="flex w-full max-w-xs justify-between text-base font-semibold text-gray-900">
                    <span>Total (Subtotal)</span>
                    <span>{formatCurrency(totals.subtotal)}</span>
                </div>
            </div>


            {/* ========================================
                Add Product Button
            ======================================== */}

            <div className="border-t border-gray-200 px-4 py-4">

                <button
                    type="button"
                    disabled={
                        disabled ||
                        loading ||
                        products.length === 0 ||
                        fields.length >= products.length
                    }
                    onClick={() => append({ ...EMPTY_ITEM })}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <Plus size={16} />

                    Add Product

                </button>


                {/* Items Validation Error */}

                {(errors.items?.root?.message ||
                    errors.items?.message) && (

                    <p className="mt-2 text-sm text-red-600">

                        {errors.items?.root?.message ||
                            errors.items?.message}

                    </p>

                )}

            </div>

        </section>

    );

}