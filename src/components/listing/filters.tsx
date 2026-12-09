import { AREAS, CITIES } from "@/data/places";
import { PROPERTY_TYPES, type Filters } from "@/lib/listings";
import { TYPE_LABEL } from "@/lib/format";
import { Field, Input, Select, Checkbox } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import type { CitySlug } from "@/lib/types";

/**
 * The filter form. A plain GET form, so it works with JavaScript off and on
 * slow connections. Rendered twice (sidebar and mobile drawer) with a prefix
 * to keep ids unique.
 */
export function FilterForm({ filters, action, fixedCity, idPrefix }: { filters: Filters; action: string; fixedCity?: CitySlug; idPrefix: string }) {
  const id = (n: string) => `${idPrefix}-${n}`;
  const city = fixedCity ?? filters.city;
  const areas = AREAS.filter((a) => !city || a.city === city);
  return (
    <form action={action} method="get" className="flex flex-col gap-5">
      {filters.view === "map" && <input type="hidden" name="view" value="map" />}
      <Field label="Keyword" htmlFor={id("q")}>
        <Input id={id("q")} name="q" defaultValue={filters.q} placeholder="e.g. pool, boys' quarters" />
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-ink-900">Looking to</legend>
        <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-control)] bg-stone-100 p-1">
          {[
            { v: "", l: "Any" },
            { v: "buy", l: "Buy" },
            { v: "rent", l: "Rent" },
          ].map((o) => (
            <label key={o.v} className="relative cursor-pointer">
              <input type="radio" name="purpose" value={o.v} defaultChecked={(filters.purpose ?? "") === o.v || (o.v === "buy" && filters.purpose === "land")} className="peer sr-only" />
              <span className="block rounded-[8px] py-2 text-center text-sm font-medium text-ink-700 peer-checked:bg-white peer-checked:text-ink-950 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-verified-700">{o.l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {!fixedCity && (
        <Field label="City" htmlFor={id("city")}>
          <Select id={id("city")} name="city" defaultValue={filters.city ?? ""}>
            <option value="">All cities</option>
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Area" htmlFor={id("area")}>
        <Select id={id("area")} name="area" defaultValue={filters.area ?? ""}>
          <option value="">Any area</option>
          {areas.map((a) => (
            <option key={`${a.city}-${a.slug}`} value={a.slug}>
              {a.name}{!city ? ` (${CITIES.find((c) => c.slug === a.city)?.name})` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Property type" htmlFor={id("type")}>
        <Select id={id("type")} name="type" defaultValue={filters.purpose === "land" ? "land" : (filters.type ?? "")}>
          <option value="">Any type</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>{TYPE_LABEL[t]}</option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Min price (₦)" htmlFor={id("min")}>
          <Input id={id("min")} name="minPrice" inputMode="numeric" defaultValue={filters.minPrice ?? ""} placeholder="No min" />
        </Field>
        <Field label="Max price (₦)" htmlFor={id("max")}>
          <Input id={id("max")} name="maxPrice" inputMode="numeric" defaultValue={filters.maxPrice ?? ""} placeholder="No max" />
        </Field>
      </div>
      <Field label="Bedrooms" htmlFor={id("beds")}>
        <Select id={id("beds")} name="beds" defaultValue={filters.beds ? String(filters.beds) : ""}>
          <option value="">Any</option>
          {[1, 2, 3, 4, 5, 6].map((b) => (
            <option key={b} value={b}>{b}+ bedrooms</option>
          ))}
        </Select>
      </Field>
      <Checkbox name="owned" value="1" defaultChecked={filters.owned === "1"} label="Therizo Owned only" />
      <input type="hidden" name="sort" value={filters.sort} />
      <div className="flex gap-2 pt-1">
        <Button type="submit" className="flex-1">Show results</Button>
        <a href={action + (filters.view === "map" ? "?view=map" : "")} className="inline-flex h-11 items-center px-3 text-sm font-semibold text-ink-700 hover:text-ink-950">Clear</a>
      </div>
    </form>
  );
}
