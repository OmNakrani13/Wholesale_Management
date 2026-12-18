import { useState } from "react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { ShieldCheck, LockKeyhole } from "lucide-react";

import ProfileField from "./ProfileField";

import { changePasswordSchema } from "../../schemas/profile.schema";

import { changePassword } from "../../services/profile.service";


export default function ChangePassword() {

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

        resolver: zodResolver(changePasswordSchema),

        defaultValues: {

            current_password: "",
            new_password: "",
            confirm_password: "",

        },

    });


    const onSubmit = async (data) => {

        clearErrors("root");

        setSuccessMessage("");

        try {

            const result = await changePassword({

                current_password: data.current_password,

                new_password: data.new_password,

            });

            reset();

            setSuccessMessage(
                result.message || "Password updated successfully"
            );

        } catch (error) {

            if (Array.isArray(error.errors)) {

                error.errors.forEach(({ field, message }) => {

                    if (
                        [
                            "current_password",
                            "new_password",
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
                    "Failed to update password",

            });

        }

    };


    return (

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* Header */}

            <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-4">

                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">

                    <ShieldCheck size={20} />

                </div>

                <div>

                    <h2 className="font-semibold text-gray-900">

                        Change Password

                    </h2>

                    <p className="mt-1 text-xs text-gray-500">

                        Keep your account secure.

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


                <ProfileField
                    label="Current Password"
                    name="current_password"
                    type="password"
                    register={register}
                    error={errors.current_password}
                    disabled={isSubmitting}
                    placeholder="Enter current password"
                    required
                />

                <ProfileField
                    label="New Password"
                    name="new_password"
                    type="password"
                    register={register}
                    error={errors.new_password}
                    disabled={isSubmitting}
                    placeholder="Enter new password"
                    required
                />

                <ProfileField
                    label="Confirm New Password"
                    name="confirm_password"
                    type="password"
                    register={register}
                    error={errors.confirm_password}
                    disabled={isSubmitting}
                    placeholder="Re-enter new password"
                    required
                />


                {/* Password Requirements */}

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">

                    <p className="mb-2 text-xs font-semibold text-gray-700">

                        Password requirements

                    </p>

                    <ul className="list-disc space-y-1 pl-4 text-xs text-gray-500">

                        <li>Minimum 8 characters</li>

                        <li>At least one uppercase letter</li>

                        <li>At least one lowercase letter</li>

                        <li>At least one number</li>

                    </ul>

                </div>


                <button
                    type="submit"
                    disabled={isSubmitting || !isDirty}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <LockKeyhole size={16} />

                    {isSubmitting
                        ? "Updating..."
                        : "Update Password"}

                </button>

            </form>

        </section>

    );

}