import { NotFound } from "~/components/not-found";

export function meta() {
  return [{ title: "404" }, { name: "robots", content: "noindex" }];
}

export default function NotFoundRoute() {
  return <NotFound />;
}
