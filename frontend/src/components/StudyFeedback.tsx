import { useEffect } from "react";
import { Link } from "react-router";

export type Feedback = { correct: boolean; expected: string };

type FeedbackPanelProps = {
  feedback: Feedback;
  note?: string;
  onContinue: () => void;
};

export function FeedbackPanel({
  feedback,
  note,
  onContinue,
}: FeedbackPanelProps) {
  useEffect(() => {
    if (!feedback.correct) {
      return;
    }
    const timer = window.setTimeout(onContinue, 900);
    return () => window.clearTimeout(timer);
  }, [feedback.correct, onContinue]);

  return (
    <div
      role="status"
      className={
        feedback.correct
          ? "rounded-lg bg-green-50 p-4 text-green-800"
          : "rounded-lg bg-red-50 p-4 text-red-800"
      }
    >
      {feedback.correct ? (
        <p>Correct!</p>
      ) : (
        <p>
          Not quite. The answer is <strong>{feedback.expected}</strong>.
        </p>
      )}
      {note && <p className="mt-1 text-sm">{note}</p>}
      <button
        type="button"
        onClick={onContinue}
        className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white"
      >
        Continue
      </button>
    </div>
  );
}

export function BackLink({ courseId }: { courseId: number }) {
  return (
    <Link to={`/courses/${courseId}`} className="text-blue-600 underline">
      Back to the course
    </Link>
  );
}
