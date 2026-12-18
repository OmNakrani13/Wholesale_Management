import { useEffect, useState } from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { UserRound, Save } from "lucide-react";

import ProfileField from "./ProfileField";

import { personalDetailsSchema } from "../../schemas/profile.schema";

import { updatePersonalDetails } from "../../services/profile.service";


const getDefaultValues = (user) => ({

    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",

});


export default function PersonalDetails({ user, onSave }) {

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
            isDirty,
        },

    } = useForm({

        resolver: zodResolver(personalDetailsSchema),

        defaultValues: getDefaultValues(user),

    });


    useEffect(() => {

        reset(getDefaultValues(user));

    }, [user, reset]);


    const onSubmit = async (data) => {

        clearErrors("root");

        setSuccessMessage("");

        try {

            const payload = {

                name: data.name,
                phone: data.phone,
                address: data.address,

            };

            const result = await updatePersonalDetails(payload);

            if (!result.user?.id) {
                throw new Error("Invalid profile response");
            }

            const updatedUser = {
                ...user,
                ...result.user,
            };

            reset(getDefaultValues(updatedUser));

            onSave?.(updatedUser);

            setSuccessMessage(
                result.message || "Personal details updated successfully"
            );

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach(({ field, message }) => {

                    if (["name", "phone", "address"].includes(field)) {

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
                    "Failed to update personal details",

            });

        }

    };


    return (

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* Header */}

            <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">

                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">

                    <UserRound size={20} />

                </div>

                <div>

                    <h2 className="font-semibold text-gray-900">

                        Personal Account Details

                    </h2>

                    <p className="mt-1 text-xs text-gray-500">

                        Manage your personal contact information.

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
                        label="Full Name"
                        name="name"
                        register={register}
                        error={errors.name}
                        disabled={isSubmitting}
                        required
                    />

                    <ProfileField
                        label="Personal Email"
                        name="email"
                        type="email"
                        register={register}
                        error={errors.email}
                        readOnly
                        required
                    />

                    <ProfileField
                        label="Personal Phone Number"
                        name="phone"
                        type="tel"
                        register={register}
                        error={errors.phone}
                        disabled={isSubmitting}
                        placeholder="Enter mobile number"
                        required
                    />

                    <ProfileField
                        label="Personal Address (Optional)"
                        name="address"
                        type="textarea"
                        register={register}
                        error={errors.address}
                        disabled={isSubmitting}
                        placeholder="Enter your personal address"
                        fullWidth
                    />

                </div>


                <div className="flex justify-end border-t border-gray-100 pt-4">

                    <button
                        type="submit"
                        disabled={isSubmitting || !isDirty}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        <Save size={16} />

                        {isSubmitting
                            ? "Saving..."
                            : "Save Personal Details"}

                    </button>

                </div>

            </form>

        </section>

    );

}