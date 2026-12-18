import { Building2, Mail, UserRound } from "lucide-react";

export default function ProfileHeader({ user, business }) {

    const businessName = business?.business_name || user?.business_name || "Wholesale Business";
    const email = business?.email || user?.email || "No email";

    const initials = businessName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join("");

    return (

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

            <div className="flex flex-wrap items-center gap-5">

                {/* Avatar */}

                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">

                    {initials}

                </div>


                {/* User Information */}

                <div className="space-y-2">

                    <h2 className="text-xl font-bold text-gray-900">

                        {businessName}

                    </h2>

                    <div className="flex items-center gap-2 text-sm text-gray-500">

                        <Mail size={15} />

                        {email}

                    </div>

                </div>


                {/* Account Role */}

                <div className="sm:ml-auto">

                    <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">

                        <UserRound size={14} />

                        Business Owner

                    </span>

                </div>

            </div>

        </section>

    );

}