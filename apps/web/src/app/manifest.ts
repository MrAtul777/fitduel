import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FitDuel — Consistency & Social Fitness",
    short_name: "FitDuel",
    description: "The Social Leaderboard Where Showing Up Beats Showing Off.",
    start_url: "/",
    display: "standalone",
    background_color: "#090D16",
    theme_color: "#10B981",
    orientation: "portrait"
  };
}
