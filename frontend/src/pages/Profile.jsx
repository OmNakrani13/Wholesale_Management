import { useEffect, useState } from "react";

import { RefreshCw, LoaderCircle } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import ProfileHeader from "../components/profile/ProfileHeader";

import BusinessDetails from "../components/profile/BusinessDetails";

import ChangePassword from "../components/profile/ChangePassword";

import { getProfile } from "../services/profile.service";


export default function Profile() {

    const { loading: authLoading, setUser: setAuthUser } = useAuth();


    // ========================================
    // States
    // ========================================

    const [user, setUser] = useState(null);

    const [business, setBusiness] = useState(null);

    const [loading, setLoading] = useState(true);

    const [serverError, setServerError] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);


    // ========================================
    // Fetch Profile
    // ========================================

    useEffect(() => {

        if (authLoading) return;

        const controller = new AbortController();

        const fetchProfile = async () => {

            setLoading(true);

            setServerError("");

            try {

                const result = await getProfile(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (!result.user?.id) {

                    throw new Error("Invalid profile response");

                }

                setUser(result.user);

                setBusiness(result.user);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    error.name === "AbortError"
                ) {

                    return;

                }

                setServerError(

                    error.message ||
                    "Failed to fetch profile details"

                );

            } finally {

                if (!controller.signal.aborted) {

                    setLoading(false);

                }

            }

        };

        fetchProfile();

        return () => controller.abort();

    }, [authLoading, refreshKey]);


    // ========================================
    // Update Business Details
    // ========================================

    const handleBusinessSave = (updatedBusiness) => {

        setBusiness((previous) => ({

            ...previous,
            ...updatedBusiness,

        }));

        setUser((previous) => ({

            ...previous,
            ...updatedBusiness,

        }));

        // sidebar shows the business name too
        setAuthUser((previous) => ({

            ...previous,
            ...updatedBusiness,

        }));

    };


    // ========================================
    // Refresh Profile
    // ========================================

    const refreshProfile = () => {

        setRefreshKey((previous) => previous + 1);

    };


    // ========================================
    // Loading State
    // ========================================

    if (loading || authLoading) {

        return (

            <div className="flex min-h-96 items-center justify-center">

                <div className="flex flex-col items-center gap-3">

                    <LoaderCircle
                        size={30}
                        className="animate-spin text-blue-600"
                    />

                    <p className="text-sm text-gray-500">

                        Loading profile details...

                    </p>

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

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div>

                    <h1 className="text-2xl font-bold text-gray-900">

                        Profile & Settings

                    </h1>

                    <p className="mt-1 text-sm text-gray-500">

                        Manage your personal information, business details and account security.

                    </p>

                </div>

                <button
                    type="button"
                    onClick={refreshProfile}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >

                    <RefreshCw size={16} />

                    Refresh

                </button>

            </div>


            {/* Server Error */}

            {serverError ? (

                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">

                    {serverError}

                </div>

            ) : (

                <>

                    {/* Profile Overview */}

                    <ProfileHeader
                        user={user}
                        business={business}
                    />


                    {/* Profile Forms */}

                    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">


                        {/* Left Section */}

                        <div className="space-y-6 xl:col-span-2">

                            <BusinessDetails
                                business={business}
                                onSave={handleBusinessSave}
                            />

                        </div>


                        {/* Right Section */}

                        <div className="xl:col-span-1">

                            <ChangePassword />

                        </div>

                    </div>

                </>

            )}

        </div>

    );

}