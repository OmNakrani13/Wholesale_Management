import { useEffect, useState } from "react";
import {
    Outlet,
    Link,
    useLocation,
    useNavigate,
} from "react-router-dom";

import { Menu, ChevronRight } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { getAccessToken, refreshSession } from "../services/api";

const pageDetails = {
    "/dashboard": ["Dashboard"],
    "/products": ["Inventory Management", "Products"],
    "/inventory": ["Inventory Management", "Inventory"],
    "/vendors": ["Purchase Management", "Vendors"],
    "/purchase-orders": ["Purchase Management", "Purchase Orders"],
    "/purchase-planning": ["Purchase Management", "Purchase Planning"],
    "/stores": ["Sales Management", "Stores"],
    "/store-orders": ["Sales Management", "Store Orders"],
    "/sales-reports": ["Reports", "Sales & Invoices"],
    "/purchase-invoice-reports": ["Reports", "Purchase Invoice Reports"],
    "/sales-invoices": ["Reports", "Sales & Invoices", "Sales Invoice"],
    "/purchase-invoices": ["Reports", "Purchase Invoice Reports", "Purchase Invoice"],
    "/profile": ["Profile"],
};

export default function DashboardLayout() {

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const location = useLocation();

    const navigate = useNavigate();

    // A page reload loses the access token; the refresh-token cookie restores
    // the session. Without a session, go to the login page.
    const [sessionReady, setSessionReady] = useState(
        () => Boolean(getAccessToken())
    );

    useEffect(() => {
        if (sessionReady) return;

        let active = true;

        refreshSession()
            .then(() => active && setSessionReady(true))
            .catch(() => active && navigate("/login", { replace: true }));

        return () => {
            active = false;
        };
    }, [sessionReady, navigate]);

    // Detail pages such as /store-orders/12 use their section's breadcrumb.
    const breadcrumbs =
        pageDetails[location.pathname] ||
        pageDetails[`/${location.pathname.split("/")[1]}`] ||
        ["Page"];

    if (!sessionReady) return null;

    return (
        <div className="min-h-screen bg-gray-50 print:bg-white">

            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="min-w-0 lg:ml-64 print:ml-0">

                {/* Common Topbar */}
                <header className="sticky top-0 z-30 flex min-h-16 items-center gap-4 border-b border-gray-200 bg-white px-5 lg:px-7 print:hidden">

                    <button
                        type="button"
                        aria-label="Open sidebar"
                        onClick={() => setSidebarOpen(true)}
                        className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
                    >
                        <Menu size={22} />
                    </button>

                    {/* Breadcrumb */}
                    <nav
                        aria-label="Breadcrumb"
                        className="flex flex-wrap items-center gap-2 text-sm"
                    >
                        <Link
                            to="/dashboard"
                            className="text-gray-500 hover:text-blue-600"
                        >
                            Home
                        </Link>

                        {breadcrumbs.map((item, index) => (
                            <div
                                key={item}
                                className="flex items-center gap-2"
                            >
                                <ChevronRight
                                    size={15}
                                    className="text-gray-400"
                                />

                                <span
                                    className={
                                        index === breadcrumbs.length - 1
                                            ? "font-medium text-gray-900"
                                            : "text-gray-500"
                                    }
                                >
                                    {item}
                                </span>
                            </div>
                        ))}
                    </nav>

                </header>

                {/* Dynamic Page Content */}
                <main className="min-w-0 p-4 sm:p-6 print:p-0">

                    <Outlet />

                </main>

            </div>

        </div>
    );
}