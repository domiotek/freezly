import { data } from "react-router";

/**
 * Catch-all so unknown URLs still match a route under root and pass through the session gate
 * before answering 404 (a scanned link must survive login even before its page exists).
 */
export function loader() {
  throw data(null, { status: 404 });
}

export function action() {
  throw data(null, { status: 404 });
}

export default function NotFound() {
  return null;
}
