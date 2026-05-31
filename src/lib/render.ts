/**
 * Safe rendering utilities to prevent "Cannot convert object to primitive value"
 * and "Objects are not valid as a React child" errors.
 */

export function safeText(val: any): string {
  if (val === null || val === undefined) return "";
  
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (typeof val === "boolean") return String(val);
  
  if (typeof val === "object") {
    // Handle i18n objects {ar: "...", en: "..."}
    if (val.ar || val.en) {
      return val.ar || val.en || "";
    }
    
    // Handle Sanity/Cloudinary image objects or other similar structures
    if (val.url || val.secure_url) {
        return val.url || val.secure_url || "";
    }

    // Try to stringify safely or return empty if it's a generic object
    try {
      // If it has a custom toString that isn't the default [object Object]
      const str = String(val);
      if (str !== "[object Object]") return str;
      
      // Otherwise, we don't want to render [object Object]
      return "";
    } catch (e) {
      return "";
    }
  }
  
  return String(val);
}

export function forcePrimitive(val: any): string | number | boolean {
    const text = safeText(val);
    return text || "";
}
