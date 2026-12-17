import {
    useEffect,
    useRef,
    useState,
} from "react";

import { X } from "lucide-react";

import Footer from "../common/Footer";

import {
    cancelPurchaseOrder,
} from "../../services/purchaseOrder.service";


export default function CancelPurchaseOrderModal({

    order,

    accessToken,

    onClose,

    onSuccess,

}) {

    const dialogRef = useRef(null);

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [serverError, setServerError] =
        useState("");


    // Open Dialog

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog.open) {

            dialog.showModal();

        }

        return () => {

            if (dialog.open) {

                dialog.close();

            }

        };

    }, []);


    // Cancel Purchase Order

    const handleCancel = async () => {

        if (isSubmitting) return;

        setIsSubmitting(true);

        setServerError("");

        try {

            const result = await cancelPurchaseOrder(

                order.id,

                accessToken

            );


            if (!result.purchase_order) {

                throw new Error(
                    "Invalid server response."
                );

            }


            onSuccess(result.purchase_order);

            onClose();

        } catch (error) {

            setServerError(

                error.message ||
                "Failed to cancel purchase order."

            );

        } finally {

            setIsSubmitting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="cancel-po-title"
            onCancel={(e) => {

                e.preventDefault();

                if (!isSubmitting) onClose();

            }}
            onClick={(e) => {

                if (
                    e.target === dialogRef.current &&
                    !isSubmitting
                ) {

                    onClose();

                }

            }}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50"
        >

            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="cancel-po-title"
                    className="text-lg font-semibold text-gray-900"
                >

                    Cancel Purchase Order

                </h2>


                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    aria-label="Close modal"
                    className="cursor-pointer rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                >

                    <X size={20} />

                </button>

            </div>


            {/* Modal Body */}

            <div className="space-y-4 p-6">

                {serverError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                    >

                        {serverError}

                    </div>

                )}


                {/* Order Information */}

                <div className="space-y-1 rounded-lg border border-gray-200 bg-gray-50 p-4">

                    <p className="text-xs text-gray-500">

                        Purchase Order Number

                    </p>

                    <p className="font-semibold text-gray-900">

                        {order.po_number}

                    </p>

                    <p className="text-sm text-gray-600">

                        {order.vendor?.vendor_name ||
                            order.vendor_name}

                    </p>

                    <p className="text-xs font-medium text-orange-600">

                        {order.status}

                    </p>

                </div>


                {/* Confirmation Message */}

                <p className="text-sm leading-relaxed text-gray-700">

                    Cancel this purchase order?
                    Products not yet received will not
                    be received.

                    {" "}

                    {order.status === "Partially Received" ? (

                        <>

                            Previously received stock will remain
                            unchanged, and the order will become

                            {" "}

                            <strong>Partially Closed.</strong>

                        </>

                    ) : (

                        <>

                            The status will change to

                            {" "}

                            <strong>Cancelled.</strong>

                        </>

                    )}

                </p>

            </div>


            {/* Existing Common Footer */}

            <Footer>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
                >

                    Go Back

                </button>


                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleCancel}
                    className="cursor-pointer rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >

                    {isSubmitting

                        ? "Cancelling..."

                        : "Cancel Purchase Order"}

                </button>

            </Footer>

        </dialog>

    );

}