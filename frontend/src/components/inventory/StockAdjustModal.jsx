import {
    useEffect,
    useRef,
    useState,
} from "react";

import { X } from "lucide-react";

import Footer from "../common/Footer";

import {
    adjustStock,
} from "../../services/inventory.service";


export default function StockAdjustModal({
    product,
    accessToken,
    onClose,
    onSuccess,
}) {

    const dialogRef = useRef(null);

    const currentStock = Number(product.available_stock ?? 0);

    const [newStock, setNewStock] = useState(
        String(currentStock)
    );

    const [reason, setReason] = useState("");

    const [serverError, setServerError] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);


    useEffect(() => {

        const dialog = dialogRef.current;

        dialog.showModal();

        return () => dialog.close();

    }, []);


    const difference =
        Number(newStock || 0) - currentStock;


    const handleSubmit = async (e) => {

        e.preventDefault();

        if (isSubmitting) return;

        setServerError("");

        const quantity = Number(newStock);


        if (
            newStock.trim() === "" ||
            !Number.isSafeInteger(quantity) ||
            quantity < 0
        ) {

            setServerError(
                "Please enter a valid stock quantity."
            );

            return;

        }


        if (!reason.trim()) {

            setServerError(
                "Please provide an adjustment reason."
            );

            return;

        }


        if (difference === 0) {

            setServerError(
                "New stock is the same as current stock."
            );

            return;

        }


        setIsSubmitting(true);

        try {

            await adjustStock(
                product.product_id,
                {
                    new_stock: quantity,
                    expected_stock: Number(
                        product.available_stock
                    ),
                    reason: reason.trim(),
                },
                accessToken
            );

            onSuccess();

            onClose();

        } catch (error) {

            setServerError(error.message);

        } finally {

            setIsSubmitting(false);

        }

    };


    return (

        <dialog
            ref={dialogRef}
            onCancel={(e) => {

                e.preventDefault();

                if (!isSubmitting) onClose();

            }}
            className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-0 shadow-xl backdrop:bg-black/50"
        >

            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">

                <h2 className="text-lg font-semibold">
                    Adjust Stock
                </h2>

                <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onClose}
                    className="cursor-pointer rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                    <X size={20} />
                </button>

            </div>


            <form onSubmit={handleSubmit}>

                <div className="space-y-5 p-6">

                    {serverError && (

                        <div
                            role="alert"
                            className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
                        >
                            {serverError}
                        </div>

                    )}


                    <div>

                        <h3 className="font-semibold text-gray-900">
                            {product.name}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                            SKU: {product.sku}
                        </p>

                    </div>


                    <div className="grid grid-cols-2 gap-3">

                        <div className="rounded-lg bg-gray-100 p-4">

                            <p className="text-xs text-gray-500">
                                Current Stock
                            </p>

                            <p className="mt-1 text-xl font-bold">
                                {product.available_stock}
                            </p>

                        </div>

                        <div className="rounded-lg bg-gray-100 p-4">

                            <p className="text-xs text-gray-500">
                                Stock Difference
                            </p>

                            <p
                                className={`mt-1 text-xl font-bold ${
                                    difference >= 0
                                        ? "text-green-600"
                                        : "text-red-600"
                                }`}
                            >

                                {difference > 0 ? "+" : ""}

                                {difference}

                            </p>

                        </div>

                    </div>


                    <label className="block">

                        <span className="mb-2 block text-sm font-medium text-gray-700">
                            New Stock Quantity
                        </span>

                        <input
                            type="number"
                            min="0"
                            step="1"
                            required
                            disabled={isSubmitting}
                            value={newStock}
                            onChange={(e) =>
                                setNewStock(e.target.value)
                            }
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-600"
                        />

                    </label>


                    <label className="block">

                        <span className="mb-2 block text-sm font-medium text-gray-700">
                            Adjustment Reason
                        </span>

                        <textarea
                            rows={3}
                            required
                            maxLength={500}
                            disabled={isSubmitting}
                            value={reason}
                            onChange={(e) =>
                                setReason(e.target.value)
                            }
                            placeholder="Damaged stock, physical count correction, etc."
                            className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-600"
                        />

                    </label>

                </div>


                <Footer>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSubmitting}
                        className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={isSubmitting || difference === 0}
                        className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        {isSubmitting
                            ? "Updating..."
                            : "Confirm Adjustment"}

                    </button>

                </Footer>

            </form>

        </dialog>

    );

}