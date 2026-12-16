import { Link } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../schemas/auth.schema";
import { useNavigate } from "react-router-dom";

export default function Register() {
    const API_URL = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();

    const [serverError, setServerError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(registerSchema),
        mode: "onBlur",
        defaultValues: {
            business_name: "",
            name: "",
            email: "",
            phone: "",
            gst_number: "",
            address: "",
            password: "",
            confirm_password: "",
        },
    });
    const onSubmit = async (data) => {

        setServerError("");
        setSuccessMessage("");

        try {

            const response = await fetch(
                `${API_URL}/auth/register`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify(data),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                setServerError(
                    result.message || "Registration failed"
                );

                return;
            }

            setSuccessMessage("Registration successful");

            reset();

            navigate("/login", { replace: true });

        } catch (error) {

            setServerError(
                "Unable to connect to the server"
            );

        }
    };
    const inputClass = "w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

    const labelClass = "block text-sm font-medium text-gray-700 mb-1.5";

    const errorClass = "mt-1 text-xs font-medium text-red-500";

    return (
        <main className="min-h-screen flex items-center justify-center bg-gray-100 px-4 py-10">

            <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-sm sm:p-10">

                {/* Brand Logo */}
                <div className="mb-7 flex items-center justify-center gap-3">

                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <svg
                            className="h-6 w-6"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <path d="M3.3 7 12 12l8.7-5" />
                            <path d="M12 22V12" />
                        </svg>
                    </span>

                    <span className="text-xl font-bold text-gray-900">
                        WholesaleDesk
                    </span>

                </div>

                <h1 className="mb-7 text-center text-2xl font-bold text-gray-900">
                    Register
                </h1>

                <form
                    className="space-y-5"
                    onSubmit={handleSubmit(onSubmit)}
                >

                    {/* Business Name */}
                    <label className="block">
                        <span className={labelClass}>
                            Business Name
                        </span>

                        <input
                            type="text"
                            name="business_name"
                            {...register("business_name")}
                            className={inputClass}
                            placeholder="e.g. Apex Wholesale Traders"
                            autoComplete="organization"
                            required
                        />
                        {errors.business_name && (
                            <p className={errorClass}>
                                {errors.business_name.message}
                            </p>
                        )}
                    </label>

                    {/* Owner Name */}
                    <label className="block">
                        <span className={labelClass}>
                            Owner Name
                        </span>

                        <input
                            type="text"
                            name="name"
                            {...register("name")}
                            className={inputClass}
                            placeholder="Full name"
                            autoComplete="name"
                            required
                            />

                        {errors.name && (
                            <p className={errorClass}>
                                {errors.name.message}
                            </p>
                        )}
                    </label>

                    {/* Email Address */}
                    <label className="block">
                        <span className={labelClass}>
                            Email Address
                        </span>

                        <input
                            type="email"
                            name="email"
                            {...register("email")}
                            className={inputClass}
                            placeholder="you@business.in"
                            autoComplete="email"
                            required
                        />
                        {errors.email && (
                            <p className={errorClass}>
                                {errors.email.message}
                            </p>
                        )}
                    </label>

                    {/* Phone Number */}
                    <label className="block">
                        <span className={labelClass}>
                            Phone Number
                        </span>

                        <input
                            type="tel"
                            name="phone"
                            {...register("phone")}
                            className={inputClass}
                            placeholder="+91 98XXX XXXXX"
                            autoComplete="tel"
                            required
                        />
                        {errors.phone && (
                            <p className={errorClass}>
                                {errors.phone.message}
                            </p>
                        )}
                    </label>

                    {/* GST Number */}
                    <label className="block">
                        <span className={labelClass}>
                            GSTIN <span className="text-red-500">*</span>
                        </span>

                        <input
                            type="text"
                            name="gst_number"
                            {...register("gst_number")}
                            className={`${inputClass} font-mono uppercase`}
                            placeholder="15-character GSTIN"
                            minLength={15}
                            maxLength={15}
                            autoCapitalize="characters"
                            spellCheck={false}
                            required
                        />
                        {errors.gst_number && (
                            <p className={errorClass}>
                                {errors.gst_number.message}
                            </p>
                        )}
                    </label>

                    {/* Business Address */}
                    <label className="block">
                        <span className={labelClass}>
                            Business Address{" "}
                            <span className="text-red-500">*</span>
                        </span>

                        <textarea
                            name="address"
                            className={`${inputClass} resize-none`}
                            {...register("address")}
                            rows={3}
                            placeholder="Enter business address"
                            autoComplete="street-address"
                            required
                        />
                        {errors.address && (
                            <p className={errorClass}>
                                {errors.address.message}
                            </p>
                        )}
                    </label>

                    {/* Password */}
                    <label className="block">
                        <span className={labelClass}>
                            Password
                        </span>

                        <input
                            type="password"
                            name="password"
                            {...register("password")}
                            className={inputClass}
                            placeholder="Create a password"
                            autoComplete="new-password"
                            required
                        />
                        {errors.password && (
                            <p className={errorClass}>
                                {errors.password.message}
                            </p>
                        )}
                    </label>

                    {/* Confirm Password */}
                    <label className="block">
                        <span className={labelClass}>
                            Confirm Password
                        </span>

                        <input
                            type="password"
                            name="confirm_password"
                            {...register("confirm_password")}
                            className={inputClass}
                            placeholder="Re-enter your password"
                            autoComplete="new-password"
                            required
                        />
                        {errors.confirm_password && (
                            <p className={errorClass}>
                                {errors.confirm_password.message}
                            </p>
                        )}
                    </label>
                    {/* Server Error */}
                    {serverError && (
                        <div
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                        >
                            {serverError}
                        </div>
                    )}

                    {/* Success Message */}
                    {successMessage && (
                        <div
                            role="status"
                            className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-600"
                        >
                            {successMessage}
                        </div>
                    )}
                    {/* Register Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? "Registering..." : "Register"}
                    </button>

                </form>

                {/* Login Link */}
                <p className="mt-6 text-center text-sm text-gray-600">
                    Already have an account?{" "}

                    <Link
                        to="/login"
                        className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                    >
                        Login
                    </Link>
                </p>

            </div>
        </main>
    );
}