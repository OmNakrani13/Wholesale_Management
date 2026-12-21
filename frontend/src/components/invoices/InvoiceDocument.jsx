import { Package } from "lucide-react";


// ========================================
// Printable Invoice Document (A4)
// Shared by the sales invoice and purchase invoice pages.
// ========================================

export function InvoiceDocument({ label, children }) {

    return (

        <article
            aria-label={label}
            className="mx-auto w-full max-w-[210mm] rounded border border-gray-200 bg-white p-5 text-[12.5px] text-gray-900 shadow-sm [print-color-adjust:exact] sm:min-h-[297mm] sm:p-[14mm] print:min-h-0 print:max-w-none print:border-0 print:p-0 print:shadow-none"
        >

            {children}

        </article>

    );

}


// ========================================
// Head: our business on the left, the title and details on the right
// ========================================

export function InvoiceHead({ business, title, meta }) {

    return (

        <header className="flex flex-col gap-6 border-b-2 border-slate-900 pb-[18px] sm:flex-row sm:items-start sm:justify-between">

            <div className="flex min-w-0 gap-3.5">

                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-slate-900 text-white">

                    <Package size={24} />

                </span>

                <div className="min-w-0">

                    <h2 className="text-lg font-bold tracking-tight">
                        {business?.business_name}
                    </h2>

                    <p className="text-xs leading-relaxed text-gray-600">

                        <span className="whitespace-pre-line">{business?.address}</span>

                        <br />

                        {[business?.phone && `Phone ${business.phone}`, business?.email]
                            .filter(Boolean)
                            .join(" · ")}

                        {business?.gst_number && (

                            <>

                                <br />

                                GSTIN: <strong>{business.gst_number}</strong>

                            </>

                        )}

                    </p>

                </div>

            </div>

            <div className="sm:text-right">

                <h1 className="text-[22px] font-bold tracking-[0.06em] text-slate-900">
                    {title}
                </h1>

                <table className="mt-2.5 text-xs sm:ml-auto">

                    <tbody>

                        {meta.map(([label, value]) => (

                            <tr key={label}>

                                <td className="whitespace-nowrap py-0.5 pr-4 text-gray-500 sm:pl-4 sm:pr-0 sm:text-right">
                                    {label}
                                </td>

                                <td className="whitespace-nowrap py-0.5 font-semibold sm:pl-4 sm:text-right">
                                    {value}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </header>

    );

}


// ========================================
// Parties: two boxes side by side
// ========================================

export function InvoiceParties({ children }) {

    return (

        <div className="my-[18px] grid grid-cols-1 gap-4 sm:grid-cols-2 print:grid-cols-2">
            {children}
        </div>

    );

}

export function InvoiceParty({ title, name, children }) {

    return (

        <div className="rounded-md border border-gray-200 bg-gray-50 px-3.5 py-3">

            <h4 className="mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-gray-500">
                {title}
            </h4>

            <strong className="mb-0.5 block text-[13.5px]">
                {name}
            </strong>

            <p className="text-xs leading-relaxed text-gray-600">
                {children}
            </p>

        </div>

    );

}


// ========================================
// Products Table
// columns: [{ label, align: "left" | "right" | "center" }]
// ========================================

const ALIGN = {
    left: "text-left",
    right: "text-right tabular-nums whitespace-nowrap",
    center: "text-center",
};

export function InvoiceTable({ columns, rows }) {

    return (

        <div className="overflow-x-auto">

            <table className="w-full text-xs">

                <thead>

                    <tr>

                        {columns.map((column) => (

                            <th
                                key={column.label}
                                className={`bg-slate-900 px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-white ${ALIGN[column.align || "left"]}`}
                            >
                                {column.label}
                            </th>

                        ))}

                    </tr>

                </thead>

                <tbody>

                    {rows.map((row, rowIndex) => (

                        <tr
                            key={rowIndex}
                            className="even:bg-[#fafbfd]"
                        >

                            {row.map((cell, index) => (

                                <td
                                    key={columns[index].label}
                                    className={`border-b border-gray-200 px-2.5 py-2 align-top ${ALIGN[columns[index].align || "left"]}`}
                                >
                                    {cell}
                                </td>

                            ))}

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}


// ========================================
// Summary: amount in words on the left, totals on the right
// rows: [{ label, value, grand? }]
// ========================================

export function InvoiceSummary({ words, rows }) {

    return (

        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1fr)_280px] print:grid-cols-[minmax(0,1fr)_280px]">

            <div>

                {words && (

                    <div className="rounded-md border border-gray-200 px-3.5 py-3">

                        <h4 className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-gray-500">
                            Amount in Words
                        </h4>

                        <p className="font-semibold">
                            {words}
                        </p>

                    </div>

                )}

            </div>

            <table className="w-full">

                <tbody>

                    {rows.map((row) => (

                        <tr key={row.label}>

                            <td
                                className={
                                    row.grand
                                        ? "border-t-2 border-slate-900 pt-2.5 text-[15px] font-bold"
                                        : "py-1.5"
                                }
                            >
                                {row.label}
                            </td>

                            <td
                                className={`text-right tabular-nums ${
                                    row.grand
                                        ? "border-t-2 border-slate-900 pt-2.5 text-[15px] font-bold"
                                        : "py-1.5 font-medium"
                                }`}
                            >
                                {row.value}
                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}

