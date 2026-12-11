import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";

import { errorMessage } from "../api/errors";
import {
  getCharacters,
  getLearnRound,
  markKnown,
  submitLearnAnswer,
  type FlashCard,
  type LearnExercise,
} from "../api/study";
import { AnswerBox } from "../components/AnswerBox";
import {
  BackLink,
  FeedbackPanel,
  type Feedback,
} from "../components/StudyFeedback";

export function LearnPage() {
  const courseId = Number(useParams().courseId);
  const round = useQuery({
    queryKey: ["courses", courseId, "learn"],
    queryFn: () => getLearnRound(courseId),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const characters = useQuery({
    queryKey: ["courses", courseId, "characters"],
    queryFn: () => getCharacters(courseId),
  });

  if (round.isPending) {
    return <p className="text-gray-500">Getting your new words ready…</p>;
  }
  if (round.isError) {
    return (
      <p role="alert" className="text-red-600">
        {errorMessage(round.error)}
      </p>
    );
  }
  if (round.data.exercises.length === 0) {
    return (
      <div className="space-y-4">
        <p>There are no new words to learn right now.</p>
        <BackLink courseId={courseId} />
      </div>
    );
  }
  return (
    <LearnSession
      courseId={courseId}
      cards={round.data.cards}
      exercises={round.data.exercises}
      characters={characters.data ?? []}
    />
  );
}

type LearnSessionProps = {
  courseId: number;
  cards: FlashCard[];
  exercises: LearnExercise[];
  characters: string[];
};

function LearnSession({
  courseId,
  cards,
  exercises,
  characters,
}: LearnSessionProps) {
  const queryClient = useQueryClient();
  const [queue, setQueue] = useState(exercises);
  const [position, setPosition] = useState(0);
  const [introduced, setIntroduced] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [learned, setLearned] = useState(0);
  const [known, setKnown] = useState(0);

  const current = queue[position];

  const answer = useMutation({
    mutationFn: (given: string) =>
      submitLearnAnswer(courseId, current.card_id, current.exercise, given),
    onSuccess: (result) => {
      setFeedback({ correct: result.correct, expected: current.answer });
      if (result.learned) {
        setLearned((count) => count + 1);
      }
      if (!result.correct) {
        setQueue((items) => [...items, current]);
      }
    },
  });

  const markAsKnown = useMutation({
    mutationFn: (cardId: number) => markKnown(courseId, cardId),
    onSuccess: (_result, cardId) => {
      const remaining = queue.filter(
        (item, index) => index < position || item.card_id !== cardId,
      );
      setQueue(remaining);
      setKnown((count) => count + 1);
      if (position >= remaining.length) {
        void queryClient.invalidateQueries({
          queryKey: ["courses", courseId, "study"],
        });
      }
    },
  });

  function next() {
    answer.reset();
    setFeedback(null);
    setPosition(position + 1);
    if (position + 1 >= queue.length) {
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
          You learned {learned} new {learned === 1 ? "word" : "words"}.
        </p>
        {known > 0 && (
          <p>
            {known} {known === 1 ? "word" : "words"} marked as known, back in
            Revise in 2 weeks.
          </p>
        )}
        <BackLink courseId={courseId} />
      </div>
    );
  }

  const card = cards.find((item) => item.id === current.card_id);
  if (card !== undefined && !introduced.includes(card.id)) {
    return (
      <FlashCardView
        card={card}
        knownPending={markAsKnown.isPending}
        error={markAsKnown.isError ? errorMessage(markAsKnown.error) : null}
        onDone={() => setIntroduced([...introduced, card.id])}
        onKnown={() => markAsKnown.mutate(card.id)}
      />
    );
  }

  const locked = answer.isPending || feedback !== null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        {position + 1} of {queue.length}
      </p>
      <div>
        <p className="text-sm text-gray-500">{instruction(current)}</p>
        <p className="mt-1 text-2xl font-semibold">{current.prompt}</p>
        {current.description && (
          <p className="mt-1 text-gray-600">{current.description}</p>
        )}
      </div>
      {current.exercise === "type_word" ? (
        <AnswerBox
          resetKey={position}
          expected={current.answer}
          characters={characters}
          disabled={locked}
          onSubmit={(given) => answer.mutate(given)}
        />
      ) : (
        <div className="grid gap-2">
          {current.options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={locked}
              onClick={() => answer.mutate(option)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-3 text-left text-base"
            >
              {option}
            </button>
          ))}
        </div>
      )}
      {answer.isError && (
        <p role="alert" className="text-red-600">
          {errorMessage(answer.error)}
        </p>
      )}
      {feedback && (
        <FeedbackPanel
          feedback={feedback}
          note={
            feedback.correct ? undefined : "It comes back later in this round."
          }
          onContinue={next}
        />
      )}
    </div>
  );
}

function instruction(exercise: LearnExercise) {
  if (exercise.exercise === "choose_translation") {
    return "What does this mean?";
  }
  if (exercise.exercise === "choose_word") {
    return "Pick the word for";
  }
  return "Type the word for";
}

type FlashCardViewProps = {
  card: FlashCard;
  knownPending: boolean;
  error: string | null;
  onDone: () => void;
  onKnown: () => void;
};

function FlashCardView({
  card,
  knownPending,
  error,
  onDone,
  onKnown,
}: FlashCardViewProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">New word</p>
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <p className="text-3xl font-semibold">{card.word}</p>
        <p className="mt-2 text-xl text-gray-700">{card.translation}</p>
        {card.description && (
          <p className="mt-3 text-gray-600">{card.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDone}
        className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white"
      >
        Got it
      </button>
      <button
        type="button"
        disabled={knownPending}
        onClick={onKnown}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-700 disabled:opacity-50"
      >
        I already know this
      </button>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
