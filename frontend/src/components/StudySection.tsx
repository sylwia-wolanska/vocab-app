import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";

import { errorMessage } from "../api/errors";
import { getStudyCounts } from "../api/study";

export function StudySection({ courseId }: { courseId: number }) {
  const counts = useQuery({
    queryKey: ["courses", courseId, "study"],
    queryFn: () => getStudyCounts(courseId),
  });

  if (counts.isPending) {
    return <p className="mt-6 text-gray-500">Loading your progress…</p>;
  }
  if (counts.isError) {
    return (
      <p role="alert" className="mt-6 text-red-600">
        {errorMessage(counts.error)}
      </p>
    );
  }

  const { due, learn_new, new_total } = counts.data;

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <StudyButton
        to={`/courses/${courseId}/revise`}
        label={`Revise (${due})`}
        hint={
          due > 0 ? "Up to 10 words per round" : "Nothing to revise right now"
        }
        enabled={due > 0}
      />
      <StudyButton
        to={`/courses/${courseId}/learn`}
        label={`Learn new (${learn_new})`}
        hint={
          new_total > 0
            ? `${new_total} new words in this course`
            : "No new words. Add some from Excel."
        }
        enabled={learn_new > 0}
      />
    </div>
  );
}

type StudyButtonProps = {
  to: string;
  label: string;
  hint: string;
  enabled: boolean;
};

function StudyButton({ to, label, hint, enabled }: StudyButtonProps) {
  const content = (
    <>
      <span className="block text-lg font-semibold">{label}</span>
      <span className="block text-sm opacity-80">{hint}</span>
    </>
  );

  if (!enabled) {
    return (
      <div
        aria-disabled="true"
        className="rounded-lg border border-gray-200 bg-gray-100 p-4 text-gray-400"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={to}
      className="rounded-lg bg-blue-600 p-4 text-white hover:bg-blue-700"
    >
      {content}
    </Link>
  );
}
