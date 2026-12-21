import { Plus, Trash2 } from "lucide-react";

import { formatCurrency } from "../../utils/format";

import {
    EMPTY_STORE_ITEM,
    lineAmount,
} from "../../utils/storeOrder.utils";


const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const COLUMNS = [

    "Select Product",
    "Available Wholesaler Stock",
    "Ordered Quantity",
    "Selling Price",
    "Discount (%)",
    "Line Total",
    "Remove Item",

];

const RIGHT_ALIGNED = [1, 2, 3, 4, 5];


// Product lines of a store order. The selling price comes from the
// product master and cannot be changed; a discount % can be given per line.
export default function StoreOrderItems({

    fields,

    items,

    register,

    append,

    remove,

    errors,

    products,

    priceOf,

    loading,

    disabled,

}) {

    return (

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            <div className="border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">

                    Products

                </h2>

            </div>


            <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                    <thead className="border-b border-gray-200 bg-gray-50">

                        <tr>

                            {COLUMNS.map((column, index) => (

                                <th
                                    key={column}
                                    className={`whitespace-nowrap px-4 py-3 font-semibold text-gray-600 ${
                                        RIGHT_ALIGNED.includes(index) ? "text-right" : ""
                                    }`}
                                >

                                    {column}

                                </th>

                            ))}

                        </tr>

                    </thead>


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

                        ) : (

                            fields.map((field, index) => {

                                const item = items[index] || {};

                                const itemErrors = errors.items?.[index];

                                const product = products.find(
                                    (p) => String(p.id) === String(item.product_id)
                                );

                                const price = item.product_id
                                    ? priceOf(item.product_id)
                                    : null;

                                const exceedsStock =
                                    product &&
                                    Number(item.quantity) > product.available_stock;

                                return (

                                    <tr key={field.id} className="align-top">

                                        {/* Product */}

                                        <td className="min-w-[280px] px-4 py-4">

                                            <select
                                                aria-label={`Product ${index + 1}`}
                                                disabled={disabled}
                                                {...register(`items.${index}.product_id`)}
                                                className={INPUT_CLASS}
                                            >

                                                <option value="">

                                                    Select a product...

                                                </option>

                                                {products.map((p) => (

                                                    <option
                                                        key={p.id}
                                                        value={String(p.id)}
                                                        disabled={items.some(
                                                            (other, otherIndex) =>
                                                                otherIndex !== index &&
                                                                String(other.product_id) === String(p.id)
                                                        )}
                                                    >

                                                        {p.name} — {p.sku}

                                                    </option>

                                                ))}

                                            </select>

                                            {itemErrors?.product_id && (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.product_id.message}

                                                </p>

                                            )}

                                        </td>


                                        {/* Available Stock */}

                                        <td className="whitespace-nowrap px-4 py-6 text-right text-gray-700">

                                            {product
                                                ? product.available_stock.toLocaleString("en-IN")
                                                : "—"}

                                        </td>


                                        {/* Quantity */}

                                        <td className="min-w-[130px] px-4 py-4">

                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                aria-label={`Quantity ${index + 1}`}
                                                disabled={disabled}
                                                {...register(`items.${index}.quantity`)}
                                                className={`${INPUT_CLASS} text-right ${
                                                    exceedsStock ? "border-yellow-500" : ""
                                                }`}
                                            />

                                            {itemErrors?.quantity ? (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.quantity.message}

                                                </p>

                                            ) : exceedsStock && (

                                                <p className="mt-1 whitespace-nowrap text-xs text-yellow-700">

                                                    Exceeds available stock

                                                </p>

                                            )}

                                        </td>


                                        {/* Selling Price (locked) */}

                                        <td className="whitespace-nowrap px-4 py-6 text-right text-gray-700">

                                            {price ? formatCurrency(price.unit_price) : "—"}

                                        </td>


                                        {/* Discount % */}

                                        <td className="min-w-[110px] px-4 py-4">

                                            <input
                                                type="text"
                                                inputMode="decimal"
                                                aria-label={`Discount percent ${index + 1}`}
                                                disabled={disabled}
                                                {...register(`items.${index}.discount_percent`)}
                                                className={`${INPUT_CLASS} text-right`}
                                            />

                                            {itemErrors?.discount_percent && (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.discount_percent.message}

                                                </p>

                                            )}

                                        </td>


                                        {/* Line Total */}

                                        <td className="whitespace-nowrap px-4 py-6 text-right font-medium text-gray-900">

                                            {formatCurrency(
                                                price
                                                    ? lineAmount({ ...price, ...item, unit_price: price.unit_price })
                                                    : 0
                                            )}

                                        </td>


                                        {/* Remove */}

                                        <td className="px-4 py-4">

                                            <button
                                                type="button"
                                                title="Remove item"
                                                aria-label={`Remove item ${index + 1}`}
                                                disabled={disabled || fields.length === 1}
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


            <div className="border-t border-gray-200 px-4 py-4">

                <button
                    type="button"
                    disabled={
                        disabled ||
                        loading ||
                        products.length === 0 ||
                        fields.length >= products.length
                    }
                    onClick={() => append({ ...EMPTY_STORE_ITEM })}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <Plus size={16} />

                    Add Product

                </button>

                {(errors.items?.root?.message || errors.items?.message) && (

                    <p className="mt-2 text-sm text-red-600">

                        {errors.items?.root?.message || errors.items?.message}

                    </p>

                )}

            </div>

        </section>

    );

}
