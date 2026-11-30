import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";

import { getCourse } from "../api/courses";
import { errorMessage } from "../api/errors";
import { ImportSection } from "../components/ImportSection";
import { StudySection } from "../components/StudySection";

export function CoursePage() {
  const courseId = Number(useParams().courseId);
  const isValidId = Number.isInteger(courseId) && courseId > 0;

  const course = useQuery({
    queryKey: ["courses", courseId],
    queryFn: () => getCourse(courseId),
    enabled: isValidId,
  });

  return (
    <section>
      <Link to="/" className="text-sm text-blue-600">
        ← My courses
      </Link>

      {!isValidId && (
        <p role="alert" className="mt-4 text-red-600">
          This course does not exist
        </p>
      )}

      {isValidId && course.isPending && (
        <p className="mt-4 text-gray-500">Loading the course…</p>
      )}

      {course.isError && (
        <p role="alert" className="mt-4 text-red-600">
          {errorMessage(course.error)}
        </p>
      )}

      {course.isSuccess && (
        <>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            {course.data.name}
          </h1>
          <p className="text-sm text-gray-500">
            {course.data.source_language} → {course.data.target_language}
          </p>
          <StudySection courseId={course.data.id} />
          <ImportSection courseId={course.data.id} />
        </>
      )}
    </section>
  );
}
