import {
    useEffect,
    useRef,
    useState,
} from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { X } from "lucide-react";

import { vendorSchema } from "../../schemas/vendor.schema";

import {
    createVendor,
    updateVendor,
    updateVendorStatus,
} from "../../services/vendor.service";

import Footer from "../common/Footer";


// ========================================
// Modal Titles
// ========================================

const TITLES = {
    add: "Add Vendor",
    edit: "Edit Vendor",
    view: "Vendor Details",
    activate: "Activate Vendor",
    deactivate: "Deactivate Vendor",
};


// ========================================
// Form Fields
// ========================================

const FIELDS = [

    {
        name: "vendor_name",
        label: "Vendor Name",
        placeholder: "Enter vendor name",
        type: "text",
        fullWidth: true,
        required: true,
    },

    {
        name: "contact_person",
        label: "Contact Person",
        placeholder: "Full name",
        type: "text",
        required: true,
    },

    {
        name: "phone",
        label: "Phone Number",
        placeholder: "+91 98XXXXXXXX",
        type: "tel",
        required: true,
    },

    {
        name: "email",
        label: "Email",
        placeholder: "orders@vendor.in",
        type: "email",
        required: true,
    },

    {
        name: "gst_number",
        label: "GST Number",
        placeholder: "15-character GSTIN",
        type: "text",
        required: false,
    },

    {
        name: "address",
        label: "Address",
        placeholder: "Enter complete address",
        type: "textarea",
        fullWidth: true,
        required: true,
    },

];


// ========================================
// Common Input Style
// ========================================

const INPUT_CLASS =
    "w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-600 disabled:bg-gray-100";

const SECONDARY_BUTTON =
    "cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50";

const PRIMARY_BUTTON =
    "cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";


// ========================================
// Convert Vendor to Form Values
// ========================================

function toFormValues(vendor) {

    return Object.fromEntries(

        FIELDS.map((field) => [

            field.name,

            String(vendor?.[field.name] ?? ""),

        ])

    );

}


// ========================================
// Main Vendor Modal
// ========================================

export default function VendorModal({
    type,
    vendor,
    accessToken,
    onClose,
    onSave,
}) {

    const dialogRef = useRef(null);

    const [busy, setBusy] = useState(false);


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


    const isForm =
        type === "add" || type === "edit";

    const isConfirm =
        type === "activate" || type === "deactivate";


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="vendor-modal-title"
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
            className={`fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50 ${
                isConfirm
                    ? "max-w-md"
                    : "max-w-2xl"
            }`}
        >

            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="vendor-modal-title"
                    className="text-lg font-semibold text-gray-900"
                >

                    {TITLES[type]}

                </h2>


                <button
                    type="button"
                    aria-label="Close modal"
                    onClick={onClose}
                    disabled={busy}
                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >

                    <X size={20} />

                </button>

            </div>


            {/* Add and Edit Form */}

            {isForm && (

                <VendorForm
                    type={type}
                    vendor={vendor}
                    accessToken={accessToken}
                    onSave={onSave}
                    onClose={onClose}
                    onBusy={setBusy}
                />

            )}


            {/* View Details */}

            {type === "view" && (

                <VendorDetails
                    vendor={vendor}
                    onClose={onClose}
                />

            )}


            {/* Activate and Deactivate */}

            {isConfirm && (

                <StatusConfirm
                    type={type}
                    vendor={vendor}
                    accessToken={accessToken}
                    onSave={onSave}
                    onClose={onClose}
                    onBusy={setBusy}
                />

            )}

        </dialog>

    );

}


// ========================================
// Vendor Form
// ========================================

function VendorForm({
    type,
    vendor,
    accessToken,
    onSave,
    onClose,
    onBusy,
}) {

    const {

        register,

        handleSubmit,

        setError,

        clearErrors,

        formState: {
            errors,
            isSubmitting,
        },

    } = useForm({

        resolver: zodResolver(vendorSchema),

        defaultValues: toFormValues(vendor),

    });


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

                result = await updateVendor(
                    vendor.id,
                    payload,
                    accessToken
                );

            } else {

                result = await createVendor(
                    payload,
                    accessToken
                );

            }


            if (!result.vendor) {

                throw new Error(
                    "Invalid vendor response from server."
                );

            }


            await onSave(result.vendor);

            onClose();

        } catch (error) {

            setError("root", {

                type: "server",

                message:
                    error.message ||
                    "Failed to save vendor.",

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
                        />

                    ))}

                </div>

            </div>


            <Footer>

                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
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
                            : "Save Vendor"}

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
}) {

    const inputClass = `${INPUT_CLASS} ${
        error
            ? "border-red-500"
            : "border-gray-300"
    }`;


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
// View Vendor Details
// ========================================

function VendorDetails({
    vendor,
    onClose,
}) {

    const details = [

        ["Vendor ID", `V-${vendor.id}`],

        ["Vendor Name", vendor.vendor_name],

        ["Contact Person", vendor.contact_person],

        ["Phone Number", vendor.phone],

        ["Email", vendor.email],

        ["GST Number", vendor.gst_number || "—"],

        ["Total Products", vendor.total_products ?? 0],

        ["Status", vendor.status],

        ["Address", vendor.address],

    ];


    return (

        <>

            <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">

                {details.map(([label, value]) => (

                    <div
                        key={label}
                        className={
                            label === "Address"
                                ? "sm:col-span-2"
                                : ""
                        }
                    >

                        <p className="text-xs font-medium text-gray-500">

                            {label}

                        </p>


                        <p className="mt-1 break-words text-sm font-medium text-gray-900">

                            {value}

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


// ========================================
// Activate / Deactivate Vendor
// ========================================

function StatusConfirm({
    type,
    vendor,
    accessToken,
    onSave,
    onClose,
    onBusy,
}) {

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [serverError, setServerError] =
        useState("");


    const isActivate = type === "activate";


    const handleConfirm = async () => {

        if (isSubmitting) return;

        setIsSubmitting(true);

        setServerError("");

        onBusy(true);

        try {

            const status = isActivate
                ? "Active"
                : "Inactive";


            const result = await updateVendorStatus(

                vendor.id,

                status,

                accessToken

            );


            if (!result.vendor) {

                throw new Error(
                    "Invalid vendor response from server."
                );

            }


            await onSave(result.vendor);

            onClose();

        } catch (error) {

            setServerError(
                error.message ||
                "Failed to update vendor status."
            );

        } finally {

            setIsSubmitting(false);

            onBusy(false);

        }

    };


    return (

        <>

            <div className="space-y-4 p-6">

                {serverError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >

                        {serverError}

                    </div>

                )}


                <p className="text-sm leading-6 text-gray-600">

                    Are you sure you want to{" "}

                    {isActivate
                        ? "activate"
                        : "deactivate"}

                    {" "}

                    <strong className="text-gray-900">

                        {vendor.vendor_name}

                    </strong>

                    ?

                </p>


                {!isActivate && (

                    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-700">

                        Inactive vendors should not be available
                        for new purchase orders. Existing order
                        history will be preserved.

                    </p>

                )}

            </div>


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
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirm}
                    className={`cursor-pointer rounded-lg px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 ${
                        isActivate
                            ? "bg-blue-600 hover:bg-blue-700"
                            : "bg-red-600 hover:bg-red-700"
                    }`}
                >

                    {isSubmitting
                        ? "Updating..."
                        : isActivate
                            ? "Activate"
                            : "Deactivate"}

                </button>

            </Footer>

        </>

    );

}