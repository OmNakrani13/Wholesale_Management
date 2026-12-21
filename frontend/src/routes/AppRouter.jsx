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
import VendorDetails from "../pages/VendorDetails";
import Stores from "../pages/Stores";
import PurchaseOrders from "../pages/PurchaseOrders";
import CreatePurchaseOrder from "../pages/CreatePurchaseOrder";
import PurchaseOrderDetails from "../pages/PurchaseOrderDetails";
import StoreOrders from "../pages/StoreOrders";
import CreateStoreOrder from "../pages/CreateStoreOrder";
import StoreOrderDetails from "../pages/StoreOrderDetails";
import Profile from "../pages/Profile";


const router = createBrowserRouter([

    // ========================================
    // Guest Routes
    // ========================================

    {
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


    // ========================================
    // Dashboard Routes
    // ========================================

    {
        element: <DashboardLayout />,

        children: [

            {
                path: "/dashboard",
                element: <Dashboard />,
            },


            // Inventory Management

            {
                path: "/products",
                element: <Products />,
            },
            {
                path: "/inventory",
                element: <Inventory />,
            },


            // Purchase Management

            {
                path: "/vendors",
                element: <Vendors />,
            },
            {
                path: "/vendors/:id",
                element: <VendorDetails />,
            },
            {
                path: "/purchase-orders",
                element: <PurchaseOrders />,
            },
            {
                path: "/purchase-orders/create",
                element: <CreatePurchaseOrder />,
            },
            {
                path: "/purchase-orders/:id",
                element: <PurchaseOrderDetails />,
            },
            {
                path: "/purchase-planning",
                element: <ComingSoon title="Purchase Planning" />,
            },


            // Sales Management

            {
                path: "/stores",
                element: <Stores />,
            },
            {
                path: "/store-orders",
                element: <StoreOrders />,
            },
            {
                path: "/store-orders/create",
                element: <CreateStoreOrder />,
            },
            {
                path: "/store-orders/:id",
                element: <StoreOrderDetails />,
            },
            {
                path: "/store-orders/:id/edit",
                element: <CreateStoreOrder />,
            },


            // Reports

            {
                path: "/sales-reports",
                element: <ComingSoon title="Sales Reports" />,
            },
            {
                path: "/purchase-invoice-reports",
                element: <ComingSoon title="Purchase Invoice Reports" />,
            },


            // Profile

            {
                path: "/profile",
                element: <Profile />,
            },

        ],
    },

]);

export default router;