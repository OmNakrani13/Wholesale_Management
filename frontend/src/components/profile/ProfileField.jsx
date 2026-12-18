import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function ProfileField({

    label,
    name,
    register,
    error,
    type = "text",
    required = false,
    disabled = false,
    placeholder = "",
    fullWidth = false,
    readOnly = false,

}) {

    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";

    const inputClass = `
        w-full rounded-lg border px-3 py-2.5
        text-sm text-gray-700 outline-none
        transition-colors
        disabled:bg-gray-100
        read-only:bg-gray-50
        ${error
            ? "border-red-500 focus:border-red-500"
            : "border-gray-300 focus:border-blue-600"}
        ${isPassword ? "pr-10" : ""}
    `;

    return (

        <div className={fullWidth ? "sm:col-span-2" : ""}>

            <label
                htmlFor={name}
                className="mb-2 block text-sm font-medium text-gray-700"
            >

                {label}

                {required && (
                    <span className="ml-1 text-red-500">*</span>
                )}

            </label>

            {type === "textarea" ? (

                <textarea
                    id={name}
                    rows={3}
                    {...register(name)}
                    disabled={disabled}
                    readOnly={readOnly}
                    placeholder={placeholder}
                    className={`${inputClass} resize-y`}
                />

            ) : (

                <div className="relative">

                    <input
                        id={name}
                        type={
                            isPassword
                                ? showPassword ? "text" : "password"
                                : type
                        }
                        {...register(name)}
                        disabled={disabled}
                        readOnly={readOnly}
                        placeholder={placeholder}
                        className={inputClass}
                    />

                    {isPassword && (

                        <button
                            type="button"
                            aria-label={
                                showPassword
                                    ? "Hide password"
                                    : "Show password"
                            }
                            onClick={() =>
                                setShowPassword((previous) => !previous)
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400"
                        >

                            {showPassword
                                ? <EyeOff size={18} />
                                : <Eye size={18} />}

                        </button>

                    )}

                </div>

            )}

            {error && (

                <p className="mt-1 text-xs text-red-600">
                    {error.message}
                </p>

            )}

        </div>

    );

}