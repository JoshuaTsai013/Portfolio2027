import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [{ title: "Portfolio" }];
}

// Placeholder until the real home page is designed.
export default function Home() {
  return (
    <main>
      <h1>Portfolio</h1>
      <p>Work in progress.</p>
    </main>
  );
}
