import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section>
      <h1 className="text-2xl font-bold text-gray-900">Page not found</h1>
      <p className="mt-2 text-gray-600">
        This page does not exist yet, or the address is wrong.
      </p>
      <Link to="/" className="mt-4 inline-block text-blue-600 underline">
        Back to my courses
      </Link>
    </section>
  );
}
