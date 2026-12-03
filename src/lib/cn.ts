type ClassValue = string | number | null | false | undefined | ClassValue[] | { [k: string]: boolean | null | undefined };

export function cn(...values: ClassValue[]): string {
  const out: string[] = [];
  const walk = (v: ClassValue) => {
    if (!v) return;
    if (typeof v === "string" || typeof v === "number") {
      out.push(String(v));
    } else if (Array.isArray(v)) {
      v.forEach(walk);
    } else if (typeof v === "object") {
      for (const k in v) if (v[k]) out.push(k);
    }
  };
  values.forEach(walk);
  return out.join(" ");
}
