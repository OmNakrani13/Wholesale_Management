import { useEffect, useState } from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { Building2, Save } from "lucide-react";

import ProfileField from "./ProfileField";

import { businessDetailsSchema } from "../../schemas/profile.schema";

import { updateBusinessDetails } from "../../services/profile.service";


const getDefaultValues = (business) => ({

    business_name: business?.business_name || "",
    email: business?.email || "",
    phone: business?.phone || "",
    gst_number: business?.gst_number || "",
    address: business?.address || "",

});

// Keep fields registered after reset, React Compiler skips the re-render
const RESET_OPTIONS = { keepFieldsRef: true };


export default function BusinessDetails({ business, onSave }) {

    const [successMessage, setSuccessMessage] = useState("");

    const {

        register,
        handleSubmit,
        reset,
        setError,
        clearErrors,

        formState: {
            errors,
            isSubmitting,
        },

    } = useForm({

        resolver: zodResolver(businessDetailsSchema),

        defaultValues: getDefaultValues(business),

    });


    useEffect(() => {
        reset({
            business_name: business?.business_name || "",
            email: business?.email || "",
            phone: business?.phone || "",
            gst_number: business?.gst_number || "",
            address: business?.address || "",
        }, RESET_OPTIONS);
    }, [
        business?.id,
        business?.business_name,
        business?.email,
        business?.phone,
        business?.gst_number,
        business?.address,
        reset,
    ]);


    const onSubmit = async (data) => {

        clearErrors("root");

        setSuccessMessage("");

        try {

            const payload = {

                ...data,

                gst_number: data.gst_number || null,

            };

            const result = await updateBusinessDetails(payload);

            if (!result.wholesaler?.id) {

                throw new Error("Invalid business response");

            }

            const updatedBusiness = {

                ...business,
                ...result.wholesaler,

            };

            reset(getDefaultValues(updatedBusiness), RESET_OPTIONS);

            onSave?.(updatedBusiness);

            setSuccessMessage(
                result.message || "Business details updated successfully"
            );

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach(({ field, message }) => {

                    if (
                        [
                            "business_name",
                            "email",
                            "phone",
                            "gst_number",
                            "address",
                        ].includes(field)
                    ) {

                        setError(field, {
                            type: "server",
                            message,
                        });

                    }

                });

            }

            setError("root.server", {

                type: "server",

                message: error.message ||
                    "Failed to update business details",

            });

        }

    };


    return (

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* Header */}

            <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">

                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">

                    <Building2 size={20} />

                </div>

                <div>

                    <h2 className="font-semibold text-gray-900">

                        Business Details

                    </h2>

                    <p className="mt-1 text-xs text-gray-500">

                        Manage your registered wholesale business.

                    </p>

                </div>

            </div>


            <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5 p-5"
                noValidate
            >

                {errors.root?.server && (

                    <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">

                        {errors.root.server.message}

                    </div>

                )}

                {successMessage && (

                    <div role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">

                        {successMessage}

                    </div>

                )}


                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                    <ProfileField
                        label="Business Name"
                        name="business_name"
                        register={register}
                        error={errors.business_name}
                        disabled={isSubmitting}
                        required
                    />

                    <ProfileField
                        label="Business Email"
                        name="email"
                        type="email"
                        register={register}
                        error={errors.email}
                        disabled={isSubmitting}
                        required
                    />

                    <ProfileField
                        label="Business Phone Number"
                        name="phone"
                        type="tel"
                        register={register}
                        error={errors.phone}
                        disabled={isSubmitting}
                        required
                    />

                    <ProfileField
                        label="GST Number (Optional)"
                        name="gst_number"
                        register={register}
                        error={errors.gst_number}
                        disabled={isSubmitting}
                        placeholder="Enter GST number"
                    />

                    <ProfileField
                        label="Business Address"
                        name="address"
                        type="textarea"
                        register={register}
                        error={errors.address}
                        disabled={isSubmitting}
                        required
                        fullWidth
                    />

                </div>


                <div className="flex justify-end border-t border-gray-100 pt-4">

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        <Save size={16} />

                        {isSubmitting
                            ? "Saving..."
                            : "Save Business Details"}

                    </button>

                </div>

            </form>

        </section>

    );

}