import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old link: the shift summary now lives in the Me tab. */
export const Route = createFileRoute("/housekeeper/summary")({
  beforeLoad: () => {
    throw redirect({ to: "/housekeeper/me", replace: true });
  },
});
