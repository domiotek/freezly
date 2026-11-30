import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("healthz", "routes/healthz.tsx"),
  layout("routes/layout.tsx", [
    index("routes/freezer.tsx"),
    route("fill", "routes/fill.tsx"),
    route("dishes", "routes/dishes.tsx"),
    route("boxes", "routes/boxes.tsx"),
    route("boxes/print", "routes/print.tsx"),
  ]),
  // Unknown URLs still pass the session gate in root before answering 404.
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
