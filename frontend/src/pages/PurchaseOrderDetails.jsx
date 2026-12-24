import { useEffect, useRef, useState } from "react";

import {
    Link,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import {
    getPurchaseOrderById,
    receivePurchaseOrder,
} from "../services/purchaseOrder.service";

import { formatCurrency } from "../utils/format";

import {
    ORDER_STATUS_CLASSES,
    calculateStoreOrderSummary,
    formatDate,
} from "../utils/storeOrder.utils";

import CancelPurchaseOrderModal from "../components/purchaseOrders/CancelPurchaseOrderModal";

// ========================================
// Constants
// ========================================

const OPEN_STATUSES = ["Pending", "Partially Received"];

const RECEIVE_COLUMNS = [
    "Product Name",
    "Ordered Qty",
    "Receiving Qty",
    "Defective Qty",
    "MRP",
    "Purchase Price",
    "Discount (%)",
    "Taxable Amount",
    "GST (%)",
    "Tax Amount",
    "Total",
];

const RECEIVED_COLUMNS = [
    "Product Name",
    "Ordered Qty",
    "Received Qty",
    "MRP",
    "Purchase Price",
    "Discount (%)",
    "Taxable Amount",
    "GST (%)",
    "Tax Amount",
    "Total",
];

const EDITABLE_COLUMNS = [
    "Receiving Qty",
    "Defective Qty",
    "Purchase Price",
    "Discount (%)",
];

const INPUT_CLASS =
    "h-10 rounded-lg border bg-white px-2.5 text-right text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const CELL_CLASS =
    "whitespace-nowrap px-3 py-3 text-right align-middle tabular-nums";

const RECEIVE_CELL_CLASS =
    `${CELL_CLASS} bg-blue-50/40`;

const WHOLE_NUMBER = /^\d{1,7}$/;

const MONEY = /^\d{1,10}(\.\d{1,2})?$/;

const PERCENT = /^\d{1,3}(\.\d{1,2})?$/;

// ========================================
// Utility Functions
// ========================================

const units = (value) =>
    Number(value).toLocaleString("en-IN");

const roundMoney = (value) =>
    Math.round((value + Number.EPSILON) * 100) / 100;

const getGstRate = (item) =>
    Number(item.gst_rate ?? item.product?.gst_rate ?? 0);

// ========================================
// Calculate Product Amounts
// ========================================

const calculateLineAmounts = (
    quantity,
    price,
    discount,
    gstRate
) => {

    const taxableAmount = roundMoney(
        quantity * price * (1 - discount / 100)
    );

    const taxAmount = roundMoney(
        taxableAmount * gstRate / 100
    );

    const totalAmount = roundMoney(
        taxableAmount + taxAmount
    );

    return {
        taxableAmount,
        taxAmount,
        totalAmount,
    };
};

// ========================================
// Status Badge
// ========================================

function StatusBadge({ status }) {

    return (

        <span
            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                ORDER_STATUS_CLASSES[status] ||
                "bg-gray-100 text-gray-600"
            }`}
        >

            {status}

        </span>

    );
}

// ========================================
// Information Column
// ========================================

function InfoColumn({ title, children }) {

    return (

        <div className="min-w-0 space-y-2 text-sm text-gray-700">

            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">

                {title}

            </h2>

            {children}

        </div>

    );
}

// ========================================
// Summary Row
// ========================================

function SummaryRow({ label, value }) {

    return (

        <div className="flex items-center justify-between gap-4">

            <span className="text-sm text-gray-600">
                {label}
            </span>

            <span className="text-sm font-medium tabular-nums text-gray-900">
                {value}
            </span>

        </div>

    );
}

// ========================================
// Initial Receiving Inputs
// ========================================

const initialInputs = (po) =>

    Object.fromEntries(

        (OPEN_STATUSES.includes(po.status) ? po.items : [])

            .filter((item) => item.remaining_qty > 0)

            .map((item) => {

                const productPrice = Number(
                    item.product?.purchase_price ?? 0
                );

                const price =
                    productPrice > 0
                        ? productPrice
                        : Number(item.unit_price ?? 0);

                return [

                    item.id,

                    {
                        quantity: String(item.remaining_qty),
                        defective: "0",
                        price: price > 0 ? price.toFixed(2) : "",
                        discount: "0",
                    },

                ];

            })

    );

// ========================================
// Validate Product Inputs
// ========================================

const readLine = (item, value = {}) => {

    const text = (field) =>
        String(value[field] ?? "").trim();

    const quantityText = text("quantity");

    const defectiveText = text("defective");

    const priceText = text("price");

    const discountText = text("discount");

    const errors = {};

    // Validate receiving quantity

    if (
        quantityText &&
        !WHOLE_NUMBER.test(quantityText)
    ) {

        errors.quantity =
            "Receiving quantity must be a whole number.";

    }

    // Validate defective quantity

    if (
        defectiveText &&
        !WHOLE_NUMBER.test(defectiveText)
    ) {

        errors.defective =
            "Defective quantity must be a whole number.";

    }

    const quantity = errors.quantity
        ? 0
        : Number(quantityText || 0);

    const defective = errors.defective
        ? 0
        : Number(defectiveText || 0);

    // Validate total quantity

    if (quantity + defective > item.remaining_qty) {

        errors.total =
            `Received and defective together can be at most ${item.remaining_qty}.`;

    }

    // Validate purchase price

    const priceValid =
        MONEY.test(priceText) &&
        Number(priceText) > 0;

    if (priceText && !priceValid) {

        errors.price =
            "Enter a valid purchase price.";

    } else if (quantity > 0 && !priceText) {

        errors.price =
            "Enter the purchase price.";

    }

    // Validate discount

    if (
        discountText &&
        !(
            PERCENT.test(discountText) &&
            Number(discountText) <= 100
        )
    ) {

        errors.discount =
            "Discount must be from 0 to 100%.";

    }

    return {

        item,

        quantity,

        defective,

        price: priceValid
            ? Number(priceText)
            : null,

        discount: errors.discount
            ? 0
            : Number(discountText || 0),

        errors,

    };

};

// ========================================
// Calculate Receipt Summary
// ========================================

const readReceipt = (po, inputs, discountInput) => {

    const lines = OPEN_STATUSES.includes(po.status)

        ? po.items

            .filter((item) => item.remaining_qty > 0)

            .map((item) =>
                readLine(item, inputs[item.id])
            )

        : [];

    const entered = lines.filter(

        (line) =>
            line.quantity > 0 ||
            line.defective > 0

    );

    // Only accepted products are payable

    const paid = lines.filter(

        (line) =>
            line.quantity > 0 &&
            line.price !== null

    );

    const discountText = discountInput.trim();

    const discountValid =
        !discountText ||
        MONEY.test(discountText);

    const discount = discountValid
        ? Number(discountText || 0)
        : 0;

    const summary = calculateStoreOrderSummary(

        paid.map((line) => ({

            quantity: line.quantity,

            unit_price: line.price,

            discount_percent: line.discount,

            gst_rate: getGstRate(line.item),

        })),

        discount,

        po.is_inter_state

    );

    let discountError = "";

    if (!discountValid) {

        discountError =
            "Enter a valid discount.";

    } else if (discount > summary.subtotal) {

        discountError =
            "Discount cannot be more than the subtotal.";

    }

    const hasErrors =

        lines.some(
            (line) =>
                Object.keys(line.errors).length > 0
        ) ||

        Boolean(discountError);

    return {

        lines: new Map(
            lines.map((line) => [line.item.id, line])
        ),

        summary,

        discountError,

        ready: entered.length > 0 && !hasErrors,

        receivedQty: entered.reduce(
            (total, line) => total + line.quantity,
            0
        ),

        defectiveQty: entered.reduce(
            (total, line) => total + line.defective,
            0
        ),

        payload: {

            items: entered.map((line) => ({

                item_id: line.item.id,

                received_qty: line.quantity,

                damaged_qty: line.defective,

                ...(line.price !== null
                    ? { unit_price: line.price }
                    : {}),

                discount_percent: line.discount,

            })),

            discount,

        },

    };

};

// ========================================
// Calculate Received Order Summary
// ========================================

const calculateReceivedSummary = (po) =>

    calculateStoreOrderSummary(

        (po.items || []).map((item) => ({

            quantity: Number(
                item.received_qty ?? 0
            ),

            unit_price: Number(
                item.unit_price ?? 0
            ),

            discount_percent: Number(
                item.discount_percent ?? 0
            ),

            gst_rate: getGstRate(item),

        })),

        Number(po.discount ?? 0),

        po.is_inter_state

    );

// ========================================
// Purchase Order Details Component
// ========================================

export default function PurchaseOrderDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const [searchParams] = useSearchParams();

    const { loading: authLoading } = useAuth();

    const firstInputRef = useRef(null);

    const receivingRef = useRef(false);

    const [po, setPO] = useState(null);

    const [inputs, setInputs] = useState({});

    const [receiveDiscount, setReceiveDiscount] =
        useState("0");

    const [loading, setLoading] = useState(true);

    const [refreshKey, setRefreshKey] = useState(0);

    const [serverError, setServerError] =
        useState("");

    const [receiveError, setReceiveError] =
        useState("");

    const [successMessage, setSuccessMessage] =
        useState("");

    const [isReceiving, setIsReceiving] =
        useState(false);

    const [showCancel, setShowCancel] =
        useState(false);

    // ========================================
    // Fetch Purchase Order
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchOrder = async () => {

            try {

                setLoading(true);

                setServerError("");

                const result = await getPurchaseOrderById(
                    id,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!result.purchase_order) {

                    throw new Error(
                        "Invalid purchase order response"
                    );

                }

                setPO(result.purchase_order);

                setInputs(
                    initialInputs(result.purchase_order)
                );

                setReceiveDiscount("0");

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch purchase order"
                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        };

        fetchOrder();

        return () => controller.abort();

    }, [authLoading, id, refreshKey]);

    // ========================================
    // Focus First Receiving Input
    // ========================================

    const wantsReceive =
        searchParams.get("action") === "receive";

    useEffect(() => {

        if (wantsReceive && !loading) {

            firstInputRef.current?.focus();

        }

    }, [wantsReceive, loading]);

    // ========================================
    // Update Product Input
    // ========================================

    const setInput = (itemId, field, value) => {

        setInputs((previous) => ({

            ...previous,

            [itemId]: {

                ...previous[itemId],

                [field]: value,

            },

        }));

    };

    // ========================================
    // Update Defective Quantity
    // ========================================

    const setDefective = (item, value) => {

        setInputs((previous) => {

            const current = previous[item.id] || {};

            const defective = WHOLE_NUMBER.test(
                value.trim()
            )
                ? Number(value)
                : 0;

            const quantity =
                Number(current.quantity) || 0;

            const fits =
                defective <= item.remaining_qty;

            return {

                ...previous,

                [item.id]: {

                    ...current,

                    defective: value,

                    ...(fits &&
                        quantity + defective >
                        item.remaining_qty

                        ? {

                            quantity: String(
                                item.remaining_qty -
                                defective
                            ),

                        }

                        : {}),

                },

            };

        });

    };

    // ========================================
    // Receive Purchase Order
    // ========================================

    const handleReceive = async () => {

        if (
            !po ||
            loading ||
            receivingRef.current ||
            showCancel
        ) {
            return;
        }

        const receipt = readReceipt(
            po,
            inputs,
            receiveDiscount
        );

        if (!receipt.ready) return;

        receivingRef.current = true;

        setReceiveError("");

        setSuccessMessage("");

        setIsReceiving(true);

        try {

            const result = await receivePurchaseOrder(
                id,
                receipt.payload
            );

            const invoice = result.purchase_invoice;

            const defectiveText =
                receipt.defectiveQty > 0

                    ? ` (${units(receipt.defectiveQty)} defective)`

                    : "";

            setSuccessMessage(

                receipt.receivedQty > 0 ? (

                    <>

                        Received{" "}

                        {units(receipt.receivedQty)} units

                        {defectiveText}. Stock updated

                        {invoice && (

                            <>

                                {" "}and purchase invoice{" "}

                                <Link
                                    to={`/purchase-invoices/${invoice.id}`}
                                    className="font-medium underline"
                                >

                                    {invoice.invoice_number}

                                </Link>

                                {" "}created

                            </>

                        )}

                        .

                    </>

                ) : (

                    `Recorded ${units(
                        receipt.defectiveQty
                    )} defective units. They stay pending on this order.`

                )

            );

            setLoading(true);

            setRefreshKey(
                (previous) => previous + 1
            );

        } catch (error) {

            setReceiveError(
                error.message ||
                "Failed to receive products."
            );

        } finally {

            receivingRef.current = false;

            setIsReceiving(false);

        }

    };

    // ========================================
    // Loading State
    // ========================================

    if ((loading && !po) || authLoading) {

        return (

            <div className="p-12 text-center text-sm text-gray-500">

                Loading purchase order...

            </div>

        );

    }

    // ========================================
    // Error State
    // ========================================

    if (!po) {

        return (

            <div className="space-y-4 p-4 sm:p-6">

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError ||
                        "Purchase order not found"}

                </div>

                <Link
                    to="/purchase-orders"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >

                    Back to Purchase Orders

                </Link>

            </div>

        );

    }

    // ========================================
    // Derived Values
    // ========================================

    const isOpen =
        OPEN_STATUSES.includes(po.status);

    const isBusy =
        isReceiving || loading;

    const firstReceivableId = isOpen

        ? po.items.find(
            (item) => item.remaining_qty > 0
        )?.id

        : null;

    const receipt = readReceipt(
        po,
        inputs,
        receiveDiscount
    );

    const totals = isOpen

        ? receipt.summary

        : calculateReceivedSummary(po);

    const columns = isOpen

        ? RECEIVE_COLUMNS

        : RECEIVED_COLUMNS;

    // ========================================
    // User Interface
    // ========================================

    return (

        <div className="min-w-0 space-y-6 p-4 sm:p-6">

            {/* ========================================
                Page Header
            ======================================== */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold text-gray-900">

                    {po.po_number}

                    <StatusBadge status={po.status} />

                </h1>

                <div className="flex flex-wrap items-center gap-3">

                    <button
                        type="button"
                        onClick={() =>
                            navigate("/purchase-orders")
                        }
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >

                        <ArrowLeft size={16} />

                        Back to Purchase Orders

                    </button>

                    {isOpen && (

                        <>

                            <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {

                                    setSuccessMessage("");

                                    setShowCancel(true);

                                }}
                                className="h-10 cursor-pointer rounded-lg border border-red-300 bg-white px-4 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                                Cancel Remaining Products

                            </button>

                            <button
                                type="button"
                                disabled={
                                    isBusy ||
                                    !receipt.ready ||
                                    showCancel
                                }
                                onClick={handleReceive}
                                className="h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                                {isReceiving
                                    ? "Receiving..."
                                    : "Receive Products"}

                            </button>

                        </>

                    )}

                </div>

            </div>

            {/* ========================================
                Success and Error Messages
            ======================================== */}

            {(successMessage || serverError) && (

                <div
                    role={serverError ? "alert" : "status"}
                    className={`rounded-lg border p-4 text-sm ${
                        serverError

                            ? "border-red-200 bg-red-50 text-red-600"

                            : "border-green-200 bg-green-50 text-green-700"
                    }`}
                >

                    {serverError || successMessage}

                </div>

            )}

            {/* ========================================
                Purchase Order Information
            ======================================== */}

            <section
                className={`grid grid-cols-1 gap-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm md:grid-cols-2 ${
                    po.store_order
                        ? "xl:grid-cols-4"
                        : "xl:grid-cols-3"
                }`}
            >

                <InfoColumn title="Purchase Order">

                    <p>

                        PO Number:{" "}

                        <span className="font-mono">

                            {po.po_number}

                        </span>

                    </p>

                    <p>

                        Order Date:{" "}

                        {formatDate(po.order_date)}

                    </p>

                    {po.expected_date && (

                        <p>

                            Expected Delivery:{" "}

                            {formatDate(po.expected_date)}

                        </p>

                    )}

                    <p className="flex items-center gap-2">

                        Status:

                        <StatusBadge status={po.status} />

                    </p>

                    {po.invoices?.length > 0 && (

                        <p>

                            Purchase Invoices:{" "}

                            {po.invoices.map(
                                (invoice, index) => (

                                    <span key={invoice.id}>

                                        {index > 0 && ", "}

                                        <Link
                                            to={`/purchase-invoices/${invoice.id}`}
                                            className="font-medium text-blue-600 hover:underline"
                                        >

                                            {invoice.invoice_number}

                                        </Link>

                                    </span>

                                )
                            )}

                        </p>

                    )}

                </InfoColumn>

                {/* Vendor Details */}

                <InfoColumn title="Vendor Details">

                    <p className="font-semibold text-gray-900">

                        {po.vendor?.vendor_name || "—"}

                    </p>

                    <p>

                        {po.vendor?.contact_person || "—"}

                    </p>

                    <p>

                        {po.vendor?.phone || "—"}

                    </p>

                    <p className="break-all">

                        {po.vendor?.email || "—"}

                    </p>

                </InfoColumn>

                {/* Vendor Address */}

                <InfoColumn title="Vendor Address">

                    <p className="whitespace-pre-line break-words">

                        {po.vendor?.address || "—"}

                    </p>

                </InfoColumn>

                {/* Related Store Order */}

                {po.store_order && (

                    <InfoColumn title="For Store Order">

                        <Link
                            to={`/store-orders/${po.store_order.id}`}
                            className="font-medium text-blue-600 hover:underline"
                        >

                            {po.store_order.so_number}

                        </Link>

                    </InfoColumn>

                )}

            </section>

            {/* ========================================
                Products Table
            ======================================== */}

            <section className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                <div className="border-b border-gray-200 px-5 py-4">

                    <h2 className="font-semibold text-gray-900">

                        Products

                    </h2>

                </div>

                {receiveError && (

                    <div
                        role="alert"
                        className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >

                        {receiveError}

                    </div>

                )}

                <div className="overflow-x-auto">

                    <table
                        className={`w-full whitespace-nowrap text-left text-sm ${
                            isOpen
                                ? "min-w-[1350px]"
                                : "min-w-[1100px]"
                        }`}
                    >

                        {/* Table Header */}

                        <thead className="border-b border-gray-200 bg-gray-50">

                            <tr>

                                {columns.map((column, index) => (

                                    <th
                                        key={column}
                                        scope="col"
                                        className={`whitespace-nowrap px-3 py-3 font-semibold ${
                                            index === 0
                                                ? "text-left"
                                                : "text-right"
                                        } ${
                                            isOpen &&
                                            EDITABLE_COLUMNS.includes(column)

                                                ? "bg-blue-50 text-blue-700"

                                                : "text-gray-600"
                                        }`}
                                    >

                                        {column}

                                    </th>

                                ))}

                            </tr>

                        </thead>

                        {/* Table Body */}

                        <tbody className="divide-y divide-gray-100">

                            {po.items.map((item) => {

                                const canReceive =
                                    isOpen &&
                                    item.remaining_qty > 0;

                                const value =
                                    inputs[item.id] || {};

                                const line =
                                    receipt.lines.get(item.id);

                                const errors =
                                    line?.errors || {};

                                const lineError =
                                    Object.values(errors)[0];

                                const isFirst =
                                    item.id === firstReceivableId;

                                const border = (invalid) =>

                                    invalid

                                        ? "border-red-400"

                                        : "border-gray-300";

                                // GST Rate

                                const gstRate =
                                    getGstRate(item);

                                // Receiving or Received Quantity

                                const quantity = canReceive

                                    ? Number(line?.quantity ?? 0)

                                    : Number(item.received_qty ?? 0);

                                // Purchase Price

                                const price = canReceive

                                    ? Number(line?.price ?? 0)

                                    : Number(item.unit_price ?? 0);

                                // Discount Percentage

                                const discount = canReceive

                                    ? Number(line?.discount ?? 0)

                                    : Number(
                                        item.discount_percent ?? 0
                                    );

                                // Calculate Product Amounts

                                const {
                                    taxableAmount,
                                    taxAmount,
                                    totalAmount,
                                } = calculateLineAmounts(

                                    quantity,

                                    price,

                                    discount,

                                    gstRate

                                );

                                const showAmounts =
                                    !canReceive || !lineError;

                                return (

                                    <tr
                                        key={item.id}
                                        className="align-middle hover:bg-gray-50/60"
                                    >

                                        {/* 1. Product Name */}

                                        <td className="min-w-[180px] max-w-[240px] whitespace-normal px-3 py-3 font-medium text-gray-900">

                                            {item.product?.name || "—"}

                                            {lineError && (

                                                <p className="mt-1 text-xs font-normal text-red-600">

                                                    {lineError}

                                                </p>

                                            )}

                                        </td>

                                        {/* 2. Ordered Quantity */}

                                        <td className={CELL_CLASS}>

                                            {units(item.ordered_qty)}

                                        </td>

                                        {/* 3. Receiving / Received Quantity */}

                                        {isOpen ? (

                                            <td className={RECEIVE_CELL_CLASS}>

                                                {canReceive ? (

                                                    <input
                                                        ref={
                                                            isFirst
                                                                ? firstInputRef
                                                                : undefined
                                                        }
                                                        type="number"
                                                        min="0"
                                                        max={item.remaining_qty}
                                                        step="1"
                                                        aria-label={`Receiving quantity for ${item.product?.name}`}
                                                        value={value.quantity ?? ""}
                                                        disabled={isBusy}
                                                        onChange={(e) =>
                                                            setInput(
                                                                item.id,
                                                                "quantity",
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-24 ${INPUT_CLASS} ${border(
                                                            errors.quantity ||
                                                            errors.total
                                                        )}`}
                                                    />

                                                ) : (

                                                    <span className="text-gray-600">

                                                        {units(
                                                            item.received_qty ?? 0
                                                        )}

                                                    </span>

                                                )}

                                            </td>

                                        ) : (

                                            <td className={CELL_CLASS}>

                                                {units(quantity)}

                                            </td>

                                        )}

                                        {/* 4. Defective Quantity */}

                                        {isOpen && (

                                            <td className={RECEIVE_CELL_CLASS}>

                                                {canReceive ? (

                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={item.remaining_qty}
                                                        step="1"
                                                        aria-label={`Defective quantity for ${item.product?.name}`}
                                                        value={value.defective ?? ""}
                                                        disabled={isBusy}
                                                        onChange={(e) =>
                                                            setDefective(
                                                                item,
                                                                e.target.value
                                                            )
                                                        }
                                                        className={`w-24 ${INPUT_CLASS} ${border(
                                                            errors.defective ||
                                                            errors.total
                                                        )}`}
                                                    />

                                                ) : (

                                                    "—"

                                                )}

                                            </td>

                                        )}

                                        {/* 5. MRP */}

                                        <td className={`${CELL_CLASS} text-gray-600`}>

                                            {formatCurrency(
                                                item.product?.mrp ?? 0
                                            )}

                                        </td>

                                        {/* 6. Purchase Price */}

                                        <td
                                            className={
                                                isOpen

                                                    ? RECEIVE_CELL_CLASS

                                                    : `${CELL_CLASS} text-gray-600`
                                            }
                                        >

                                            {canReceive ? (

                                                <div
                                                    className={`ml-auto flex h-10 w-32 overflow-hidden rounded-lg border bg-white focus-within:border-blue-600 ${border(
                                                        errors.price
                                                    )}`}
                                                >

                                                    <span className="flex shrink-0 items-center border-r border-gray-300 bg-gray-50 px-2.5 text-gray-500">

                                                        ₹

                                                    </span>

                                                    <input
                                                        type="text"
                                                        inputMode="decimal"
                                                        aria-label={`Purchase price for ${item.product?.name}`}
                                                        value={value.price ?? ""}
                                                        disabled={isBusy}
                                                        onChange={(e) =>
                                                            setInput(
                                                                item.id,
                                                                "price",
                                                                e.target.value
                                                            )
                                                        }
                                                        className="min-w-0 w-full px-2.5 text-right text-sm outline-none disabled:bg-gray-100"
                                                    />

                                                </div>

                                            ) : (

                                                formatCurrency(price)

                                            )}

                                        </td>

                                        {/* 7. Discount Percentage */}

                                        <td
                                            className={
                                                isOpen

                                                    ? RECEIVE_CELL_CLASS

                                                    : `${CELL_CLASS} text-gray-600`
                                            }
                                        >

                                            {canReceive ? (

                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    aria-label={`Discount percent for ${item.product?.name}`}
                                                    value={value.discount ?? ""}
                                                    disabled={isBusy}
                                                    onChange={(e) =>
                                                        setInput(
                                                            item.id,
                                                            "discount",
                                                            e.target.value
                                                        )
                                                    }
                                                    className={`w-24 ${INPUT_CLASS} ${border(
                                                        errors.discount
                                                    )}`}
                                                />

                                            ) : (

                                                `${discount}%`

                                            )}

                                        </td>

                                        {/* 8. Taxable Amount */}

                                        <td className={`${CELL_CLASS} font-medium text-gray-700`}>

                                            {showAmounts

                                                ? formatCurrency(
                                                    taxableAmount
                                                )

                                                : "—"}

                                        </td>

                                        {/* 9. GST Percentage */}

                                        <td className={`${CELL_CLASS} text-gray-600`}>

                                            {gstRate}%

                                        </td>

                                        {/* 10. Tax Amount */}

                                        <td className={`${CELL_CLASS} text-gray-600`}>

                                            {showAmounts

                                                ? formatCurrency(
                                                    taxAmount
                                                )

                                                : "—"}

                                        </td>

                                        {/* 11. Total Amount */}

                                        <td className={`${CELL_CLASS} font-semibold text-gray-900`}>

                                            {showAmounts

                                                ? formatCurrency(
                                                    totalAmount
                                                )

                                                : "—"}

                                        </td>

                                    </tr>

                                );

                            })}

                            {/* Empty Products */}

                            {po.items.length === 0 && (

                                <tr>

                                    <td
                                        colSpan={columns.length}
                                        className="px-5 py-10 text-center text-gray-500"
                                    >

                                        No products found.

                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

            </section>

            {/* ========================================
                Receipt / Order Summary
            ======================================== */}

            <div className="flex justify-end">

                <section className="w-full max-w-md rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="border-b border-gray-200 px-5 py-4">

                        <h2 className="font-semibold text-gray-900">

                            {isOpen

                                ? "Receipt Summary"

                                : "Order Summary"}

                        </h2>

                    </div>

                    <div className="space-y-4 p-5">

                        {/* Subtotal */}

                        <SummaryRow
                            label="Subtotal"
                            value={formatCurrency(
                                totals.subtotal
                            )}
                        />

                        {/* Discount */}

                        {isOpen ? (

                            <div>

                                <div className="flex items-center justify-between gap-4">

                                    <label
                                        htmlFor="receipt-discount"
                                        className="text-sm text-gray-600"
                                    >

                                        Discount

                                    </label>

                                    <div
                                        className={`flex h-10 w-36 overflow-hidden rounded-lg border focus-within:border-blue-600 ${
                                            receipt.discountError

                                                ? "border-red-400"

                                                : "border-gray-300"
                                        }`}
                                    >

                                        <span className="flex shrink-0 items-center border-r border-gray-300 bg-gray-50 px-3 text-sm text-gray-500">

                                            ₹

                                        </span>

                                        <input
                                            id="receipt-discount"
                                            type="text"
                                            inputMode="decimal"
                                            aria-label="Receipt discount"
                                            value={receiveDiscount}
                                            disabled={isBusy}
                                            onChange={(e) =>
                                                setReceiveDiscount(
                                                    e.target.value
                                                )
                                            }
                                            className="min-w-0 w-full px-3 text-right text-sm outline-none disabled:bg-gray-100"
                                        />

                                    </div>

                                </div>

                                {receipt.discountError && (

                                    <p className="mt-1 text-right text-xs text-red-600">

                                        {receipt.discountError}

                                    </p>

                                )}

                            </div>

                        ) : (

                            <SummaryRow
                                label="Discount"
                                value={formatCurrency(
                                    Number(po.discount ?? 0)
                                )}
                            />

                        )}

                        <div className="border-t border-gray-100" />

                        {/* Taxable Amount */}

                        <SummaryRow
                            label="Taxable Amount"
                            value={formatCurrency(
                                totals.taxableAmount
                            )}
                        />

                        {/* GST */}

                        {po.is_inter_state ? (

                            <SummaryRow
                                label="IGST"
                                value={formatCurrency(
                                    totals.igst
                                )}
                            />

                        ) : (

                            <>

                                <SummaryRow
                                    label="CGST"
                                    value={formatCurrency(
                                        totals.cgst
                                    )}
                                />

                                <SummaryRow
                                    label="SGST"
                                    value={formatCurrency(
                                        totals.sgst
                                    )}
                                />

                            </>

                        )}

                        {/* Grand Total */}

                        <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-4">

                            <span className="font-semibold text-gray-900">

                                Total (with GST)

                            </span>

                            <span className="text-xl font-bold tabular-nums text-gray-900">

                                {formatCurrency(
                                    totals.grandTotal
                                )}

                            </span>

                        </div>

                    </div>

                </section>

            </div>

            {/* ========================================
                Cancel Purchase Order Modal
            ======================================== */}

            {showCancel && (

                <CancelPurchaseOrderModal
                    order={po}
                    onClose={() => setShowCancel(false)}
                    onSuccess={(updated) => {

                        setShowCancel(false);

                        setSuccessMessage(

                            updated.status === "Cancelled"

                                ? `${updated.po_number} cancelled.`

                                : `Remaining products on ${updated.po_number} cancelled. Received products stay in inventory.`

                        );

                        setLoading(true);

                        setRefreshKey(
                            (previous) => previous + 1
                        );

                    }}
                />

            )}

        </div>

    );

}