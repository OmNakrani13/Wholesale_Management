import { createBrowserRouter } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Dashboard from "../pages/Dashboard";
import ComingSoon from "../pages/ComingSoon";
import DashboardLayout from "../layouts/DashboardLayout";
import GuestRoute from "./GuestRoute";
import Products from "../pages/Products";
import Inventory from "../pages/Inventory";
import Vendors from "../pages/Vendors";

const router = createBrowserRouter([
    {
        // Logged-in users skip these pages and go to the dashboard.
        element: <GuestRoute />,

        children: [
            {
                path: "/",
                element: <Login />,
            },
            {
                path: "/login",
                element: <Login />,
            },
            {
                path: "/register",
                element: <Register />,
            },
        ],
    },
    {
        // Every page here needs a login and opens inside the dashboard
        // (sidebar + top bar).
        element: <DashboardLayout />,

        children: [
            {
                path: "/dashboard",
                element: <Dashboard />,
            },
            {
                path: "/products",
                element: <Products />,
            },
            {
                path: "/inventory",
                element: <Inventory title="Inventory" />,
            },
            {
                path: "/vendors",
                element: <Vendors title="Vendors" />,
            },
            {
                path: "/purchase-orders",
                element: <ComingSoon title="Purchase Orders" />,
            },
            {
                path: "/purchase-planning",
                element: <ComingSoon title="Purchase Planning" />,
            },
            {
                path: "/stores",
                element: <ComingSoon title="Stores" />,
            },
            {
                path: "/store-orders",
                element: <ComingSoon title="Store Orders" />,
            },
            {
                path: "/sales-reports",
                element: <ComingSoon title="Sales Reports" />,
            },
            {
                path: "/purchase-invoice-reports",
                element: <ComingSoon title="Purchase Invoice Reports" />,
            },
            {
                path: "/profile",
                element: <ComingSoon title="Profile" />,
            },
        ],
    },
]);

export default router;