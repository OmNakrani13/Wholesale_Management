import { Link } from "react-router-dom";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "../schemas/auth.schema";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Login() {

    const [serverError, setServerError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const API_URL = import.meta.env.VITE_API_URL;
    const navigate = useNavigate();
    const { login } = useAuth();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(loginSchema),
        mode: "onBlur",

        defaultValues: {
            email: "",
            password: "",
            remember_me: false,
        },
    });

    const inputClass =
        "w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

    const labelClass =
        "block text-sm font-medium text-gray-700 mb-1.5";

    const errorClass =
        "mt-1 text-xs font-medium text-red-500";


    // Login API
    const onSubmit = async (data) => {

        setServerError("");
        setSuccessMessage("");

        try {

            const response = await fetch(
                `${API_URL}/auth/login`,
                {
                    method: "POST",

                    // Lets the browser store the refresh-token cookie.
                    credentials: "include",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify(data),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                setServerError(
                    result.message || "Login failed"
                );
                return;
            }

            setSuccessMessage("Login successful");

            // Keep the access token in the same context used by authenticated pages.
            login(result.token, result.user);
            navigate("/dashboard");

        } catch (error) {

            setServerError(
                "Unable to connect to the server"
            );

        }
    };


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


                {/* Page Heading */}
                <h1 className="mb-7 text-center text-2xl font-bold text-gray-900">
                    Login
                </h1>


                {/* Server Error */}
                {serverError && (
                    <div
                        role="alert"
                        className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                    >
                        {serverError}
                    </div>
                )}


                {/* Success Message */}
                {successMessage && (
                    <div
                        role="status"
                        className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-600"
                    >
                        {successMessage}
                    </div>
                )}


                {/* Login Form */}
                <form
                    className="space-y-5"
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                >

                    {/* Email Address */}
                    <label className="block">

                        <span className={labelClass}>
                            Email Address
                        </span>

                        <input
                            type="email"
                            {...register("email")}
                            className={inputClass}
                            placeholder="you@business.in"
                            autoComplete="username"
                        />

                        {errors.email && (
                            <p className={errorClass}>
                                {errors.email.message}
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
                            {...register("password")}
                            className={inputClass}
                            placeholder="Enter your password"
                            autoComplete="current-password"
                        />

                        {errors.password && (
                            <p className={errorClass}>
                                {errors.password.message}
                            </p>
                        )}

                    </label>


                    {/* Remember Me */}
                    <label className="flex cursor-pointer items-center gap-2">

                        <input
                            type="checkbox"
                            {...register("remember_me")}
                            className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-blue-600"
                        />

                        <span className="text-sm text-gray-600">
                            Remember me
                        </span>

                    </label>


                    {/* Login Button */}
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? "Logging in..." : "Login"}
                    </button>

                </form>


                {/* Registration Link */}
                <p className="mt-6 text-center text-sm text-gray-600">

                    Don't have an account?{" "}

                    <Link
                        to="/register"
                        className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                    >
                        Register
                    </Link>

                </p>

            </div>

        </main>
    );
}