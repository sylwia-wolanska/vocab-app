import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";

import { errorMessage } from "../api/errors";
import {
  getCharacters,
  getReviseRound,
  submitReviseAnswer,
  type FlashCard,
} from "../api/study";
import { AnswerBox } from "../components/AnswerBox";
import {
  BackLink,
  FeedbackPanel,
  type Feedback,
} from "../components/StudyFeedback";

export function RevisePage() {
  const courseId = Number(useParams().courseId);
  const round = useQuery({
    queryKey: ["courses", courseId, "revise"],
    queryFn: () => getReviseRound(courseId),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const characters = useQuery({
    queryKey: ["courses", courseId, "characters"],
    queryFn: () => getCharacters(courseId),
  });

  if (round.isPending) {
    return <p className="text-gray-500">Getting your words ready…</p>;
  }
  if (round.isError) {
    return (
      <p role="alert" className="text-red-600">
        {errorMessage(round.error)}
      </p>
    );
  }
  if (round.data.length === 0) {
    return (
      <div className="space-y-4">
        <p>Nothing to revise right now.</p>
        <BackLink courseId={courseId} />
      </div>
    );
  }
  return (
    <ReviseSession
      courseId={courseId}
      cards={round.data}
      characters={characters.data ?? []}
    />
  );
}

type Answered = Feedback & { dueAt: string };

type ReviseSessionProps = {
  courseId: number;
  cards: FlashCard[];
  characters: string[];
};

function ReviseSession({ courseId, cards, characters }: ReviseSessionProps) {
  const queryClient = useQueryClient();
  const [position, setPosition] = useState(0);
  const [answered, setAnswered] = useState<Answered | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const current = cards[position];

  const answer = useMutation({
    mutationFn: (given: string) =>
      submitReviseAnswer(courseId, current.id, given),
    onSuccess: (result) => {
      setAnswered({
        correct: result.correct,
        expected: current.word,
        dueAt: result.due_at,
      });
      if (result.correct) {
        setCorrectCount((count) => count + 1);
      }
    },
  });

  function next() {
    answer.reset();
    setAnswered(null);
    setPosition(position + 1);
    if (position + 1 >= cards.length) {
      void queryClient.invalidateQueries({
        queryKey: ["courses", courseId, "study"],
      });
    }
  }

  if (current === undefined) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Round finished</h1>
        <p>
          {correctCount} of {cards.length} correct.
        </p>
        <BackLink courseId={courseId} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        {position + 1} of {cards.length}
      </p>
      <div>
        <p className="text-sm text-gray-500">Type the word for</p>
        <p className="mt-1 text-2xl font-semibold">{current.translation}</p>
        {current.description && (
          <p className="mt-1 text-gray-600">{current.description}</p>
        )}
      </div>
      <AnswerBox
        resetKey={position}
        expected={current.word}
        characters={characters}
        disabled={answer.isPending || answered !== null}
        onSubmit={(given) => answer.mutate(given)}
      />
      {answer.isError && (
        <p role="alert" className="text-red-600">
          {errorMessage(answer.error)}
        </p>
      )}
      {answered && (
        <FeedbackPanel
          feedback={answered}
          note={`Next review ${whenText(answered.dueAt)}`}
          onContinue={next}
        />
      )}
    </div>
  );
}

function whenText(dueAt: string) {
  const minutes = Math.round((new Date(dueAt).getTime() - Date.now()) / 60000);
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) {
    return format.format(minutes, "minute");
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return format.format(hours, "hour");
  }
  return format.format(Math.round(hours / 24), "day");
}
