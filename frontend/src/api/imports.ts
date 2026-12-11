import { api } from "./client";
import { ApiError } from "./errors";
import type { components } from "./schema";

export type ImportSummary = components["schemas"]["ImportSummary"];
export type RowChange = components["schemas"]["RowChange"];
export type WordValues = components["schemas"]["WordValues"];

export async function importFile(
  courseId: number,
  file: File,
  { dryRun }: { dryRun: boolean },
) {
  const { data, error, response } = await api.POST(
    "/api/v1/courses/{course_id}/import",
    {
      params: { path: { course_id: courseId }, query: { dry_run: dryRun } },
      // The generator types binary fields as string; the real value sent is
      // the File, built into multipart form data by the serializer below.
      body: { file: file as unknown as string },
      bodySerializer: () => {
        const formData = new FormData();
        formData.append("file", file);
        return formData;
      },
    },
  );
  if (response.ok && data !== undefined) {
    return data;
  }
  if (response.status === 413) {
    throw new ApiError("The file is larger than 5 MB", 413);
  }
  if (response.status === 422) {
    throw new ApiError(
      "The file has errors. Fix them in Excel and upload it again.",
      422,
      rowErrors(error),
    );
  }
  if (response.status === 404) {
    throw new ApiError("This course does not exist", 404);
  }
  throw new ApiError("Could not import the file", response.status);
}

function rowErrors(error: unknown): string[] {
  if (typeof error === "object" && error !== null && "detail" in error) {
    const { detail } = error;
    if (Array.isArray(detail)) {
      return detail.filter((item): item is string => typeof item === "string");
    }
    if (typeof detail === "string") {
      return [detail];
    }
  }
  return [];
}
