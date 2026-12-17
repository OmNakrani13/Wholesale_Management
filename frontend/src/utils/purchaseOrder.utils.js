export const formatCurrency = (amount) => {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,

    }).format(Number(amount) || 0);

};


export const getToday = () => {

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",

    }).formatToParts(new Date());

    const getPart = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

};


export const EMPTY_ITEM = {

    product_id: "",
    quantity: 1,
    purchase_price: "",

};


export const roundMoney = (amount) => {

    return Math.round(
        (amount + Number.EPSILON) * 100
    ) / 100;

};


const safeNumber = (value) => {

    const number = Number(value);

    return Number.isFinite(number)
        ? Math.max(0, number)
        : 0;

};


export const calculateOrderSummary = (

    items = [],
    vendorProducts = [],
    discount = 0,
    isInterState = false

) => {

    const lines = items.map((item) => {

        const vendorProduct = vendorProducts.find(

            (vp) =>
                String(vp.product_id) ===
                String(item.product_id)

        );

        const quantity = safeNumber(item.quantity);

        const purchasePrice = safeNumber(
            item.purchase_price
        );

        const gstRate = safeNumber(
            vendorProduct?.product?.gst_rate
        );

        const lineTotal = roundMoney(
            quantity * purchasePrice
        );

        return {

            quantity,
            purchasePrice,
            gstRate,
            lineTotal,

        };

    });


    const totalQuantity = lines.reduce(

        (total, line) => total + line.quantity,

        0

    );


    const subtotal = roundMoney(

        lines.reduce(
            (total, line) => total + line.lineTotal,
            0
        )

    );


    const discountAmount = roundMoney(

        Math.min(
            safeNumber(discount),
            subtotal
        )

    );


    const taxableAmount = roundMoney(
        subtotal - discountAmount
    );


    // Distribute discount proportionally
    // across all order items.

    let allocatedDiscount = 0;

    const lastPositiveIndex = lines.reduce(

        (last, line, index) =>
            line.lineTotal > 0 ? index : last,

        -1

    );


    const totalGST = roundMoney(

        lines.reduce((total, line, index) => {

            if (!subtotal || !line.lineTotal) {
                return total;
            }

            const lineDiscount =
                index === lastPositiveIndex

                    ? roundMoney(
                        discountAmount - allocatedDiscount
                    )

                    : Math.min(
                        roundMoney(
                            discountAmount *
                            line.lineTotal /
                            subtotal
                        ),
                        roundMoney(
                            discountAmount - allocatedDiscount
                        )
                    );

            allocatedDiscount = roundMoney(
                allocatedDiscount + lineDiscount
            );

            const lineTaxable = roundMoney(
                line.lineTotal - lineDiscount
            );

            const lineGST = roundMoney(
                lineTaxable * line.gstRate / 100
            );

            return total + lineGST;

        }, 0)

    );


    const cgst = isInterState
        ? 0
        : roundMoney(totalGST / 2);

    const sgst = isInterState
        ? 0
        : roundMoney(totalGST - cgst);

    const igst = isInterState
        ? totalGST
        : 0;


    const grandTotal = roundMoney(

        taxableAmount + cgst + sgst + igst

    );


    return {

        totalItems: items.filter(
            (item) => item.product_id
        ).length,

        totalQuantity,

        subtotal,

        discount: discountAmount,

        taxableAmount,

        cgst,

        sgst,

        igst,

        totalGST,

        grandTotal,

    };

};