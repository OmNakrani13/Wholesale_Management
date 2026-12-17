import {
    useEffect,
    useState,
} from "react";

import {
    useParams,
    useNavigate,
} from "react-router-dom";

import {
    ArrowLeft,
    Plus,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import VendorInformation from "../components/vendors/VendorInformation";

import VendorInventoryTable from "../components/vendors/VendorInventoryTable";

import VendorPurchaseHistory from "../components/vendors/VendorPurchaseHistory";

import VendorProductModal from "../components/vendors/VendorProductModal";

import {
    getVendorDetails,
    getVendorProducts,
    getMasterProducts,
    getVendorPurchaseOrders,
} from "../services/vendorProduct.service";


export default function VendorDetails() {

    const { id } = useParams();

    const navigate = useNavigate();

    const {
        accessToken,
        loading: authLoading,
    } = useAuth();


    // ========================================
    // States
    // ========================================

    const [vendor, setVendor] = useState(null);

    const [vendorProducts, setVendorProducts] =
        useState([]);

    const [masterProducts, setMasterProducts] =
        useState([]);

    const [purchaseOrders, setPurchaseOrders] =
        useState([]);

    const [activeTab, setActiveTab] =
        useState("inventory");

    const [modal, setModal] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [serverError, setServerError] =
        useState("");

    const [ordersLoading, setOrdersLoading] =
        useState(false);

    const [ordersError, setOrdersError] =
        useState("");


    // ========================================
    // Fetch Vendor and Products
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        if (!accessToken) {

            setVendor(null);

            setVendorProducts([]);

            setMasterProducts([]);

            setLoading(false);

            setServerError("Authentication required.");

            return;

        }


        const controller = new AbortController();

        let active = true;


        const fetchData = async () => {

            setLoading(true);

            setServerError("");

            setModal(null);

            setVendor(null);


            try {

                const [
                    vendorResult,
                    inventoryResult,
                    productsResult,
                ] = await Promise.all([

                    getVendorDetails(
                        id,
                        accessToken,
                        controller.signal
                    ),

                    getVendorProducts(
                        id,
                        accessToken,
                        controller.signal
                    ),

                    getMasterProducts(
                        accessToken,
                        controller.signal
                    ),

                ]);


                if (!active) return;


                if (
                    !vendorResult.vendor ||
                    !Array.isArray(inventoryResult.products) ||
                    !Array.isArray(productsResult.products)
                ) {
                    throw new Error("Invalid server response.");
                }


                setVendor(vendorResult.vendor);

                setVendorProducts(
                    inventoryResult.products
                );

                setMasterProducts(
                    productsResult.products
                );

            } catch (error) {

                if (
                    active &&
                    error.name !== "AbortError"
                ) {
                    setServerError(error.message);
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };


        fetchData();


        return () => {

            active = false;

            controller.abort();

        };

    }, [
        id,
        accessToken,
        authLoading,
    ]);


    // ========================================
    // Fetch Purchase Order History
    // ========================================

    useEffect(() => {

        if (
            authLoading ||
            !accessToken ||
            activeTab !== "orders"
        ) return;


        const controller = new AbortController();

        let active = true;


        const fetchOrders = async () => {

            setOrdersLoading(true);

            setOrdersError("");

            setPurchaseOrders([]);


            try {

                const result = await getVendorPurchaseOrders(
                    id,
                    accessToken,
                    controller.signal
                );


                if (!Array.isArray(result.orders)) {
                    throw new Error("Invalid purchase order response.");
                }


                if (active) {

                    setPurchaseOrders(result.orders);

                }

            } catch (error) {

                if (
                    active &&
                    error.name !== "AbortError"
                ) {

                    setOrdersError(error.message);

                }

            } finally {

                if (active) {
                    setOrdersLoading(false);
                }

            }

        };


        fetchOrders();


        return () => {

            active = false;

            controller.abort();

        };

    }, [
        activeTab,
        id,
        accessToken,
        authLoading,
    ]);


    // ========================================
    // Filter Available Master Products
    // ========================================

    const assignedProductIds = new Set(

        vendorProducts.map(
            (item) => item.product_id
        )

    );


    const availableProducts = masterProducts.filter(

        (product) =>

            product.status === "Active" &&

            !assignedProductIds.has(product.id)

    );


    // ========================================
    // Modal Management
    // ========================================

    const openModal = (
        type,
        vendorProduct = null
    ) => {

        setModal({
            type,
            vendorProduct,
        });

    };


    const closeModal = () => {

        setModal(null);

    };


    // ========================================
    // Update UI After Backend Success
    // ========================================

    const handleSuccess = (
        type,
        savedProduct
    ) => {

        setVendorProducts((previous) => {

            if (type === "remove") {

                return previous.filter(
                    (item) =>
                        item.id !== savedProduct.id
                );

            }


            const exists = previous.some(
                (item) =>
                    item.id === savedProduct.id
            );


            if (exists) {

                return previous.map(
                    (item) =>

                        item.id === savedProduct.id

                            ? savedProduct

                            : item
                );

            }


            return [
                savedProduct,
                ...previous,
            ];

        });

    };


    // ========================================
    // Loading
    // ========================================

    if (loading || authLoading) {

        return (

            <div className="p-12 text-center text-sm text-gray-500">

                Loading vendor details...

            </div>

        );

    }


    // ========================================
    // Error
    // ========================================

    if (serverError || !vendor) {

        return (

            <div className="space-y-4 p-6">

                <button
                    type="button"
                    onClick={() => navigate("/vendors")}
                    className="flex cursor-pointer items-center gap-2 text-sm text-blue-600"
                >

                    <ArrowLeft size={16} />

                    Back to Vendors

                </button>


                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError || "Vendor not found."}

                </div>

            </div>

        );

    }


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">

            {/* Page Header */}

            <div className="space-y-3">

                <button
                    type="button"
                    onClick={() => navigate("/vendors")}
                    className="flex cursor-pointer items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
                >

                    <ArrowLeft size={16} />

                    Back to Vendors

                </button>


                <h1 className="text-2xl font-bold text-gray-900">

                    {vendor.vendor_name}

                </h1>

            </div>


            {/* Vendor Information */}

            <VendorInformation
                vendor={vendor}
                totalProducts={vendorProducts.length}
            />


            {/* Main Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Tabs */}

                <div className="flex overflow-x-auto border-b border-gray-200">

                    <button
                        type="button"
                        aria-pressed={activeTab === "inventory"}
                        onClick={() =>
                            setActiveTab("inventory")
                        }
                        className={`cursor-pointer whitespace-nowrap border-b-2 px-6 py-4 text-sm font-medium ${
                            activeTab === "inventory"

                                ? "border-blue-600 text-blue-600"

                                : "border-transparent text-gray-500 hover:text-gray-900"
                        }`}
                    >

                        Vendor Inventory

                    </button>


                    <button
                        type="button"
                        aria-pressed={activeTab === "orders"}
                        onClick={() =>
                            setActiveTab("orders")
                        }
                        className={`cursor-pointer whitespace-nowrap border-b-2 px-6 py-4 text-sm font-medium ${
                            activeTab === "orders"

                                ? "border-blue-600 text-blue-600"

                                : "border-transparent text-gray-500 hover:text-gray-900"
                        }`}
                    >

                        Purchase Order History

                    </button>

                </div>


                {/* Vendor Inventory Tab */}

                {activeTab === "inventory" && (

                    <>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">

                            <p className="text-sm text-gray-500">

                                {vendorProducts.length} products

                            </p>


                            <button
                                type="button"
                                disabled={
                                    availableProducts.length === 0 ||
                                    vendor.status === "Inactive"
                                }
                                onClick={() =>
                                    openModal("add")
                                }
                                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >

                                <Plus size={16} />

                                Add Product to Vendor

                            </button>

                        </div>


                        <VendorInventoryTable
                            products={vendorProducts}
                            onAction={openModal}
                        />

                    </>

                )}


                {/* Purchase Order History Tab */}

                {activeTab === "orders" && (

                    ordersLoading ? (

                        <div className="p-12 text-center text-sm text-gray-500">

                            Loading purchase orders...

                        </div>

                    ) : ordersError ? (

                        <div
                            role="alert"
                            className="m-5 rounded-lg bg-red-50 p-4 text-sm text-red-600"
                        >

                            {ordersError}

                        </div>

                    ) : (

                        <VendorPurchaseHistory
                            orders={purchaseOrders}
                        />

                    )

                )}

            </section>


            {/* Modal */}

            {modal && (

                <VendorProductModal
                    key={`${modal.type}-${modal.vendorProduct?.id ?? "new"}`}
                    type={modal.type}
                    vendorId={vendor.id}
                    vendorProduct={modal.vendorProduct}
                    availableProducts={availableProducts}
                    accessToken={accessToken}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                />

            )}

        </div>

    );

}