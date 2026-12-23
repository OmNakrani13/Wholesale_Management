import {

    useEffect,
    useState,

} from "react";

import {
    useNavigate,
    useLocation,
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

import { getAllProducts } from "../services/product.service";


import {

    createPurchaseOrder,

} from "../services/purchaseOrder.service";


import {

    purchaseOrderSchema,

} from "../schemas/purchaseOrder.schema";


import { EMPTY_ITEM } from "../utils/purchaseOrder.utils";


import PurchaseOrderItems from "../components/purchaseOrders/PurchaseOrderItems";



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

    // any vendor can supply any active product
    const [products, setProducts] =
        useState([]);

    const [loadingVendors, setLoadingVendors] =
        useState(true);

    const [vendorError, setVendorError] =
        useState("");

    // from Purchase Planning: items prefilled, vendor left to pick
    const location = useLocation();

    const planning =
        location.state?.from === "planning"
            ? location.state
            : null;


    // ========================================
    // React Hook Form
    // ========================================

    const {

        register,

        control,

        setValue,

        handleSubmit,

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

            items: planning?.items?.length
                ? planning.items.map((item) => ({
                    product_id: String(item.product_id),
                    quantity: item.quantity,
                }))
                : [{ ...EMPTY_ITEM }],

        },

    });


    // ========================================
    // Dynamic Product Rows
    // ========================================

    const {

        fields,

        append,

        remove,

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


    const items = useWatch({

        control,

        name: "items",

    }) || [];


    const selectedVendor = vendors.find(

        (vendor) =>
            String(vendor.id) === String(vendorId)

    );


    // ========================================
    // Fetch Vendors and Products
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

                const [result, productList] = await Promise.all([

                    getVendors(controller.signal),

                    getAllProducts(controller.signal),

                ]);


                if (!active) return;


                if (!Array.isArray(result.vendors)) {

                    throw new Error(
                        "Invalid vendor response"
                    );

                }


                // only active vendors can get new orders

                setVendors(

                    result.vendors.filter(

                        (vendor) => vendor.status === "Active"

                    )

                );


                // only active products can be ordered

                setProducts(

                    productList.filter(

                        (product) => product.status === "Active"

                    )

                );

            } catch (error) {

                if (active) {

                    setVendorError(
                        error.message ||
                        "Failed to fetch vendors and products"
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


            if (!selectedVendor) {

                throw new Error(
                    "Please select an active vendor"
                );

            }


            const selected = data.items.map((item) =>

                products.find(

                    (product) =>
                        String(product.id) === String(item.product_id)

                )

            );


            if (selected.some((product) => !product)) {

                throw new Error(
                    "One or more products are not active products"
                );

            }


            const missingGST = selected.some(
                (product) => product.gst_rate == null
            );


            if (missingGST) {

                throw new Error(
                    "GST information is missing for one or more products"
                );

            }


            const payload = {

                vendor_id: Number(data.vendor_id),

                items: data.items.map((item) => ({

                    product_id: Number(item.product_id),

                    quantity: Number(item.quantity),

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

                        /^(vendor_id|items\.\d+\.(product_id|quantity))$/.test(field);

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
                vendorError) && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {errors.root?.server?.message ||
                        vendorError}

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


                    <div className="p-5">

                        {/* Vendor Selection */}

                        <div className="max-w-md">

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

                    </div>

                </section>


                {/* ========================================
                    Products
                ======================================== */}

                <PurchaseOrderItems

                    fields={fields}

                    items={items}

                    register={register}

                    append={append}

                    setValue={setValue}

                    remove={remove}

                    errors={errors}

                    products={products}

                    loading={loadingVendors}

                    disabled={isSubmitting}

                />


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

                                    !accessToken ||

                                    !vendorId ||

                                    products.length === 0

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