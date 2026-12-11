import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { ApiError, errorMessage } from "../api/errors";
import {
  type ImportSummary,
  type RowChange,
  type WordValues,
  importFile,
} from "../api/imports";

const SUMMARY_ROWS: {
  key: Exclude<keyof ImportSummary, "changes">;
  label: string;
}[] = [
  { key: "added", label: "New words" },
  { key: "updated", label: "Changed words" },
  { key: "reactivated", label: "Words back in the file" },
  {
    key: "deactivated",
    label: "Words removed from the file (hidden, progress kept)",
  },
  { key: "unchanged", label: "Unchanged words" },
];

export function ImportSection({ courseId }: { courseId: number }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);

  const preview = useMutation({
    mutationFn: (selected: File) =>
      importFile(courseId, selected, { dryRun: true }),
  });

  const save = useMutation({
    mutationFn: (selected: File) =>
      importFile(courseId, selected, { dryRun: false }),
    onSuccess: () => {
      clearFile();
      return queryClient.invalidateQueries({ queryKey: ["courses", courseId] });
    },
  });

  function clearFile() {
    setFile(null);
    setInputKey((key) => key + 1);
    preview.reset();
  }

  const error = preview.error ?? save.error;

  return (
    <section className="mt-8 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-gray-900">
        Update words from Excel
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Columns: ID, Word, Translation, Description. You see the changes before
        anything is saved.
      </p>

      <label className="mt-4 block">
        <span className="text-sm font-medium text-gray-700">
          Excel file (.xlsx)
        </span>
        <input
          key={inputKey}
          type="file"
          accept=".xlsx"
          className="mt-1 block w-full text-sm"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            preview.reset();
            save.reset();
          }}
        />
      </label>

      {file && !preview.data && (
        <button
          type="button"
          disabled={preview.isPending}
          onClick={() => preview.mutate(file)}
          className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {preview.isPending ? "Checking…" : "Preview changes"}
        </button>
      )}

      {file && preview.data && (
        <div className="mt-4">
          <h3 className="font-medium text-gray-900">Changes in {file.name}</h3>
          <SummaryList summary={preview.data} />
          <ChangeList changes={preview.data.changes ?? []} />
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => save.mutate(file)}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-50"
            >
              {save.isPending ? "Importing…" : "Import"}
            </button>
            <button
              type="button"
              disabled={save.isPending}
              onClick={clearFile}
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {save.isSuccess && (
        <div role="status" className="mt-4">
          <p className="font-medium text-green-700">Import finished</p>
          <SummaryList summary={save.data} />
        </div>
      )}

      {error && (
        <div role="alert" className="mt-4 text-sm text-red-600">
          <p>{errorMessage(error)}</p>
          {error instanceof ApiError && error.details.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {error.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function SummaryList({ summary }: { summary: ImportSummary }) {
  return (
    <dl className="mt-2 space-y-1 text-sm">
      {SUMMARY_ROWS.map(({ key, label }) => (
        <div key={key} className="flex justify-between gap-4">
          <dt className="text-gray-600">{label}</dt>
          <dd className="font-medium text-gray-900">{summary[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

const CHANGE_LABELS: Record<RowChange["kind"], string> = {
  added: "New",
  updated: "Changed",
  reactivated: "Back",
  deactivated: "Removed",
};

function ChangeList({ changes }: { changes: RowChange[] }) {
  if (changes.length === 0) {
    return null;
  }
  return (
    <details className="mt-3" open={changes.length <= 20}>
      <summary className="cursor-pointer text-sm font-medium text-gray-700">
        Show the {changes.length} changed rows
      </summary>
      <ul className="mt-2 divide-y divide-gray-100 text-sm">
        {changes.map((change) => (
          <li key={`${change.kind}-${change.excel_id}`} className="py-2">
            <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
              {CHANGE_LABELS[change.kind]}
            </span>
            <span className="mr-2 text-gray-500">ID {change.excel_id}</span>
            <RowValues change={change} />
          </li>
        ))}
      </ul>
    </details>
  );
}

function RowValues({ change }: { change: RowChange }) {
  if (change.kind === "updated" && change.before && change.after) {
    return (
      <>
        <span className="text-gray-400 line-through">
          {wordText(change.before)}
        </span>{" "}
        → <span>{wordText(change.after)}</span>
      </>
    );
  }
  const values = change.after ?? change.before;
  return values ? <span>{wordText(values)}</span> : null;
}

function wordText(values: WordValues) {
  const text = `${values.word} – ${values.translation}`;
  return values.description ? `${text} (${values.description})` : text;
}
