import { Plus, Trash2 } from "lucide-react";

import { EMPTY_ITEM } from "../../utils/purchaseOrder.utils";


const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";


const COLUMNS = [

    "Select Product",
    "Quantity",
    "Remove Item",

];


export default function PurchaseOrderItems({

    fields,

    items,

    register,

    append,

    remove,

    errors,

    products,

    loading,

    disabled,

}) {

    return (

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* Card Header */}

            <div className="border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">

                    Products

                </h2>

            </div>


            {/* Product Table */}

            <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                    <thead className="border-b border-gray-200 bg-gray-50">

                        <tr>

                            {COLUMNS.map((column, index) => (

                                <th
                                    key={column}
                                    className={`whitespace-nowrap px-4 py-3 font-semibold text-gray-600 ${
                                        index === 1
                                            ? "text-right"
                                            : index === 2
                                                ? "w-24 text-center"
                                                : ""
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
                                    colSpan={3}
                                    className="p-10 text-center text-gray-500"
                                >

                                    Loading products...

                                </td>

                            </tr>

                        ) : products.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={3}
                                    className="p-10 text-center text-gray-500"
                                >

                                    No active products found.

                                </td>

                            </tr>

                        ) : (

                            fields.map((field, index) => {

                                const itemErrors =
                                    errors.items?.[index];


                                return (

                                    <tr
                                        key={field.id}
                                        className="align-top"
                                    >

                                        {/* Product Selection */}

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


                                                {products.map((product) => {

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


                                        {/* Quantity */}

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


                                        {/* Remove Product */}

                                        <td className="px-4 py-4 text-center">

                                            <button
                                                type="button"
                                                title="Remove item"
                                                aria-label={`Remove item ${index + 1}`}
                                                disabled={disabled}
                                                onClick={() => remove(index)}
                                                className="cursor-pointer rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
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


            {/* Add Product Button */}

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