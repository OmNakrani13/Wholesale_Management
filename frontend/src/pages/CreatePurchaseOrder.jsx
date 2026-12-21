import {

    useEffect,
    useState,

} from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {

    useForm,
    useFieldArray,
    useWatch,

} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { ArrowLeft } from "lucide-react";


import { useAuth } from "../contexts/AuthContext";

import {
    getVendors,
} from "../services/vendor.service";

import {
    getVendorProducts,
} from "../services/vendorProduct.service";


import {

    createPurchaseOrder,

} from "../services/purchaseOrder.service";


import {

    purchaseOrderSchema,

} from "../schemas/purchaseOrder.schema";


import {

    EMPTY_ITEM,
    getToday,
    calculateOrderSummary,

} from "../utils/purchaseOrder.utils";

import { isInterStateGst } from "../utils/storeOrder.utils";

import { getProfile } from "../services/profile.service";

import { getPurchasePlan } from "../services/purchasePlanning.service";


import PurchaseOrderItems from "../components/purchaseOrders/PurchaseOrderItems";

import PurchaseOrderSummary from "../components/purchaseOrders/PurchaseOrderSummary";



const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600 disabled:bg-gray-100";


const LABEL_CLASS =
    "mb-2 block text-sm font-medium text-gray-700";


export default function CreatePurchaseOrder() {

    const navigate = useNavigate();

    const {

        accessToken,

        loading: authLoading,

    } = useAuth();


    // ========================================
    // States
    // ========================================

    const [vendors, setVendors] = useState([]);

    const [vendorProducts, setVendorProducts] =
        useState([]);

    const [loadedVendorId, setLoadedVendorId] =
        useState("");

    const [loadingVendors, setLoadingVendors] =
        useState(true);

    const [loadingProducts, setLoadingProducts] =
        useState(false);

    const [vendorError, setVendorError] =
        useState("");

    const [productError, setProductError] =
        useState("");

    // Our GSTIN; with the vendor's it decides CGST + SGST or IGST.
    const [ourGstNumber, setOurGstNumber] =
        useState("");

    // ?vendor=ID preselects a vendor; &from=planning also fills in
    // the purchase plan's products for that vendor (done once).
    const [searchParams] = useSearchParams();

    const presetVendorId = searchParams.get("vendor") || "";

    const fromPlanning = searchParams.get("from") === "planning";

    const [presetDone, setPresetDone] =
        useState(false);


    // ========================================
    // React Hook Form
    // ========================================

    const {

        register,

        control,

        handleSubmit,

        setValue,

        setError,

        clearErrors,

        formState: {

            errors,

            isSubmitting,

        },

    } = useForm({

        resolver: zodResolver(purchaseOrderSchema),

        defaultValues: {

            vendor_id: "",

            order_date: getToday(),

            expected_date: "",

            notes: "",

            discount: "0.00",

            items: [{ ...EMPTY_ITEM }],

        },

    });


    // ========================================
    // Dynamic Product Rows
    // ========================================

    const {

        fields,

        append,

        remove,

        replace,

    } = useFieldArray({

        control,

        name: "items",

    });


    // ========================================
    // Watch Form Values
    // ========================================

    const vendorId = useWatch({

        control,

        name: "vendor_id",

    });


    const orderDate = useWatch({

        control,

        name: "order_date",

    });


    const items = useWatch({

        control,

        name: "items",

    }) || [];


    const discount = useWatch({

        control,

        name: "discount",

    });


    const selectedVendor = vendors.find(

        (vendor) =>
            String(vendor.id) === String(vendorId)

    );


    const isInterState = isInterStateGst(
        ourGstNumber,
        selectedVendor?.gst_number
    );


    // Only use products belonging to the
    // currently selected vendor.

    const currentVendorProducts =

        loadedVendorId === vendorId

            ? vendorProducts

            : [];


    // ========================================
    // Calculate Order Summary
    // ========================================

    const summary = calculateOrderSummary(

        items,

        currentVendorProducts,

        discount,

        isInterState

    );


    // ========================================
    // Fetch Vendors
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();
        
        if (!accessToken) {

            setVendors([]);

            setLoadingVendors(false);

            setVendorError("Authentication required.");

            return;

        }


        let active = true;


        const fetchVendors = async () => {

            setLoadingVendors(true);

            setVendorError("");

            try {

                const [result, profile] = await Promise.all([

                    getVendors(controller.signal),

                    getProfile(controller.signal),

                ]);


                if (!active) return;


                setOurGstNumber(profile?.user?.gst_number || "");


                if (!Array.isArray(result.vendors)) {

                    throw new Error(
                        "Invalid vendor response"
                    );

                }


                // Only active vendors can receive new orders.

                setVendors(

                    result.vendors.filter(

                        (vendor) => vendor.status === "Active"

                    )

                );

            } catch (error) {

                if (active) {

                    setVendorError(
                        error.message ||
                        "Failed to fetch vendors"
                    );

                }

            } finally {

                if (active) {

                    setLoadingVendors(false);

                }

            }

        };


        fetchVendors();


        return () => {

            active = false;

        };

    }, [accessToken, authLoading]);


    // ========================================
    // Fetch Selected Vendor Products
    // ========================================

    useEffect(() => {

        if (!vendorId || !accessToken) {

            setVendorProducts([]);

            setLoadedVendorId("");

            setLoadingProducts(false);

            return;

        }


        const controller = new AbortController();

        let active = true;


        const fetchProducts = async () => {

            setLoadingProducts(true);

            setProductError("");

            setVendorProducts([]);

            setLoadedVendorId("");


            try {

                const result = await getVendorProducts(

                    vendorId,

                    controller.signal

                );


                if (!active) return;


                if (!Array.isArray(result.products)) {

                    throw new Error(
                        "Invalid vendor products response"
                    );

                }


                const activeProducts = result.products.filter(

                    (vp) =>

                        vp.is_active &&

                        vp.product?.status === "Active"

                );


                setVendorProducts(activeProducts);

                setLoadedVendorId(vendorId);

            } catch (error) {

                if (
                    active &&
                    error.name !== "AbortError"
                ) {

                    setProductError(

                        error.message ||
                        "Failed to fetch vendor products"

                    );

                }

            } finally {

                if (active) {

                    setLoadingProducts(false);

                }

            }

        };


        fetchProducts();


        return () => {

            active = false;

            controller.abort();

        };

    }, [vendorId, accessToken]);


    // ========================================
    // Fill From Purchase Planning
    // ========================================

    useEffect(() => {

        if (presetDone || loadingVendors || !presetVendorId) return;

        let active = true;

        const controller = new AbortController();


        const applyPreset = async () => {

            try {

                // Only an active vendor can be preselected.
                const vendorExists = vendors.some(
                    (vendor) => String(vendor.id) === presetVendorId
                );

                if (!vendorExists) return;

                let group = null;

                if (fromPlanning) {

                    const result = await getPurchasePlan(controller.signal);

                    if (!active) return;

                    group = result.plan?.groups?.find(
                        (g) => String(g.vendor.id) === presetVendorId
                    ) || null;

                }

                setValue(
                    "vendor_id",
                    presetVendorId,
                    { shouldValidate: true }
                );

                if (group) {

                    // Products, quantities and prices the plan suggests.
                    replace(
                        group.rows.map((row) => ({
                            product_id: String(row.product_id),
                            quantity: row.to_order,
                            purchase_price: Number(row.price).toFixed(2),
                        }))
                    );

                    // Same reason the plan shows:
                    // "For store orders SO-1, SO-2 and min stock"
                    const reasons = [];

                    if (group.store_orders.length) {
                        reasons.push(
                            `store orders ${group.store_orders
                                .map((order) => order.so_number)
                                .join(", ")}`
                        );
                    }

                    if (group.restock) {
                        reasons.push("min stock");
                    }

                    if (reasons.length) {
                        setValue("notes", `For ${reasons.join(" and ")}`);
                    }

                }

            } catch (error) {

                if (active && error.name !== "AbortError") {

                    setVendorError(
                        error.message ||
                        "Failed to load the purchase plan"
                    );

                }

            } finally {

                if (active) {
                    setPresetDone(true);
                }

            }

        };


        applyPreset();


        return () => {

            active = false;

            controller.abort();

        };

    }, [
        presetDone,
        loadingVendors,
        presetVendorId,
        fromPlanning,
        vendors,
        setValue,
        replace,
    ]);


    // ========================================
    // Handle Vendor Change
    // ========================================

    const handleVendorChange = (e) => {

        const newVendorId = e.target.value;


        // Prevent accidental loss of entered products.

        if (

            items.some((item) => item.product_id) &&

            !window.confirm(
                "Changing the vendor will remove the selected products. Continue?"
            )

        ) {

            return;

        }


        setValue(

            "vendor_id",

            newVendorId,

            {
                shouldValidate: true,
                shouldDirty: true,
            }

        );


        // Reset previously selected vendor products.

        replace([{ ...EMPTY_ITEM }]);


        setValue("discount", "0.00");

        setVendorProducts([]);

        setLoadedVendorId("");

        setProductError("");

        clearErrors(["items", "discount", "root"]);

    };


    // ========================================
    // Create Purchase Order
    // ========================================

    const onSubmit = async (data) => {

        clearErrors("root");


        try {

            if (!accessToken) {

                throw new Error(
                    "Authentication required"
                );

            }


            if (

                loadingProducts ||

                loadedVendorId !== data.vendor_id

            ) {

                throw new Error(
                    "Please wait for vendor products to load"
                );

            }


            if (!selectedVendor) {

                throw new Error(
                    "Please select an active vendor"
                );

            }


            // Validate products against selected vendor.

            for (const item of data.items) {

                const validProduct =
                    currentVendorProducts.some(

                        (vp) =>

                            String(vp.product_id) ===

                            String(item.product_id)

                    );


                if (!validProduct) {

                    throw new Error(

                        "One or more products do not belong to the selected vendor"

                    );

                }

            }


            // GST data must be available.

            const missingGST = data.items.some((item) => {

                const vp = currentVendorProducts.find(

                    (product) =>

                        String(product.product_id) ===

                        String(item.product_id)

                );

                return vp?.product?.gst_rate == null;

            });


            if (missingGST) {

                throw new Error(
                    "GST information is missing for one or more products"
                );

            }


            // Prepare backend request body.

            const payload = {

                vendor_id: Number(data.vendor_id),

                order_date: data.order_date,

                expected_date: data.expected_date || null,

                notes: data.notes || null,

                discount: data.discount,

                items: data.items.map((item) => ({

                    product_id: Number(item.product_id),

                    quantity: Number(item.quantity),

                    purchase_price: item.purchase_price,

                })),

            };


            const result = await createPurchaseOrder(

                payload

            );


            if (!result.purchase_order?.id) {

                throw new Error(
                    "Invalid purchase order response"
                );

            }


            navigate("/purchase-orders", {

                replace: true,

                state: {

                    successMessage:
                        "Purchase order created successfully",

                },

            });

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach(({ field, message }) => {

                    const validField =

                        /^(vendor_id|order_date|expected_date|notes|discount|items\.\d+\.(product_id|quantity|purchase_price))$/.test(field);

                    if (validField) {

                        setError(field, {

                            type: "server",

                            message,

                        });

                    }

                });

            }


            setError("root.server", {

                type: "server",

                message:

                    error.message ||

                    "Failed to create purchase order",

            });

        }

    };


    // ========================================
    // Render UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">

                    Create Purchase Order

                </h1>


                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                        navigate("/purchase-orders")
                    }
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >

                    <ArrowLeft size={16} />

                    Back to Purchase Orders

                </button>

            </div>


            {/* Server Errors */}

            {(errors.root?.server?.message ||
                vendorError ||
                productError) && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {errors.root?.server?.message ||
                        vendorError ||
                        productError}

                </div>

            )}


            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-6"
                noValidate
            >

                {/* ========================================
                    Order Details
                ======================================== */}

                <section className="rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="border-b border-gray-200 px-5 py-4">

                        <h2 className="font-semibold text-gray-900">

                            Order Details

                        </h2>

                    </div>


                    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Purchase Order Number */}

                        <div>

                            <label className={LABEL_CLASS}>

                                Purchase Order Number

                            </label>

                            <input
                                type="text"
                                value="Auto-generated"
                                readOnly
                                className={`${INPUT_CLASS} bg-gray-50 font-mono`}
                            />

                        </div>


                        {/* Order Date */}

                        <div>

                            <label
                                htmlFor="order_date"
                                className={LABEL_CLASS}
                            >

                                Order Date

                                <span className="ml-1 text-red-500">*</span>

                            </label>

                            <input
                                id="order_date"
                                type="date"
                                disabled={isSubmitting}
                                {...register("order_date")}
                                className={INPUT_CLASS}
                            />


                            {errors.order_date && (

                                <p className="mt-1 text-xs text-red-600">

                                    {errors.order_date.message}

                                </p>

                            )}

                        </div>


                        {/* Vendor Selection */}

                        <div>

                            <label
                                htmlFor="vendor_id"
                                className={LABEL_CLASS}
                            >

                                Select Vendor

                                <span className="ml-1 text-red-500">*</span>

                            </label>


                            <select
                                id="vendor_id"
                                {...register("vendor_id")}
                                value={vendorId || ""}
                                onChange={handleVendorChange}
                                disabled={
                                    loadingVendors ||
                                    authLoading ||
                                    isSubmitting
                                }
                                className={INPUT_CLASS}
                            >

                                <option value="">

                                    {loadingVendors

                                        ? "Loading vendors..."

                                        : "Select a vendor"}

                                </option>


                                {vendors.map((vendor) => (

                                    <option
                                        key={vendor.id}
                                        value={String(vendor.id)}
                                    >

                                        {vendor.vendor_name}

                                    </option>

                                ))}

                            </select>


                            {errors.vendor_id && (

                                <p className="mt-1 text-xs text-red-600">

                                    {errors.vendor_id.message}

                                </p>

                            )}

                        </div>


                        {/* Expected Delivery Date */}

                        <div>

                            <label
                                htmlFor="expected_date"
                                className={LABEL_CLASS}
                            >

                                Expected Delivery Date

                                <span className="ml-1 text-xs font-normal text-gray-400">

                                    (optional)

                                </span>

                            </label>


                            <input
                                id="expected_date"
                                type="date"
                                min={orderDate || undefined}
                                disabled={isSubmitting}
                                {...register("expected_date")}
                                className={INPUT_CLASS}
                            />


                            {errors.expected_date && (

                                <p className="mt-1 text-xs text-red-600">

                                    {errors.expected_date.message}

                                </p>

                            )}

                        </div>

                    </div>

                </section>


                {/* ========================================
                    Products
                ======================================== */}

                <PurchaseOrderItems

                    fields={fields}

                    items={items}

                    register={register}

                    setValue={setValue}

                    append={append}

                    remove={remove}

                    errors={errors}

                    vendor={selectedVendor}

                    vendorProducts={currentVendorProducts}

                    loading={loadingProducts}

                    disabled={isSubmitting}

                />


                {/* ========================================
                    Notes and Order Summary
                ======================================== */}

                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">

                    {/* Notes */}

                    <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-span-2">

                        <div className="border-b border-gray-200 px-5 py-4">

                            <h2 className="font-semibold text-gray-900">

                                Notes

                            </h2>

                        </div>


                        <div className="space-y-5 p-5">

                            <textarea
                                rows={6}
                                aria-label="Purchase order notes"
                                placeholder="Add notes for this order"
                                disabled={isSubmitting}
                                {...register("notes")}
                                className={`${INPUT_CLASS} resize-y`}
                            />


                            {errors.notes && (

                                <p className="text-xs text-red-600">

                                    {errors.notes.message}

                                </p>

                            )}


                            {/* GST Preview Type */}

                            <div>

                                <label
                                    htmlFor="tax_type"
                                    className={LABEL_CLASS}
                                >

                                    GST Type (Preview)

                                </label>


                                <input
                                    id="tax_type"
                                    type="text"
                                    readOnly
                                    value={
                                        isInterState
                                            ? "Inter-state (IGST)"
                                            : "Intra-state (CGST + SGST)"
                                    }
                                    className={`${INPUT_CLASS} bg-gray-50`}
                                />

                                <p className="mt-1 text-xs text-gray-500">

                                    Decided by the vendor's GST number.

                                </p>

                            </div>

                        </div>

                    </section>


                    {/* Order Summary */}

                    <PurchaseOrderSummary

                        summary={summary}

                        register={register}

                        errors={errors}

                        isInterState={isInterState}

                        disabled={isSubmitting}

                    />

                </div>


                {/* ========================================
                    Form Actions
                ======================================== */}

                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        {/* Status */}

                        <div className="flex items-center gap-2">

                            <span className="text-sm text-gray-600">

                                Status:

                            </span>


                            <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700">

                                Pending

                            </span>

                        </div>


                        {/* Buttons */}

                        <div className="flex flex-wrap items-center gap-3">

                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() =>
                                    navigate("/purchase-orders")
                                }
                                className="cursor-pointer rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >

                                Cancel

                            </button>


                            <button
                                type="submit"
                                disabled={

                                    isSubmitting ||

                                    authLoading ||

                                    loadingVendors ||

                                    loadingProducts ||

                                    !accessToken ||

                                    !vendorId ||

                                    currentVendorProducts.length === 0

                                }
                                className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                                {isSubmitting

                                    ? "Creating Purchase Order..."

                                    : "Create Purchase Order"}

                            </button>

                        </div>

                    </div>

                </section>

            </form>

        </div>

    );

}