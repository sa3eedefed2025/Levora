
/**
 * Robust slug generation and validation utilities.
 */

export function generateSlug(name: string): string {
  if (!name || typeof name !== 'string') return "menu";
  return name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-");
}

export function getSafeSlug(slug: any): string {
  if (typeof slug === "string" && slug.trim() !== "" && slug !== "-" && !slug.includes("[object")) {
    return slug;
  }
  if (slug && typeof slug === 'object' && slug.current) {
      return String(slug.current);
  }
  return "menu";
}

export function buildMenuLink(baseUrl: string, slug: any, table?: any): string {
  const safeSlug = getSafeSlug(slug);
  const safeTable =
    typeof table === "string" || typeof table === "number"
      ? String(table)
      : "";

  return `${baseUrl}/menu/${safeSlug}${safeTable ? `?table=${safeTable}` : ""}`;
}
