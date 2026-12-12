import { api } from "./client";
import { ApiError } from "./errors";
import type { components } from "./schema";

export async function getStudyCounts(courseId: number) {
  const { data, response } = await api.GET(
    "/api/v1/courses/{course_id}/study",
    {
      params: { path: { course_id: courseId } },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not load your progress", response.status);
  }
  return data;
}
export async function getCharacters(courseId: number) {
  const { data, response } = await api.GET(
    "/api/v1/courses/{course_id}/study/characters",
    {
      params: { path: { course_id: courseId } },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not load the special letters", response.status);
  }
  return data.characters;
}

export type FlashCard = components["schemas"]["FlashCard"];
export type LearnExercise = components["schemas"]["LearnExercise"];

export async function getLearnRound(courseId: number) {
  const { data, response } = await api.GET(
    "/api/v1/courses/{course_id}/study/learn",
    {
      params: { path: { course_id: courseId } },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not start learning", response.status);
  }
  return data;
}

export async function submitLearnAnswer(
  courseId: number,
  cardId: number,
  exercise: LearnExercise["exercise"],
  answer: string,
) {
  const { data, response } = await api.POST(
    "/api/v1/courses/{course_id}/study/learn/{card_id}",
    {
      params: { path: { course_id: courseId, card_id: cardId } },
      body: { exercise, answer },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not save your answer", response.status);
  }
  return data;
}

export async function getReviseRound(courseId: number) {
  const { data, response } = await api.GET(
    "/api/v1/courses/{course_id}/study/revise",
    {
      params: { path: { course_id: courseId } },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not start revising", response.status);
  }
  return data;
}

export async function submitReviseAnswer(
  courseId: number,
  cardId: number,
  answer: string,
) {
  const { data, response } = await api.POST(
    "/api/v1/courses/{course_id}/study/revise/{card_id}",
    {
      params: { path: { course_id: courseId, card_id: cardId } },
      body: { answer },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not save your answer", response.status);
  }
  return data;
}

export async function markKnown(courseId: number, cardId: number) {
  const { data, response } = await api.POST(
    "/api/v1/courses/{course_id}/study/learn/{card_id}/known",
    {
      params: { path: { course_id: courseId, card_id: cardId } },
    },
  );
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not mark the word as known", response.status);
  }
  return data;
}
