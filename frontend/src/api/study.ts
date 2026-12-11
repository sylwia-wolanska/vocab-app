import { api } from "./client";
import { ApiError } from "./errors";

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
