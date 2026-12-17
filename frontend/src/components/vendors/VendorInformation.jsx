export default function VendorInformation({
    vendor,
    totalProducts,
}) {
    return (
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">

                {/* Vendor Information */}

                <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Vendor Information
                    </h3>

                    <div className="space-y-2 text-sm text-gray-700">

                        <p>
                            Vendor ID:{" "}
                            <span className="font-mono">
                                V-{vendor.id}
                            </span>
                        </p>

                        <p className="font-semibold text-gray-900">
                            {vendor.vendor_name}
                        </p>

                        <p>
                            GST:{" "}
                            <span className="font-mono">
                                {vendor.gst_number || "—"}
                            </span>
                        </p>

                    </div>
                </div>


                {/* Contact Details */}

                <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Contact Details
                    </h3>

                    <div className="space-y-2 break-words text-sm text-gray-700">

                        <p>{vendor.contact_person}</p>

                        <p>{vendor.phone}</p>

                        <p>{vendor.email}</p>

                    </div>
                </div>


                {/* Address */}

                <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Address
                    </h3>

                    <p className="text-sm leading-relaxed text-gray-700">
                        {vendor.address}
                    </p>
                </div>


                {/* Total Products */}

                <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Total Products
                    </h3>

                    <p className="text-2xl font-bold text-gray-900">
                        {totalProducts ?? "—"}
                    </p>
                </div>

            </div>

        </section>
    );
}