import { AESTHETICS_BOOKING_ORIGIN, resolveBookingChooserHref } from "./booking-routes";

// Only known public entry points with verified counterparts on the booking host.
// Never forward an arbitrary path, query, hash or attribution/visitor identifier.
const serviceEntries = new Set([
  "/book/napa/dermal-fillers",
  "/book/napa/laser-consult",
  "/book/vacaville/laser-consult",
]);

export function bookingShortcut(url: Pick<URL, "pathname" | "searchParams">): string | null {
  const path = url.pathname.replace(/\/$/, "");
  if (path === "/book/napa" || path === "/book/vacaville") {
    return resolveBookingChooserHref({ location: path === "/book/napa" ? "napa" : "vacaville" });
  }
  if (serviceEntries.has(path)) return AESTHETICS_BOOKING_ORIGIN + path;
  if (path !== "/book" && path !== "/book-now") return null;
  const clinics = url.searchParams.getAll("location");
  const categories = url.searchParams.getAll("category");
  const location = clinics.length === 1 ? clinics[0] : null;
  if (location !== "napa" && location !== "vacaville") return resolveBookingChooserHref();
  const category = categories.length === 1 ? categories[0] : "";
  return resolveBookingChooserHref({
    location,
    ...(category === "injectables" || category === "laser" || category === "microneedling"
      || category === "facials" || category === "peels" ? { category } : {}),
  });
}
