import { useEffect, useState } from "react";

import {
    useNavigate,
    useParams,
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

import { getStores } from "../services/store.service";

import { getInventory } from "../services/inventory.service";

import { getProfile } from "../services/profile.service";

import {
    getStoreOrderById,
    createStoreOrder,
    updateStoreOrder,
} from "../services/storeOrder.service";

import { storeOrderSchema } from "../schemas/storeOrder.schema";

import { getToday } from "../utils/purchaseOrder.utils";

import {
    EMPTY_STORE_ITEM,
    calculateStoreOrderSummary,
    isInterStateGst,
    toDateInput,
} from "../utils/storeOrder.utils";

import StoreOrderItems from "../components/storeOrders/StoreOrderItems";

import StoreOrderSummary from "../components/storeOrders/StoreOrderSummary";


const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600 disabled:bg-gray-100";

const LABEL_CLASS =
    "mb-2 block text-sm font-medium text-gray-700";


// ========================================
// Create Store Order (also edits a Pending order)
// ========================================

export default function CreateStoreOrder() {

    const navigate = useNavigate();

    const { id } = useParams();

    const [searchParams] = useSearchParams();

    const isEdit = Boolean(id);

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [stores, setStores] = useState([]);

    const [products, setProducts] = useState([]);

    const [ourGstNumber, setOurGstNumber] = useState("");

    // The order being edited.
    const [order, setOrder] = useState(null);

    const [loading, setLoading] = useState(true);

    const [loadError, setLoadError] = useState("");


    // ========================================
    // React Hook Form
    // ========================================

    const {
        register,
        control,
        handleSubmit,
        getValues,
        setValue,
        setError,
        clearErrors,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({

        resolver: zodResolver(storeOrderSchema),

        defaultValues: {

            store_id: searchParams.get("store") || "",

            order_date: getToday(),

            delivery_address: "",

            notes: "",

            discount: "0.00",

            items: [{ ...EMPTY_STORE_ITEM }],

        },

    });

    const { fields, append, remove } = useFieldArray({

        control,

        name: "items",

    });

    const storeId = useWatch({ control, name: "store_id" });

    const items = useWatch({ control, name: "items" }) || [];

    const discount = useWatch({ control, name: "discount" });

    const selectedStore = stores.find(
        (store) => String(store.id) === String(storeId)
    );


    // ========================================
    // Load Stores, Products, our GSTIN (and the order)
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const load = async () => {

            try {

                setLoading(true);

                setLoadError("");

                const [storeResult, inventoryResult, profileResult, orderResult] =
                    await Promise.all([

                        getStores(controller.signal),

                        getInventory(controller.signal),

                        getProfile(controller.signal),

                        isEdit
                            ? getStoreOrderById(id, controller.signal)
                            : Promise.resolve(null),

                    ]);

                if (controller.signal.aborted) return;

                if (
                    !Array.isArray(storeResult?.stores) ||
                    !Array.isArray(inventoryResult?.inventory)
                ) {

                    throw new Error("Invalid server response");

                }

                const existing = orderResult?.store_order || null;

                if (existing && existing.status !== "Pending") {

                    navigate(`/store-orders/${id}`, { replace: true });

                    return;

                }

                setStores(storeResult.stores);

                // Active products, plus products already on the order being edited.
                setProducts(

                    inventoryResult.inventory.filter(
                        (product) =>
                            product.status === "Active" ||
                            existing?.items.some((item) => item.product_id === product.id)
                    )

                );

                setOurGstNumber(profileResult?.user?.gst_number || "");

                // Opened with ?store=: start with that store's delivery address.
                const preset = storeResult.stores.find(
                    (store) => String(store.id) === getValues("store_id")
                );

                if (!existing && preset && !getValues("delivery_address")) {

                    setValue("delivery_address", preset.delivery_address);

                }

                if (existing) {

                    setOrder(existing);

                    reset({

                        store_id: String(existing.store_id),

                        order_date: toDateInput(existing.order_date),

                        delivery_address: existing.delivery_address,

                        notes: existing.notes || "",

                        discount: existing.discount.toFixed(2),

                        items: existing.items.map((item) => ({

                            product_id: String(item.product_id),

                            quantity: item.quantity,

                            discount_percent: String(item.discount_percent),

                        })),

                    });

                }

            } catch (error) {

                if (controller.signal.aborted || error.name === "AbortError") return;

                setLoadError(error.message || "Failed to load store order form");

            } finally {

                if (!controller.signal.aborted) setLoading(false);

            }

        };

        load();

        return () => controller.abort();

    }, [authLoading, isEdit, id, navigate, reset, getValues, setValue]);


    // ========================================
    // Prices: products already on the order keep their price,
    // a newly added product takes the product-master price.
    // ========================================

    const priceOf = (productId) => {

        const existing = order?.items.find(
            (item) => String(item.product_id) === String(productId)
        );

        if (existing) return existing;

        const product = products.find(
            (p) => String(p.id) === String(productId)
        );

        return product
            ? {
                unit_price: product.selling_price,
                gst_rate: product.gst_rate,
                mrp: product.mrp,
            }
            : null;

    };

    const lines = items

        .filter((item) => item.product_id && priceOf(item.product_id))

        .map((item) => {

            const price = priceOf(item.product_id);

            return {

                quantity: item.quantity,

                discount_percent: item.discount_percent,

                unit_price: price.unit_price,

                gst_rate: price.gst_rate,

                mrp: price.mrp,

            };

        });

    const isInterState = isInterStateGst(ourGstNumber, selectedStore?.gst_number);

    const summary = calculateStoreOrderSummary(lines, discount, isInterState);


    // ========================================
    // Store Change: fill the delivery address
    // ========================================

    const storeField = register("store_id");

    const handleStoreChange = (e) => {

        storeField.onChange(e);

        const store = stores.find(
            (s) => String(s.id) === e.target.value
        );

        setValue("delivery_address", store?.delivery_address || "", {
            shouldValidate: Boolean(store),
        });

    };


    // ========================================
    // Save
    // ========================================

    const onSubmit = async (data) => {

        clearErrors("root");

        if (Number(data.discount) > summary.subtotal) {

            setError("discount", {
                type: "manual",
                message: "Discount cannot exceed subtotal",
            });

            return;

        }

        const payload = {

            store_id: Number(data.store_id),

            order_date: data.order_date,

            delivery_address: data.delivery_address,

            notes: data.notes,

            discount: data.discount,

            items: data.items.map((item) => ({

                product_id: Number(item.product_id),

                quantity: Number(item.quantity),

                discount_percent: Number(item.discount_percent),

            })),

        };

        try {

            const result = isEdit
                ? await updateStoreOrder(id, payload)
                : await createStoreOrder(payload);

            const saved = result.store_order;

            if (!saved?.id) {

                throw new Error("Invalid store order response");

            }

            navigate(`/store-orders/${saved.id}`, {

                replace: true,

                state: {
                    successMessage: isEdit
                        ? `${saved.so_number} updated.`
                        : `Store order ${saved.so_number} created.`,
                },

            });

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach(({ field, message }) => {

                    if (/^(store_id|order_date|delivery_address|notes|discount|items\.\d+\.(product_id|quantity|discount_percent))$/.test(field)) {

                        setError(field, { type: "server", message });

                    }

                });

            }

            setError("root.server", {
                type: "server",
                message: error.message || "Failed to save store order",
            });

        }

    };


    const backTo = isEdit ? `/store-orders/${id}` : "/store-orders";

    const busy = loading || authLoading || isSubmitting;


    // ========================================
    // Render UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <h1 className="text-2xl font-bold text-gray-900">

                    {isEdit
                        ? `Edit Store Order${order ? ` · ${order.so_number}` : ""}`
                        : "Create Store Order"}

                </h1>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => navigate(backTo)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >

                    <ArrowLeft size={16} />

                    {isEdit ? "Back to Store Order" : "Back to Store Orders"}

                </button>

            </div>


            {(errors.root?.server?.message || loadError) && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {errors.root?.server?.message || loadError}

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

                    <div className="space-y-5 p-5">

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

                            <div>

                                <label className={LABEL_CLASS}>

                                    Order Number

                                </label>

                                <input
                                    type="text"
                                    value={order?.so_number || "Auto-generated"}
                                    readOnly
                                    className={`${INPUT_CLASS} bg-gray-50 font-mono`}
                                />

                            </div>


                            <div>

                                <label htmlFor="order_date" className={LABEL_CLASS}>

                                    Order Date

                                    <span className="ml-1 text-red-500">*</span>

                                </label>

                                <input
                                    id="order_date"
                                    type="date"
                                    disabled={busy}
                                    {...register("order_date")}
                                    className={INPUT_CLASS}
                                />

                                {errors.order_date && (

                                    <p className="mt-1 text-xs text-red-600">

                                        {errors.order_date.message}

                                    </p>

                                )}

                            </div>


                            <div>

                                <label htmlFor="store_id" className={LABEL_CLASS}>

                                    Select Store

                                    <span className="ml-1 text-red-500">*</span>

                                </label>

                                <select
                                    id="store_id"
                                    disabled={busy}
                                    {...storeField}
                                    onChange={handleStoreChange}
                                    className={INPUT_CLASS}
                                >

                                    <option value="">

                                        {loading ? "Loading stores..." : "Select a store"}

                                    </option>

                                    {stores.map((store) => (

                                        <option key={store.id} value={String(store.id)}>

                                            {store.store_name}

                                        </option>

                                    ))}

                                </select>

                                {errors.store_id && (

                                    <p className="mt-1 text-xs text-red-600">

                                        {errors.store_id.message}

                                    </p>

                                )}

                            </div>

                        </div>


                        {/* Selected Store */}

                        {selectedStore && (

                            <div className="grid grid-cols-1 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-2 xl:grid-cols-5">

                                {[
                                    ["Owner", selectedStore.owner_name],
                                    ["Phone", selectedStore.phone],
                                    ["Email", selectedStore.email],
                                    ["GST", selectedStore.gst_number || "—"],
                                    ["Billing Address", selectedStore.billing_address],
                                ].map(([label, value]) => (

                                    <div key={label} className="min-w-0">

                                        <p className="text-xs text-gray-500">{label}</p>

                                        <p className={`mt-1 wrap-break-word font-medium text-gray-900 ${label === "GST" ? "font-mono" : ""}`}>

                                            {value}

                                        </p>

                                    </div>

                                ))}

                            </div>

                        )}


                        <div>

                            <label htmlFor="delivery_address" className={LABEL_CLASS}>

                                Delivery Address

                                <span className="ml-1 text-red-500">*</span>

                            </label>

                            <textarea
                                id="delivery_address"
                                rows={2}
                                disabled={busy}
                                {...register("delivery_address")}
                                className={`${INPUT_CLASS} resize-y`}
                            />

                            {errors.delivery_address && (

                                <p className="mt-1 text-xs text-red-600">

                                    {errors.delivery_address.message}

                                </p>

                            )}

                        </div>

                    </div>

                </section>


                {/* ========================================
                    Products
                ======================================== */}

                <StoreOrderItems
                    fields={fields}
                    items={items}
                    register={register}
                    append={append}
                    remove={remove}
                    errors={errors}
                    products={products}
                    priceOf={priceOf}
                    loading={loading}
                    disabled={busy}
                />


                {/* ========================================
                    Notes and Order Summary
                ======================================== */}

                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">

                    <section className="rounded-xl border border-gray-200 bg-white shadow-sm xl:col-span-2">

                        <div className="border-b border-gray-200 px-5 py-4">

                            <h2 className="font-semibold text-gray-900">

                                Notes

                            </h2>

                        </div>

                        <div className="p-5">

                            <textarea
                                rows={6}
                                aria-label="Store order notes"
                                placeholder="Add notes for this order"
                                disabled={busy}
                                {...register("notes")}
                                className={`${INPUT_CLASS} resize-y`}
                            />

                            {errors.notes && (

                                <p className="mt-1 text-xs text-red-600">

                                    {errors.notes.message}

                                </p>

                            )}

                        </div>

                    </section>

                    <StoreOrderSummary
                        summary={summary}
                        isInterState={isInterState}
                        register={register}
                        errors={errors}
                        disabled={busy}
                    />

                </div>


                {/* ========================================
                    Form Actions
                ======================================== */}

                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">

                    <div className="flex flex-wrap items-center justify-end gap-3">

                        <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => navigate(backTo)}
                            className="cursor-pointer rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >

                            Cancel

                        </button>

                        <button
                            type="submit"
                            disabled={busy || Boolean(loadError)}
                            className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            {isSubmitting
                                ? "Saving..."
                                : isEdit
                                    ? "Save Changes"
                                    : "Create Order"}

                        </button>

                    </div>

                </section>

            </form>

        </div>

    );

}
