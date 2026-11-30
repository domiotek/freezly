import { type RouteConfig, layout, route } from "@react-router/dev/routes";

export default [
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),
  route("healthz", "routes/healthz.tsx"),
  layout("routes/layout.tsx", [
    // Zamrażarka; a scanned box opens beside it on desktop and full screen on phones.
    route("", "routes/freezer.tsx", [
      // Printed on QR stickers: must keep working forever.
      route("b/:id", "routes/box-page.tsx"),
    ]),
    route("fill", "routes/fill.tsx"),
    // Lists with a detail panel (desktop) or full-page detail (phones), and sheets.
    route("dishes", "routes/dishes.tsx", [
      route("new", "routes/dishes.new.tsx"),
      route(":id", "routes/dish.tsx", [route("edit", "routes/dish.edit.tsx")]),
    ]),
    route("boxes", "routes/boxes.tsx", [
      route("new", "routes/boxes.new.tsx"),
      route(":id", "routes/boxes.detail.tsx"),
    ]),
    route("boxes/print", "routes/print.tsx"),
  ]),
  // Unknown URLs still pass the session gate in root before answering 404.
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
