import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, expect, vi } from "vitest";

const unmockedRequests: string[] = [];

vi.stubGlobal("fetch", (input: RequestInfo | URL) => {
  const url = input instanceof Request ? input.url : String(input);
  unmockedRequests.push(url);
  return Promise.reject(new Error(`Unmocked request in a test: ${url}`));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
  const requests = unmockedRequests.splice(0);
  expect(requests, "API calls that a test did not mock").toEqual([]);
});
