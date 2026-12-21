import {
    useEffect,
    useRef,
    useState,
} from "react";

import { X } from "lucide-react";

import Footer from "../common/Footer";

import { cancelStoreOrder } from "../../services/storeOrder.service";


// Pending: the whole order is cancelled.
// With deliveries: only the remaining quantities are cancelled (Partially Closed).
export default function CancelStoreOrderModal({

    order,

    onClose,

    onSuccess,

}) {

    const dialogRef = useRef(null);

    const [isSubmitting, setIsSubmitting] = useState(false);

    const [serverError, setServerError] = useState("");

    const hasDeliveries = Number(order.delivered_quantity) > 0;

    const title = hasDeliveries ? "Cancel Remaining" : "Cancel Order";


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


    const handleCancel = async () => {

        if (isSubmitting) return;

        setIsSubmitting(true);

        setServerError("");

        try {

            const result = await cancelStoreOrder(order.id);

            if (!result.store_order) {

                throw new Error("Invalid server response.");

            }

            onSuccess(result.store_order);

        } catch (error) {

            setServerError(
                error.message ||
                "Failed to cancel store order."
            );

        } finally {

            setIsSubmitting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            aria-labelledby="cancel-so-title"
            onCancel={(e) => {

                e.preventDefault();

                if (!isSubmitting) onClose();

            }}
            onClick={(e) => {

                if (e.target === dialogRef.current && !isSubmitting) {

                    onClose();

                }

            }}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50"
        >

            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2
                    id="cancel-so-title"
                    className="text-lg font-semibold text-gray-900"
                >

                    {title}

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

                <p className="text-sm leading-relaxed text-gray-700">

                    {hasDeliveries ? (

                        <>

                            Cancel the remaining quantities on
                            {" "}<strong>{order.so_number}</strong>?
                            Inventory is not changed and the status changes to
                            {" "}<strong>Partially Closed</strong>.

                        </>

                    ) : (

                        <>

                            Cancel <strong>{order.so_number}</strong>?
                            No products will be delivered and the status will change to
                            {" "}<strong>Cancelled</strong>.

                        </>

                    )}

                </p>

            </div>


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

                    {isSubmitting ? "Cancelling..." : title}

                </button>

            </Footer>

        </dialog>

    );

}
