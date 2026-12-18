import { useEffect, useState } from "react";

import {
    Plus,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import StoreTable from "../components/stores/StoreTable";
import StoreModal from "../components/stores/StoreModal";

import { getStores } from "../services/store.service";


const PAGE_SIZE = 10;


// ========================================
// Main Stores Page
// ========================================

export default function Stores() {

    const { loading: authLoading } = useAuth();


    // ========================================
    // States
    // ========================================

    const [stores, setStores] = useState([]);

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [modal, setModal] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);


    // ========================================
    // Fetch Stores From Backend
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchStores = async () => {

            try {

                setLoading(true);
                setServerError("");

                const result = await getStores(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(result.stores)) {
                    throw new Error(
                        "Invalid server response."
                    );
                }

                setStores(result.stores);

            } catch (error) {

                if (
                    !controller.signal.aborted &&
                    error.name !== "AbortError"
                ) {

                    setServerError(
                        error.message ||
                        "Failed to fetch stores."
                    );

                }

            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };

        fetchStores();

        return () => controller.abort();

    }, [authLoading, refreshKey]);


    // ========================================
    // Search Stores
    // ========================================

    const query = search.trim().toLowerCase();

    const filteredStores = stores.filter((store) => {

        return [

            store.store_name,

            store.owner_name,

            store.phone,

            store.email,

            `ST-${store.id}`,

        ].some((value) =>

            String(value ?? "")
                .toLowerCase()
                .includes(query)

        );

    });


    // ========================================
    // Pagination
    // ========================================

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredStores.length / PAGE_SIZE
        )

    );


    const currentPage = Math.min(
        page,
        totalPages
    );


    const paginatedStores = filteredStores.slice(

        (currentPage - 1) * PAGE_SIZE,

        currentPage * PAGE_SIZE

    );


    // ========================================
    // Open Modal
    // ========================================

    const openModal = (
        type,
        store = null
    ) => {

        setModal({
            type,
            store,
        });

    };


    // ========================================
    // Close Modal
    // ========================================

    const closeModal = () => {

        setModal(null);

    };


    // ========================================
    // Handle Saved Store
    // ========================================

    const handleSave = (savedStore) => {

        setStores((previous) => {

            const exists = previous.some(

                (store) =>
                    store.id === savedStore.id

            );


            // Update Existing Store

            if (exists) {

                return previous.map((store) =>

                    store.id === savedStore.id

                        ? {
                            ...store,
                            ...savedStore,
                        }

                        : store

                );

            }


            // Add New Store

            return [

                {
                    total_orders: 0,
                    total_sales: 0,
                    ...savedStore,
                },

                ...previous,

            ];

        });


        setSearch("");

        setPage(1);

    };


    // ========================================
    // Refresh Stores
    // ========================================

    const refreshStores = () => {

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

                        Stores

                    </h1>

                    <p className="mt-1 text-sm text-gray-500">

                        Manage your stores and customer relationships.

                    </p>

                </div>


                <div className="flex items-center gap-3">

                    {/* Refresh Button */}

                    <button
                        type="button"
                        disabled={
                            loading ||
                            authLoading
                        }
                        onClick={refreshStores}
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


                    {/* Add Store Button */}

                    <button
                        type="button"
                        disabled={
                            loading ||
                            authLoading
                        }
                        onClick={() => openModal("add")}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >

                        <Plus size={18} />

                        Add Store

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


            {/* Store Table Card */}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                {/* Search Toolbar */}

                <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-5">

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
                            placeholder="Search stores..."
                            aria-label="Search stores"
                            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-600"
                        />

                    </div>

                </div>


                {/* Loading State */}

                {loading || authLoading ? (

                    <div className="py-16 text-center text-sm text-gray-500">

                        Loading stores...

                    </div>

                ) : !serverError ? (

                    <>

                        {/* Store Table */}

                        <StoreTable
                            stores={paginatedStores}
                            onAction={openModal}
                        />


                        {/* Pagination */}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4">

                            <p className="text-sm text-gray-500">

                                Showing{" "}

                                <strong>

                                    {filteredStores.length === 0

                                        ? 0

                                        : (currentPage - 1) *
                                        PAGE_SIZE + 1}

                                    –

                                    {Math.min(
                                        currentPage * PAGE_SIZE,
                                        filteredStores.length
                                    )}

                                </strong>

                                {" "}of{" "}

                                <strong>

                                    {filteredStores.length}

                                </strong>

                                {" "}stores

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


            {/* Store Modal */}

            {modal && (

                <StoreModal
                    key={`${modal.type}-${modal.store?.id ?? "new"}`}
                    type={modal.type}
                    store={modal.store}
                    onClose={closeModal}
                    onSave={handleSave}
                />

            )}

        </div>

    );

}