import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("healthz", "routes/healthz.tsx"),
  layout("routes/layout.tsx", [
    index("routes/freezer.tsx"),
    route("fill", "routes/fill.tsx"),
    route("dishes", "routes/dishes.tsx"),
    // List with a detail panel (desktop) or full-page detail (phones), and the registration sheet.
    route("boxes", "routes/boxes.tsx", [
      route("new", "routes/boxes.new.tsx"),
      route(":id", "routes/boxes.detail.tsx"),
    ]),
    route("boxes/print", "routes/print.tsx"),
    // Printed on QR stickers: must keep working forever.
    route("b/:id", "routes/box-page.tsx"),
  ]),
  // Unknown URLs still pass the session gate in root before answering 404.
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
