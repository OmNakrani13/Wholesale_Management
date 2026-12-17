import {
    useEffect,
    useRef,
    useState,
} from "react";

import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { X } from "lucide-react";

import { storeSchema } from "../../schemas/store.schema";

import {
    createStore,
    updateStore,
    getStoreById,
} from "../../services/store.service";

import { formatCurrency } from "../../utils/format";

import Footer from "../common/Footer";


// ========================================
// Modal Titles
// ========================================

const TITLES = {
    add: "Add Store",
    edit: "Edit Store",
    view: "Store Details",
};


// ========================================
// Form Fields
// ========================================

const FIELDS = [

    {
        name: "store_name",
        label: "Store Name",
        type: "text",
        placeholder: "Enter store name",
        required: true,
    },

    {
        name: "owner_name",
        label: "Owner Name",
        type: "text",
        placeholder: "Full name",
        required: true,
    },

    {
        name: "phone",
        label: "Phone Number",
        type: "tel",
        placeholder: "+91 98XXX XXXXX",
        required: true,
    },

    {
        name: "email",
        label: "Email",
        type: "email",
        placeholder: "owner@store.in",
        required: true,
    },

    {
        name: "billing_address",
        label: "Billing Address",
        type: "textarea",
        placeholder: "Enter billing address",
        required: true,
    },

    {
        name: "delivery_address",
        label: "Delivery Address",
        type: "textarea",
        placeholder: "Enter delivery address",
        required: true,
    },

    {
        name: "gst_number",
        label: "GST Number",
        type: "text",
        placeholder: "15-character GSTIN",
        required: false,
        fullWidth: true,
    },

];


// ========================================
// Common Styles
// ========================================

const INPUT_CLASS =
    "w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const PRIMARY_BUTTON =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

const SECONDARY_BUTTON =
    "cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50";


// ========================================
// Default Form Values
// ========================================

function toFormValues(store) {

    return Object.fromEntries(

        FIELDS.map((field) => [

            field.name,

            String(store?.[field.name] ?? ""),

        ])

    );

}


// ========================================
// Main Store Modal
// ========================================

export default function StoreModal({
    type,
    store,
    accessToken,
    onClose,
    onSave,
}) {

    const dialogRef = useRef(null);

    const [busy, setBusy] = useState(false);

    const [storeDetails, setStoreDetails] =
        useState(type === "add" ? null : store);

    const [loadingDetails, setLoadingDetails] =
        useState(type !== "add");

    const [serverError, setServerError] =
        useState("");


    // ========================================
    // Open Dialog
    // ========================================

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {

            if (dialog.open) {
                dialog.close();
            }

        };

    }, []);


    // ========================================
    // Fetch Complete Store Details
    // ========================================

    useEffect(() => {

        if (type === "add") return;

        const controller = new AbortController();

        let active = true;

        const fetchDetails = async () => {

            setLoadingDetails(true);

            setServerError("");

            try {

                const result = await getStoreById(
                    store.id,
                    accessToken,
                    controller.signal
                );

                if (!result.store) {

                    throw new Error(
                        "Invalid store response from server."
                    );

                }

                if (active) {
                    setStoreDetails(result.store);
                }

            } catch (error) {

                if (
                    active &&
                    error.name !== "AbortError"
                ) {
                    setServerError(error.message);
                }

            } finally {

                if (active) {
                    setLoadingDetails(false);
                }

            }

        };

        fetchDetails();

        return () => {

            active = false;

            controller.abort();

        };

    }, [type, store?.id, accessToken]);


    const isForm =
        type === "add" || type === "edit";


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="store-modal-title"
            onCancel={(e) => {

                e.preventDefault();

                if (!busy) {
                    onClose();
                }

            }}
            onClick={(e) => {

                if (
                    e.target === dialogRef.current &&
                    !busy
                ) {
                    onClose();
                }

            }}
            className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50"
        >

            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="store-modal-title"
                    className="text-lg font-semibold text-gray-900"
                >

                    {TITLES[type]}

                </h2>


                <button
                    type="button"
                    aria-label="Close modal"
                    disabled={busy}
                    onClick={onClose}
                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >

                    <X size={20} />

                </button>

            </div>


            {/* Loading State */}

            {loadingDetails ? (

                <div className="p-12 text-center text-sm text-gray-500">

                    Loading store details...

                </div>

            ) : serverError ? (

                <>

                    <div
                        role="alert"
                        className="m-6 rounded-lg bg-red-50 p-4 text-sm text-red-600"
                    >

                        {serverError}

                    </div>

                    <Footer>

                        <button
                            type="button"
                            onClick={onClose}
                            className={SECONDARY_BUTTON}
                        >
                            Close
                        </button>

                    </Footer>

                </>

            ) : isForm ? (

                <StoreForm
                    type={type}
                    store={storeDetails}
                    accessToken={accessToken}
                    onClose={onClose}
                    onSave={onSave}
                    onBusy={setBusy}
                />

            ) : (

                <StoreDetails
                    store={storeDetails}
                    onClose={onClose}
                />

            )}

        </dialog>

    );

}


// ========================================
// Add / Edit Store Form
// ========================================

function StoreForm({
    type,
    store,
    accessToken,
    onClose,
    onSave,
    onBusy,
}) {

    const {

        register,

        handleSubmit,

        setValue,

        control,

        setError,

        clearErrors,

        formState: {
            errors,
            isSubmitting,
        },

    } = useForm({

        resolver: zodResolver(storeSchema),

        defaultValues: toFormValues(store),

    });


    const [sameAddress, setSameAddress] =
        useState(false);


    const billingAddress = useWatch({

        control,

        name: "billing_address",

    });


    // ========================================
    // Copy Billing Address
    // ========================================

    useEffect(() => {

        if (sameAddress) {

            setValue(
                "delivery_address",
                billingAddress ?? "",
                {
                    shouldValidate: true,
                    shouldDirty: true,
                }
            );

        }

    }, [
        sameAddress,
        billingAddress,
        setValue,
    ]);


    // ========================================
    // Submit Form
    // ========================================

    const onSubmit = async (data) => {

        clearErrors("root");

        onBusy(true);

        try {

            const payload = {

                ...data,

                gst_number: data.gst_number || null,

            };


            let result;


            if (type === "edit") {

                result = await updateStore(
                    store.id,
                    payload,
                    accessToken
                );

            } else {

                result = await createStore(
                    payload,
                    accessToken
                );

            }


            if (!result.store) {

                throw new Error(
                    "Invalid store response from server."
                );

            }


            await onSave(result.store);

            onClose();

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach((issue) => {

                    const validField = FIELDS.some(
                        (field) => field.name === issue.field
                    );

                    if (validField) {

                        setError(issue.field, {

                            type: "server",

                            message: issue.message,

                        });

                    }

                });

            }


            setError("root", {

                type: "server",

                message:
                    error.message ||
                    "Failed to save store.",

            });

        } finally {

            onBusy(false);

        }

    };


    return (

        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
        >

            <div className="space-y-5 p-6">

                {/* Server Error */}

                {errors.root && (

                    <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >

                        {errors.root.message}

                    </div>

                )}


                {/* Form Fields */}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                    {FIELDS.map((field) => (

                        <FieldInput
                            key={field.name}
                            field={field}
                            register={register}
                            error={errors[field.name]}
                            disabled={isSubmitting}
                            readOnly={
                                field.name === "delivery_address" &&
                                sameAddress
                            }
                        />

                    ))}

                </div>


                {/* Same Address Checkbox */}

                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">

                    <input
                        type="checkbox"
                        checked={sameAddress}
                        disabled={isSubmitting}
                        onChange={(e) =>
                            setSameAddress(e.target.checked)
                        }
                        className="h-4 w-4 accent-blue-600"
                    />

                    Delivery address is same as billing address

                </label>

            </div>


            {/* Modal Footer */}

            <Footer>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className={SECONDARY_BUTTON}
                >

                    Cancel

                </button>


                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={PRIMARY_BUTTON}
                >

                    {isSubmitting
                        ? "Saving..."
                        : type === "edit"
                            ? "Save Changes"
                            : "Save Store"}

                </button>

            </Footer>

        </form>

    );

}


// ========================================
// Reusable Field Input
// ========================================

function FieldInput({
    field,
    register,
    error,
    disabled,
    readOnly,
}) {

    const inputClass = `${INPUT_CLASS} ${
        error
            ? "border-red-500"
            : "border-gray-300"
    } ${readOnly ? "bg-gray-100" : ""}`;


    return (

        <label
            className={
                field.fullWidth
                    ? "sm:col-span-2"
                    : ""
            }
        >

            <span className="mb-2 block text-sm font-medium text-gray-700">

                {field.label}

                {field.required ? (

                    <span className="ml-1 text-red-500">
                        *
                    </span>

                ) : (

                    <span className="ml-1 text-xs text-gray-400">
                        (optional)
                    </span>

                )}

            </span>


            {field.type === "textarea" ? (

                <textarea
                    {...register(field.name)}
                    rows={3}
                    disabled={disabled}
                    readOnly={readOnly}
                    placeholder={field.placeholder}
                    className={`${inputClass} resize-none`}
                />

            ) : (

                <input
                    {...register(field.name)}
                    type={field.type}
                    disabled={disabled}
                    placeholder={field.placeholder}
                    maxLength={
                        field.name === "gst_number"
                            ? 15
                            : undefined
                    }
                    className={inputClass}
                />

            )}


            {error && (

                <p className="mt-1 text-xs text-red-600">

                    {error.message}

                </p>

            )}

        </label>

    );

}


// ========================================
// View Store Details
// ========================================

function StoreDetails({
    store,
    onClose,
}) {

    const details = [

        ["Store ID", `ST-${store.id}`],

        ["Store Name", store.store_name],

        ["Owner Name", store.owner_name],

        ["Phone Number", store.phone],

        ["Email", store.email],

        ["GST Number", store.gst_number || "—"],

        ["Total Orders", store.total_orders ?? 0],

        [
            "Total Sales",
            formatCurrency(
                Number(store.total_sales ?? 0)
            ),
        ],

        ["Billing Address", store.billing_address],

        ["Delivery Address", store.delivery_address],

    ];


    return (

        <>

            <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">

                {details.map(([label, value]) => (

                    <div
                        key={label}
                        className={
                            label.includes("Address")
                                ? "sm:col-span-2"
                                : ""
                        }
                    >

                        <p className="text-xs font-medium text-gray-500">

                            {label}

                        </p>


                        <p className="mt-1 break-words text-sm font-medium text-gray-900">

                            {value ?? "—"}

                        </p>

                    </div>

                ))}

            </div>


            <Footer>

                <button
                    type="button"
                    onClick={onClose}
                    className={SECONDARY_BUTTON}
                >

                    Close

                </button>

            </Footer>

        </>

    );

}