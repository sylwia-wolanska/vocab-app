import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "react-router";

import { getMe } from "../api/auth";
import { useAuth } from "../auth/AuthContext";

export function AppLayout() {
  const { logOut } = useAuth();
  const me = useQuery({ queryKey: ["me"], queryFn: getMe });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-gray-900">
            Vocab App
          </Link>
          <div className="flex items-center gap-3">
            {me.isSuccess && (
              <span className="hidden text-sm text-gray-500 sm:inline">
                {me.data.email}
              </span>
            )}
            <button
              type="button"
              onClick={logOut}
              className="rounded-lg border border-gray-300 px-3 py-1 text-sm text-gray-700"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
