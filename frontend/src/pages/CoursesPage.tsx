import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { listCourses } from "../api/courses";
import { errorMessage } from "../api/errors";
import { CreateCourseForm } from "../components/CreateCourseForm";

export function CoursesPage() {
  const courses = useQuery({ queryKey: ["courses"], queryFn: listCourses });

  return (
    <section>
      <h1 className="text-2xl font-bold text-gray-900">My courses</h1>

      {courses.isPending && (
        <p className="mt-4 text-gray-500">Loading your courses…</p>
      )}

      {courses.isError && (
        <p role="alert" className="mt-4 text-red-600">
          {errorMessage(courses.error)}
        </p>
      )}

      {courses.isSuccess && courses.data.length === 0 && (
        <p className="mt-4 text-gray-600">You have no courses yet.</p>
      )}

      {courses.isSuccess && courses.data.length > 0 && (
        <ul className="mt-4 space-y-2">
          {courses.data.map((course) => (
            <li key={course.id}>
              <Link
                to={`/courses/${course.id}`}
                className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-blue-400"
              >
                <span className="font-medium text-gray-900">{course.name}</span>
                <span className="ml-2 text-sm text-gray-500">
                  {course.source_language} → {course.target_language}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <CreateCourseForm />
    </section>
  );
}
