import { api } from "./client";
import { ApiError } from "./errors";
import type { components } from "./schema";

export type CourseCreate = components["schemas"]["CourseCreate"];

export async function listCourses() {
  const { data, response } = await api.GET("/api/v1/courses");
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not load your courses", response.status);
  }
  return data;
}

export async function createCourse(course: CourseCreate) {
  const { data, response } = await api.POST("/api/v1/courses", {
    body: course,
  });
  if (response.status === 409) {
    throw new ApiError("You already have a course with this name", 409);
  }
  if (!response.ok || data === undefined) {
    throw new ApiError("Could not create the course", response.status);
  }
  return data;
}
