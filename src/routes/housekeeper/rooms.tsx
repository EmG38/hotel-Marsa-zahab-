import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old link: My Rooms is now the Rooms tab (/housekeeper). Kept so saved
 * links and ?view=map still land in the right place. */
export const Route = createFileRoute("/housekeeper/rooms")({
  validateSearch: (s: Record<string, unknown>): { view?: "map" } => (s["view"] === "map" ? { view: "map" } : {}),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/housekeeper", search, replace: true });
  },
});
