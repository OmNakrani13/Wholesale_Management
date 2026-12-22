import { Link, NavLink, useNavigate } from "react-router-dom";

import {
    Package,
    LayoutDashboard,
    Layers,
    Truck,
    ClipboardList,
    ListChecks,
    Store,
    ShoppingCart,
    ChartNoAxesColumn,
    Receipt,
    ArrowLeftRight,
    LogOut,
    X,
} from "lucide-react";

import { logout } from "../services/api";
import { useAuth } from "../contexts/AuthContext";

const navigation = [
    {
        title: "Overview",
        items: [
            {
                name: "Dashboard",
                path: "/dashboard",
                icon: LayoutDashboard,
            },
        ],
    },
    {
        title: "Master Modules",
        items: [
            {
                name: "Products",
                path: "/products",
                icon: Package,
            },
            {
                name: "Inventory",
                path: "/inventory",
                icon: Layers,
            },
            {
                name: "Vendors",
                path: "/vendors",
                icon: Truck,
            },
            {
                name: "Stores",
                path: "/stores",
                icon: Store,
            },
        ],
    },
    {
        title: "Purchase Management",
        items: [
            {
                name: "Purchase Orders",
                path: "/purchase-orders",
                icon: ClipboardList,
            },
            {
                name: "Purchase Planning",
                path: "/purchase-planning",
                icon: ListChecks,
            },
        ],
    },
    {
        title: "Sales Management",
        items: [
            {
                name: "Store Orders",
                path: "/store-orders",
                icon: ShoppingCart,
            },
        ],
    },
    {
        title: "Reports",
        items: [
            {
                name: "Sales & Invoices",
                path: "/sales-reports",
                icon: ChartNoAxesColumn,
            },
            {
                name: "Purchase Invoice Reports",
                path: "/purchase-invoice-reports",
                icon: Receipt,
            },
            {
                name: "Stock Movements",
                path: "/stock-movement-reports",
                icon: ArrowLeftRight,
            },
        ],
    },
];

export default function Sidebar({
    isOpen,
    onClose,
}) {

    const navigate = useNavigate();

    const { user } = useAuth();

    const businessName = user?.business_name || "";

    const email = user?.email || "";

    // Also revokes the refresh token on the server
    const handleLogout = async () => {
        await logout();
        navigate("/login", { replace: true });
    };

    const initials = businessName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join("");

    return (
        <>
            {/* Mobile Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/40 lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside
                aria-label="Main navigation"
                className={`
                    fixed inset-y-0 left-0 z-50 print:hidden
                    flex h-dvh w-64 flex-col
                    border-r border-gray-200 bg-white
                    transition-transform duration-300
                    lg:translate-x-0
                    ${isOpen
                        ? "translate-x-0"
                        : "-translate-x-full"}
                `}
            >
                {/* Brand */}
                <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-5">

                    <Link
                        to="/dashboard"
                        className="flex min-w-0 flex-1 items-center gap-3"
                    >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <Package size={23} />
                        </div>

                        <div className="min-w-0">
                            <h1 className="text-lg font-bold text-gray-900">
                                WholesaleDesk
                            </h1>

                            <p className="truncate text-xs text-gray-500">
                                {businessName}
                            </p>
                        </div>
                    </Link>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sidebar"
                        className="text-gray-500 lg:hidden"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto px-3 py-5">

                    {navigation.map((section) => (
                        <div
                            key={section.title}
                            className="mb-6"
                        >
                            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                                {section.title}
                            </p>

                            <div className="space-y-1">

                                {section.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            onClick={onClose}
                                            className={({ isActive }) => `
                                                flex items-center gap-3
                                                rounded-lg px-3 py-2.5
                                                text-sm font-medium
                                                transition-colors
                                                ${isActive
                                                    ? "bg-blue-50 text-blue-700"
                                                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}
                                            `}
                                        >
                                            <Icon
                                                size={19}
                                                className="shrink-0"
                                            />

                                            <span>{item.name}</span>

                                        </NavLink>
                                    );
                                })}

                            </div>
                        </div>
                    ))}

                </nav>

                {/* Sidebar Footer */}
                <div className="border-t border-gray-200 p-4">

                    <Link
                        to="/profile"
                        className="flex items-center gap-3 rounded-lg p-2 hover:bg-gray-50"
                    >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                            {initials}
                        </div>

                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900">
                                {businessName}
                            </p>

                            <p className="truncate text-xs text-gray-500">
                                {email}
                            </p>
                        </div>

                    </Link>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-3 flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600"
                    >
                        <LogOut size={19} />
                        Logout
                    </button>

                </div>

            </aside>
        </>
    );
}