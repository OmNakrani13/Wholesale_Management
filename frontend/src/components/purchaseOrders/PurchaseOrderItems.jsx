import { Plus, Trash2 } from "lucide-react";
import Select from "react-select";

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
// React Select Styles
// ========================================

const SELECT_STYLES = {

    control: (base, state) => ({
        ...base,
        minHeight: "38px",
        borderRadius: "8px",
        fontSize: "14px",
        backgroundColor: state.isDisabled
            ? "#f3f4f6"
            : "#ffffff",
        borderColor: state.isFocused
            ? "#2563eb"
            : "#d1d5db",
        boxShadow: "none",

        "&:hover": {
            borderColor: "#2563eb",
        },
    }),

    menu: (base) => ({
        ...base,
        borderRadius: "8px",
        overflow: "hidden",
    }),

    menuPortal: (base) => ({
        ...base,
        zIndex: 9999,
    }),

    option: (base, state) => ({
        ...base,
        fontSize: "14px",
        padding: "10px 12px",
        cursor: state.isDisabled
            ? "not-allowed"
            : "pointer",

        backgroundColor: state.isSelected
            ? "#2563eb"
            : state.isFocused
                ? "#eff6ff"
                : "#ffffff",

        color: state.isDisabled
            ? "#9ca3af"
            : state.isSelected
                ? "#ffffff"
                : "#374151",

        "&:active": {
            backgroundColor: state.isDisabled
                ? "#ffffff"
                : "#dbeafe",
        },
    }),

    placeholder: (base) => ({
        ...base,
        color: "#9ca3af",
        fontSize: "14px",
    }),

    singleValue: (base) => ({
        ...base,
        color: "#111827",
        fontSize: "14px",
    }),

    indicatorSeparator: () => ({
        display: "none",
    }),

};


// ========================================
// Currency Formatter
// ========================================

const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;


// ========================================
// Purchase Order Items
// ========================================

export default function PurchaseOrderItems({

    fields,
    items = [],
    register,
    setValue,
    append,
    remove,
    errors = {},
    products = [],
    loading = false,
    disabled = false,

}) {

    // ========================================
    // Product Options
    // ========================================

    const productOptions = products.map((product) => ({
        value: String(product.id),
        label: `${product.name} — ${product.sku}`,
        product,
    }));


    // ========================================
    // Calculate Totals
    // ========================================

    const totals = items.reduce(
        (acc, item) => {

            const product = products.find(
                (p) =>
                    String(p.id) ===
                    String(item?.product_id)
            );

            const quantity = Number(item?.quantity || 0);

            const price = Number(
                product?.purchase_price || 0
            );

            const gstRate = Number(
                product?.gst_rate || 0
            );

            const base = quantity * price;

            const gst = (base * gstRate) / 100;

            return {
                subtotal: acc.subtotal + base,
                gst: acc.gst + gst,
                grandTotal: acc.grandTotal + base + gst,
            };

        },
        {
            subtotal: 0,
            gst: 0,
            grandTotal: 0,
        }
    );


    return (

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* ========================================
                Card Header
            ======================================== */}

            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">
                    Products
                </h2>

                <span className="text-sm text-gray-500">
                    {items.filter((item) => item?.product_id).length} selected
                </span>

            </div>


            {/* ========================================
                Product Table
            ======================================== */}

            <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                    {/* ========================================
                        Table Header
                    ======================================== */}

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


                                // ========================================
                                // Find Selected Option
                                // ========================================

                                const selectedOption = productOptions.find(
                                    (option) =>
                                        option.value ===
                                        String(items[index]?.product_id)
                                ) || null;


                                // ========================================
                                // Calculate Line Total
                                // ========================================

                                const quantity = Number(
                                    items[index]?.quantity || 0
                                );

                                const purchasePrice = Number(
                                    selectedProduct?.purchase_price || 0
                                );

                                const lineTotal =
                                    quantity * purchasePrice;


                                return (

                                    <tr
                                        key={field.id}
                                        className="align-top"
                                    >

                                        {/* ========================================
                                            Searchable Product Selection
                                        ======================================== */}

                                        <td className="min-w-[280px] px-4 py-4">

                                            <input
                                                type="hidden"
                                                {...register(
                                                    `items.${index}.product_id`
                                                )}
                                            />

                                            <Select

                                                instanceId={`product-${field.id}`}

                                                aria-label={`Product ${index + 1}`}

                                                options={productOptions}

                                                value={selectedOption}

                                                onChange={(option) => {

                                                    setValue(
                                                        `items.${index}.product_id`,
                                                        option?.value || "",
                                                        {
                                                            shouldValidate: true,
                                                            shouldDirty: true,
                                                            shouldTouch: true,
                                                        }
                                                    );

                                                }}

                                                isOptionDisabled={(option) =>
                                                    items.some(
                                                        (other, otherIndex) =>
                                                            otherIndex !== index &&
                                                            String(other?.product_id) ===
                                                            option.value
                                                    )
                                                }

                                                filterOption={(option, inputValue) => {

                                                    const search = inputValue
                                                        .trim()
                                                        .toLowerCase();

                                                    const product =
                                                        option.data.product;

                                                    return (
                                                        String(product.name ?? "")
                                                            .toLowerCase()
                                                            .includes(search) ||

                                                        String(product.sku ?? "")
                                                            .toLowerCase()
                                                            .includes(search)
                                                    );

                                                }}

                                                formatOptionLabel={(
                                                    { product },
                                                    { context }
                                                ) => (

                                                    context === "menu" ? (

                                                        <div className="flex flex-col gap-1">

                                                            <span className="font-medium">
                                                                {product.name}
                                                            </span>

                                                            <span className="text-xs opacity-70">
                                                                SKU: {product.sku}
                                                            </span>

                                                        </div>

                                                    ) : (

                                                        <span>
                                                            {product.name}
                                                            {" — "}
                                                            {product.sku}
                                                        </span>

                                                    )

                                                )}

                                                isSearchable

                                                isClearable

                                                isDisabled={disabled || loading}

                                                placeholder="Search or select product..."

                                                noOptionsMessage={() =>
                                                    "No products found"
                                                }

                                                menuPortalTarget={document.body}

                                                menuPosition="fixed"

                                                menuPlacement="auto"

                                                maxMenuHeight={260}

                                                styles={SELECT_STYLES}

                                            />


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
                                                className={READONLY_CLASS}
                                            />

                                        </td>


                                        {/* ========================================
                                            Line Total
                                        ======================================== */}

                                        <td className="w-40 min-w-[140px] px-4 py-4 text-right font-medium text-gray-900">

                                            {selectedProduct
                                                ? formatCurrency(lineTotal)
                                                : "—"}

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


            {/* ========================================
                Totals Summary
            ======================================== */}

            <div className="flex flex-col items-end gap-1.5 border-t border-gray-200 bg-gray-50 px-5 py-4 text-sm">

                <div className="flex w-full max-w-xs justify-between text-base font-semibold text-gray-900">

                    <span>
                        Total (Subtotal)
                    </span>

                    <span>
                        {formatCurrency(totals.subtotal)}
                    </span>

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


                {/* ========================================
                    Items Validation Error
                ======================================== */}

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