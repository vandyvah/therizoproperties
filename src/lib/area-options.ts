import { AREAS } from "@/data/places";
import type { AreaOption } from "@/components/account/listing-form";

/** Just what the listing form needs (the full area records are large). */
export const AREA_OPTIONS: AreaOption[] = AREAS.map((a) => ({ city: a.city, slug: a.slug, name: a.name }));
