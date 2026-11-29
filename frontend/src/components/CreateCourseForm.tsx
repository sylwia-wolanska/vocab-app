import { useMutation, useQueryClient } from "@tanstack/react-query";

import { type CourseCreate, createCourse } from "../api/courses";
import { errorMessage } from "../api/errors";
import { TextField } from "./TextField";

export function CreateCourseForm() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (course: CourseCreate) => createCourse(course),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["courses"] }),
  });

  return (
    <form
      className="mt-8 space-y-4 rounded-lg border border-gray-200 bg-white p-4"
      onSubmit={(event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        const form = new FormData(formElement);
        mutation.mutate(
          {
            name: String(form.get("name")).trim(),
            source_language: String(form.get("source_language")).trim(),
            target_language: String(form.get("target_language")).trim(),
          },
          { onSuccess: () => formElement.reset() },
        );
      }}
    >
      <h2 className="text-lg font-semibold text-gray-900">New course</h2>
      <TextField
        label="Course name"
        name="name"
        placeholder="German B1"
        maxLength={100}
        required
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Word language"
          name="source_language"
          placeholder="de"
          minLength={2}
          maxLength={10}
          required
        />
        <TextField
          label="Translation language"
          name="target_language"
          placeholder="pl"
          minLength={2}
          maxLength={10}
          required
        />
      </div>
      {mutation.isError && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage(mutation.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={mutation.isPending}
        className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {mutation.isPending ? "Creating…" : "Create course"}
      </button>
    </form>
  );
}
