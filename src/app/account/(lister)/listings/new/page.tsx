import { ListingForm } from "@/components/account/listing-form";
import { AREA_OPTIONS } from "@/lib/area-options";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Add a property", description: "Add a property to Therizo.", path: "/account/listings/new", noindex: true });

export default function NewListingPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-4xl text-ink-950">Add a property</h1>
      <p className="mt-2 text-ink-700">Start with the details. On the next page you add photos and documents, then submit it for verification.</p>
      <div className="mt-8"><ListingForm areas={AREA_OPTIONS} /></div>
    </div>
  );
}
