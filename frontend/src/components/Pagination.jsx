import { ChevronLeft, ChevronRight } from "lucide-react";

const MAX_BUTTONS = 5;

const arrowClass =
    "cursor-pointer rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40";

// "Showing 1 – 15 of 42 products" and the page buttons.
// It knows nothing about products, so any list page can use it.
export default function Pagination({
    page,
    totalPages,
    pageSize,
    total,
    label = "items",
    onChange,
}) {

    const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const last = Math.min(page * pageSize, total);

    // At most 5 page numbers, kept around the current page.
    const start = Math.max(
        1,
        Math.min(page - 2, totalPages - MAX_BUTTONS + 1)
    );

    const pages = Array.from(
        { length: Math.min(MAX_BUTTONS, totalPages) },
        (_, index) => start + index
    );

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 px-5 py-4">

            <p className="text-sm text-gray-500">
                Showing{" "}
                <strong className="text-gray-700">
                    {first} – {last}
                </strong>
                {" "}of{" "}
                <strong className="text-gray-700">{total}</strong>
                {" "}{label}
            </p>

            <nav aria-label="Pagination" className="flex items-center gap-1">

                <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page === 1}
                    onClick={() => onChange(page - 1)}
                    className={arrowClass}
                >
                    <ChevronLeft size={17} />
                </button>

                {pages.map((number) => (
                    <button
                        key={number}
                        type="button"
                        aria-current={number === page ? "page" : undefined}
                        onClick={() => onChange(number)}
                        className={`h-9 min-w-9 cursor-pointer rounded-lg px-3 text-sm font-medium ${
                            number === page
                                ? "bg-blue-600 text-white"
                                : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                        {number}
                    </button>
                ))}

                <button
                    type="button"
                    aria-label="Next page"
                    disabled={page === totalPages}
                    onClick={() => onChange(page + 1)}
                    className={arrowClass}
                >
                    <ChevronRight size={17} />
                </button>

            </nav>

        </div>
    );
}
