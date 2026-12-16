export default function ComingSoon({ title }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50">
            <h1 className="text-3xl font-bold text-gray-900">
                {title}
            </h1>

            <p className="mt-3 text-gray-500">
                This module is under development.
            </p>
        </div>
    );
}