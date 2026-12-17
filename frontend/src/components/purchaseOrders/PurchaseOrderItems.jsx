import { Plus, Trash2 } from "lucide-react";

import {

    EMPTY_ITEM,
    formatCurrency,

} from "../../utils/purchaseOrder.utils";


const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";


const COLUMNS = [

    "Select Product",
    "Quantity",
    "Purchase Price",
    "Line Total",
    "Remove Item",

];


export default function PurchaseOrderItems({

    fields,

    items,

    register,

    setValue,

    append,

    remove,

    errors,

    vendor,

    vendorProducts,

    loading,

    disabled,

}) {

    const handleProductChange = (index, productId) => {

        const selectedProduct = vendorProducts.find(

            (vp) =>
                String(vp.product_id) === productId

        );


        setValue(

            `items.${index}.product_id`,

            productId,

            {
                shouldValidate: true,
                shouldDirty: true,
            }

        );


        // Automatically populate vendor purchase price.

        setValue(

            `items.${index}.purchase_price`,

            selectedProduct
                ? String(selectedProduct.purchase_price)
                : "",

            {
                shouldValidate: true,
                shouldDirty: true,
            }

        );

    };


    return (

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* Card Header */}

            <div className="border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">

                    Products

                </h2>

                <p className="mt-1 text-sm text-gray-500">

                    {vendor

                        ? `Products supplied by ${vendor.vendor_name}`

                        : "Select a vendor to view available products"}

                </p>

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
                                        [1, 2, 3].includes(index)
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

                        {loading ? (

                            <tr>

                                <td
                                    colSpan={5}
                                    className="p-10 text-center text-gray-500"
                                >

                                    Loading vendor products...

                                </td>

                            </tr>

                        ) : !vendor ? (

                            <tr>

                                <td
                                    colSpan={5}
                                    className="p-10 text-center text-gray-500"
                                >

                                    Please select a vendor first.

                                </td>

                            </tr>

                        ) : vendorProducts.length === 0 ? (

                            <tr>

                                <td
                                    colSpan={5}
                                    className="p-10 text-center text-gray-500"
                                >

                                    No active products assigned to this vendor.

                                </td>

                            </tr>

                        ) : (

                            fields.map((field, index) => {

                                const item = items[index] || {};

                                const itemErrors =
                                    errors.items?.[index];


                                const lineTotal =

                                    (Number(item.quantity) || 0) *

                                    (Number(item.purchase_price) || 0);


                                return (

                                    <tr
                                        key={field.id}
                                        className="align-top"
                                    >

                                        {/* Product Selection */}

                                        <td className="min-w-[300px] px-4 py-4">

                                            <select
                                                {...register(
                                                    `items.${index}.product_id`
                                                )}
                                                aria-label={`Product ${index + 1}`}
                                                value={item.product_id || ""}
                                                disabled={disabled}
                                                onChange={(e) =>

                                                    handleProductChange(
                                                        index,
                                                        e.target.value
                                                    )

                                                }
                                                className={INPUT_CLASS}
                                            >

                                                <option value="">

                                                    Select a product...

                                                </option>


                                                {vendorProducts.map((vp) => {

                                                    const alreadySelected =
                                                        items.some(

                                                            (other, otherIndex) =>

                                                                otherIndex !== index &&

                                                                String(other.product_id) ===

                                                                String(vp.product_id)

                                                        );


                                                    return (

                                                        <option
                                                            key={vp.id}
                                                            value={String(vp.product_id)}
                                                            disabled={alreadySelected}
                                                        >

                                                            {vp.product.name}
                                                            {" — "}
                                                            {vp.product.sku}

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

                                        <td className="min-w-[120px] px-4 py-4">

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


                                        {/* Purchase Price */}

                                        <td className="min-w-[150px] px-4 py-4">

                                            <div className="flex overflow-hidden rounded-lg border border-gray-300 focus-within:border-blue-600">

                                                <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-gray-500">

                                                    ₹

                                                </span>

                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    aria-label={`Purchase price ${index + 1}`}
                                                    placeholder="0.00"
                                                    disabled={disabled}
                                                    {...register(
                                                        `items.${index}.purchase_price`
                                                    )}
                                                    className="w-full px-3 py-2 text-right text-sm outline-none"
                                                />

                                            </div>


                                            {itemErrors?.purchase_price && (

                                                <p className="mt-1 text-xs text-red-600">

                                                    {itemErrors.purchase_price.message}

                                                </p>

                                            )}

                                        </td>


                                        {/* Line Total */}

                                        <td className="whitespace-nowrap px-4 py-6 text-right font-medium text-gray-900">

                                            {formatCurrency(lineTotal)}

                                        </td>


                                        {/* Remove Product */}

                                        <td className="px-4 py-4">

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
                        !vendor ||
                        vendorProducts.length === 0 ||
                        fields.length >= vendorProducts.length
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