export default function ComingSoon({ title }) {
    return (
        <div className="flex min-h-[calc(100vh-7rem)] flex-col items-center justify-center">
            <h1 className="text-3xl font-bold text-gray-900">
                {title}
            </h1>

            <p className="mt-3 text-gray-500">
                This module is under development.
            </p>
        </div>
    );
}