"use client";

import { useState } from "react";
import { saveListing } from "@/app/account/actions";
import { FormShell } from "@/components/forms/form-shell";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { FEATURE_OPTIONS, TITLE_TYPES } from "@/lib/listing-form";
import { PROPERTY_TYPES } from "@/lib/constants";

export interface AreaOption { city: string; slug: string; name: string }
export interface ListingValues {
  id?: string; title?: string; purpose?: string; kind?: string; price_ngn?: number; bedrooms?: number | null; bathrooms?: number | null;
  size_sqm?: number | null; plot_sqm?: number | null; parking?: number | null; furnishing?: string | null; completion?: string | null;
  title_type?: string; features?: string[]; description?: string; city_slug?: string; area_slug?: string; address_line?: string | null;
}

/** Locked fields still submit (a disabled fieldset would drop them); the database refuses any change to them. */
const LOCKED = (locked: boolean, base = "") => `${base}${locked ? " pointer-events-none opacity-60" : ""}`;

const TYPE_LABEL: Record<string, string> = {
  "detached-duplex": "Detached duplex", "semi-detached-duplex": "Semi-detached duplex", terrace: "Terrace",
  apartment: "Apartment / flat", penthouse: "Penthouse", bungalow: "Bungalow", land: "Land",
};

export function ListingForm({ areas, values = {}, locked = false }: { areas: AreaOption[]; values?: ListingValues; locked?: boolean }) {
  const [city, setCity] = useState(values.city_slug ?? "abuja");
  const [kind, setKind] = useState(values.kind ?? "");
  const isLand = kind === "land";
  const num = (n?: number | null) => (n === null || n === undefined ? "" : String(n));

  return (
    <FormShell action={saveListing} submitLabel={values.id ? "Save changes" : "Save draft"} submitClassName="sm:self-start" className="gap-8">
      {(e) => (
        <>
          {values.id && <input type="hidden" name="id" value={values.id} />}
          {locked && (
            <p className="rounded-[var(--radius-card)] bg-brass-100 p-4 text-sm text-brass-700">
              This property has been verified, so its price, type, size, area and title are locked. Contact us to change them; you can still edit the description and features.
            </p>
          )}
          <fieldset aria-disabled={locked || undefined} className={LOCKED(locked, "grid gap-4 sm:grid-cols-2")}>
            <legend className="mb-3 font-display text-2xl text-ink-950">The basics</legend>
            <Field label="Headline" htmlFor="l-title" error={e.title} className="sm:col-span-2" hint='For example "4-bed detached duplex with BQ, Gwarinpa".'>
              <Input id="l-title" name="title" defaultValue={values.title} maxLength={120} aria-invalid={!!e.title} />
            </Field>
            <Field label="For" htmlFor="l-purpose" error={e.purpose}>
              <Select id="l-purpose" name="purpose" defaultValue={values.purpose ?? ""} aria-invalid={!!e.purpose}>
                <option value="" disabled>Choose</option>
                <option value="buy">Sale</option>
                <option value="rent">Rent</option>
              </Select>
            </Field>
            <Field label="Property type" htmlFor="l-kind" error={e.kind}>
              <Select id="l-kind" name="kind" value={kind} onChange={(ev) => setKind(ev.target.value)} aria-invalid={!!e.kind}>
                <option value="" disabled>Choose</option>
                {PROPERTY_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
              </Select>
            </Field>
            <Field label="Price (₦)" htmlFor="l-price" error={e.price_ngn} hint="Full price in naira. For rent, the yearly rent.">
              <Input id="l-price" name="price_ngn" inputMode="numeric" defaultValue={values.price_ngn ? values.price_ngn.toLocaleString("en-NG") : ""} aria-invalid={!!e.price_ngn} />
            </Field>
            <Field label="Title document" htmlFor="l-title-type" error={e.title_type}>
              <Select id="l-title-type" name="title_type" defaultValue={values.title_type ?? ""} aria-invalid={!!e.title_type}>
                <option value="" disabled>Choose</option>
                {TITLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
          </fieldset>

          <fieldset aria-disabled={locked || undefined} className={LOCKED(locked, "grid gap-4 sm:grid-cols-2")}>
            <legend className="mb-3 font-display text-2xl text-ink-950">Where it is</legend>
            <Field label="City" htmlFor="l-city">
              <Select id="l-city" name="city_slug" value={city} onChange={(ev) => setCity(ev.target.value)}>
                <option value="abuja">Abuja</option>
                <option value="lagos">Lagos</option>
                <option value="port-harcourt">Port Harcourt</option>
              </Select>
            </Field>
            <Field label="Area" htmlFor="l-area" error={e.area_slug}>
              <Select id="l-area" name="area_slug" key={city} defaultValue={values.city_slug === city ? values.area_slug ?? "" : ""} aria-invalid={!!e.area_slug}>
                <option value="" disabled>Choose</option>
                {areas.filter((a) => a.city === city).map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Street address" htmlFor="l-address" error={e.address_line} className="sm:col-span-2" hint="Only Therizo staff see this. Buyers see the area, not the street.">
              <Input id="l-address" name="address_line" defaultValue={values.address_line ?? ""} autoComplete="street-address" aria-invalid={!!e.address_line} />
            </Field>
          </fieldset>

          <fieldset aria-disabled={locked || undefined} className={LOCKED(locked, "grid grid-cols-2 gap-4 sm:grid-cols-3")}>
            <legend className="mb-3 font-display text-2xl text-ink-950">Size and rooms</legend>
            {!isLand && (
              <>
                <Field label="Bedrooms" htmlFor="l-beds" error={e.bedrooms}><Input id="l-beds" name="bedrooms" inputMode="numeric" defaultValue={num(values.bedrooms)} aria-invalid={!!e.bedrooms} /></Field>
                <Field label="Bathrooms" htmlFor="l-baths" optional><Input id="l-baths" name="bathrooms" inputMode="numeric" defaultValue={num(values.bathrooms)} /></Field>
                <Field label="Floor area (m²)" htmlFor="l-size" optional><Input id="l-size" name="size_sqm" inputMode="numeric" defaultValue={num(values.size_sqm)} /></Field>
              </>
            )}
            <Field label="Plot size (m²)" htmlFor="l-plot" error={e.plot_sqm} optional={!isLand}><Input id="l-plot" name="plot_sqm" inputMode="numeric" defaultValue={num(values.plot_sqm)} aria-invalid={!!e.plot_sqm} /></Field>
            {!isLand && (
              <>
                <Field label="Parking spaces" htmlFor="l-parking" optional><Input id="l-parking" name="parking" inputMode="numeric" defaultValue={num(values.parking)} /></Field>
                <Field label="Furnishing" htmlFor="l-furnishing" optional>
                  <Select id="l-furnishing" name="furnishing" defaultValue={values.furnishing ?? ""}>
                    <option value="">Not stated</option><option value="furnished">Furnished</option><option value="semi-furnished">Semi-furnished</option><option value="unfurnished">Unfurnished</option>
                  </Select>
                </Field>
                <Field label="Completion" htmlFor="l-completion" optional>
                  <Select id="l-completion" name="completion" defaultValue={values.completion ?? ""}>
                    <option value="">Not stated</option><option value="completed">Completed</option><option value="off-plan">Off-plan</option>
                  </Select>
                </Field>
              </>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 font-display text-2xl text-ink-950">Description</legend>
            <Field label="What makes it worth seeing" htmlFor="l-desc" error={e.description} hint="Plain facts: condition, access road, power, water, what's nearby.">
              <Textarea id="l-desc" name="description" rows={7} defaultValue={values.description} aria-invalid={!!e.description} />
            </Field>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {FEATURE_OPTIONS.map((f) => <Checkbox key={f} name="features" value={f} label={f} defaultChecked={values.features?.includes(f)} />)}
            </div>
          </fieldset>
        </>
      )}
    </FormShell>
  );
}
