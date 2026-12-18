import { useEffect, useState } from "react";

import {
    Plus,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import VendorTable from "../components/vendors/VendorTable";

import VendorModal from "../components/vendors/VendorModal";

import { getVendors } from "../services/vendor.service";


const PAGE_SIZE = 15;


// ========================================
// Main Vendors Page
// ========================================

export default function Vendors() {

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [vendors, setVendors] = useState([]);

    const [search, setSearch] = useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] =
        useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);


    // ========================================
    // Fetch Vendors
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchVendors = async () => {

            setLoading(true);

            setServerError("");

            try {

                const result = await getVendors(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(result?.vendors)) {

                    throw new Error(
                        "Invalid vendor response"
                    );

                }

                setVendors(result.vendors);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {
                    return;
                }

                setServerError(
                    error.message ||
                    "Failed to fetch vendors"
                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        };

        fetchVendors();

        return () => controller.abort();

    }, [authLoading, refreshKey]);


    // ========================================
    // Search and Status Filter
    // ========================================

    const query = search.trim().toLowerCase();

    const filteredVendors = vendors.filter((vendor) => {

        const matchesSearch = [

            vendor.vendor_name,

            vendor.contact_person,

            vendor.email,

            vendor.phone,

            `V-${vendor.id}`,

        ].some((value) =>

            String(value ?? "")
                .toLowerCase()
                .includes(query)

        );


        const matchesStatus =

            statusFilter === "all" ||

            vendor.status === statusFilter;


        return matchesSearch && matchesStatus;

    });


    // ========================================
    // Pagination
    // ========================================

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredVendors.length / PAGE_SIZE
        )

    );


    const currentPage = Math.min(
        page,
        totalPages
    );


    const paginatedVendors = filteredVendors.slice(

        (currentPage - 1) * PAGE_SIZE,

        currentPage * PAGE_SIZE

    );


    // ========================================
    // Open Modal
    // ========================================

    const openModal = (
        type,
        vendor = null
    ) => {

        setModal({

            type,

            vendor,

        });

    };


    // ========================================
    // Close Modal
    // ========================================

    const closeModal = () => {

        setModal(null);

    };


    // ========================================
    // Handle Backend Saved Vendor
    // ========================================

    const handleSave = (savedVendor) => {

        setVendors((previous) => {

            const exists = previous.some(

                (vendor) =>
                    vendor.id === savedVendor.id

            );


            if (exists) {

                return previous.map((vendor) =>

                    vendor.id === savedVendor.id

                        ? {
                            ...vendor,
                            ...savedVendor,
                        }

                        : vendor

                );

            }


            return [

                {
                    total_products: 0,
                    ...savedVendor,
                },

                ...previous,

            ];

        });


        setSearch("");

        setStatusFilter("all");

        setPage(1);

    };


    // ========================================
    // Refresh Vendors
    // ========================================

    const refreshVendors = () => {

        setRefreshKey(
            (previous) => previous + 1
        );

    };


    // ========================================
    // Main UI
    // ========================================

    return (

        <div className="space-y-6 p-4 sm:p-6">


            {/* Page Header */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-2xl font-bold text-gray-900">

                        Vendors

                    </h1>

                    <p className="mt-1 text-sm text-gray-500">

                        Manage your suppliers and vendor relationships.

                    </p>

                </div>


                <div className="flex items-center gap-3">


                    {/* Refresh Button */}

                    <button
                        type="button"
                        onClick={refreshVendors}
                        disabled={loading || authLoading}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                    >

                        <RefreshCw
                            size={16}
                            className={
                                loading
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Refresh

                    </button>


                    {/* Add Vendor Button */}

                    <button
                        type="button"
                        onClick={() => openModal("add")}
                        disabled={loading || authLoading}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >

                        <Plus size={18} />

                        Add Vendor

                    </button>

                </div>

            </div>


            {/* Server Error */}

            {serverError && (

                <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                >

                    {serverError}

                </div>

            )}


            {/* Vendor Table Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">


                {/* Search and Filter */}

                <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-5">


                    {/* Search Input */}

                    <div className="relative w-full sm:max-w-sm">

                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />


                        <input
                            type="search"
                            value={search}
                            onChange={(e) => {

                                setSearch(e.target.value);

                                setPage(1);

                            }}
                            placeholder="Search vendor..."
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                        />

                    </div>


                    {/* Status Filter */}

                    <select
                        value={statusFilter}
                        onChange={(e) => {

                            setStatusFilter(e.target.value);

                            setPage(1);

                        }}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none"
                    >

                        <option value="all">

                            All Status

                        </option>

                        <option value="Active">

                            Active

                        </option>

                        <option value="Inactive">

                            Inactive

                        </option>

                    </select>

                </div>


                {/* Loading State */}

                {loading || authLoading ? (

                    <div className="py-16 text-center text-sm text-gray-500">

                        Loading vendors...

                    </div>

                ) : !serverError ? (

                    <>


                        {/* Vendor Table */}

                        <VendorTable
                            vendors={paginatedVendors}
                            onAction={openModal}
                        />


                        {/* Pagination */}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4">

                            <p className="text-sm text-gray-500">

                                Showing{" "}

                                <strong>

                                    {filteredVendors.length === 0

                                        ? 0

                                        : (currentPage - 1) *
                                            PAGE_SIZE + 1}

                                    –

                                    {Math.min(
                                        currentPage * PAGE_SIZE,
                                        filteredVendors.length
                                    )}

                                </strong>

                                {" "}of{" "}

                                <strong>

                                    {filteredVendors.length}

                                </strong>

                                {" "}vendors

                            </p>


                            <div className="flex items-center gap-2">


                                {/* Previous Page */}

                                <button
                                    type="button"
                                    aria-label="Previous page"
                                    disabled={currentPage === 1}
                                    onClick={() =>
                                        setPage(currentPage - 1)
                                    }
                                    className="cursor-pointer rounded-lg border border-gray-300 p-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                    <ChevronLeft size={16} />

                                </button>


                                {/* Current Page */}

                                <span className="px-2 text-sm font-medium">

                                    {currentPage} / {totalPages}

                                </span>


                                {/* Next Page */}

                                <button
                                    type="button"
                                    aria-label="Next page"
                                    disabled={
                                        currentPage >= totalPages
                                    }
                                    onClick={() =>
                                        setPage(currentPage + 1)
                                    }
                                    className="cursor-pointer rounded-lg border border-gray-300 p-2 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                    <ChevronRight size={16} />

                                </button>

                            </div>

                        </div>

                    </>

                ) : null}

            </section>


            {/* Vendor Modal */}

            {modal && (

                <VendorModal
                    key={`${modal.type}-${modal.vendor?.id ?? "new"}`}
                    type={modal.type}
                    vendor={modal.vendor}
                    onClose={closeModal}
                    onSave={handleSave}
                />

            )}

        </div>

    );

}