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

};


export const roundMoney = (amount) => {

    return Math.round(
        (amount + Number.EPSILON) * 100
    ) / 100;

};
