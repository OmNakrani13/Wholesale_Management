import { formatCurrency } from "../../utils/format";


function SummaryRow({ label, value }) {

    return (

        <div className="flex items-center justify-between gap-4">

            <span className="text-sm text-gray-600">

                {label}

            </span>

            <span className="text-sm font-medium text-gray-900">

                {value}

            </span>

        </div>

    );

}


// Order Summary of a store order. With `register` the order discount
// is an input (create / edit); without it the summary is read-only.
export default function StoreOrderSummary({

    summary,

    isInterState,

    register,

    errors = {},

    disabled,

}) {

    return (

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">

            <div className="border-b border-gray-200 px-5 py-4">

                <h2 className="font-semibold text-gray-900">

                    Order Summary

                </h2>

            </div>


            <div className="space-y-4 p-5">

                <SummaryRow
                    label="Total Quantity"
                    value={Number(summary.totalQuantity).toLocaleString("en-IN")}
                />

                <SummaryRow
                    label="Subtotal"
                    value={formatCurrency(summary.subtotal)}
                />


                {register ? (

                    <div>

                        <div className="flex items-center justify-between gap-3">

                            <label
                                htmlFor="discount"
                                className="text-sm text-gray-600"
                            >

                                Order Discount

                                <span className="ml-1 text-xs text-gray-400">

                                    (optional)

                                </span>

                            </label>

                            <div className="flex w-32 overflow-hidden rounded-lg border border-gray-300 focus-within:border-blue-600">

                                <span className="flex items-center border-r border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">

                                    ₹

                                </span>

                                <input
                                    id="discount"
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    disabled={disabled}
                                    {...register("discount")}
                                    className="w-full px-2 py-2 text-right text-sm outline-none"
                                />

                            </div>

                        </div>

                        {errors.discount && (

                            <p className="mt-1 text-right text-xs text-red-600">

                                {errors.discount.message}

                            </p>

                        )}

                    </div>

                ) : (

                    <SummaryRow
                        label="Order Discount"
                        value={formatCurrency(summary.discount)}
                    />

                )}


                <div className="border-t border-gray-100" />

                <SummaryRow
                    label="Taxable Amount"
                    value={formatCurrency(summary.taxableAmount)}
                />

                {isInterState ? (

                    <SummaryRow
                        label="IGST"
                        value={formatCurrency(summary.igst)}
                    />

                ) : (

                    <>

                        <SummaryRow
                            label="CGST"
                            value={formatCurrency(summary.cgst)}
                        />

                        <SummaryRow
                            label="SGST"
                            value={formatCurrency(summary.sgst)}
                        />

                    </>

                )}


                <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">

                    <span className="font-semibold text-gray-900">

                        Grand Total

                    </span>

                    <span className="text-xl font-bold text-gray-900">

                        {formatCurrency(summary.grandTotal)}

                    </span>

                </div>

                <SummaryRow
                    label="Total Benefit over MRP"
                    value={formatCurrency(summary.totalBenefit)}
                />

            </div>

        </section>

    );

}
