import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export interface Listing {
  id: string;
  name: string;
  price: {
    rate: number;
    currency?: string;
  };
  location?: {
    city?: string;
    country?: string;
  };
  images?: string[];
  url?: string;
  rating?: number;
  reviewsCount?: number;
  bedrooms?: number;
  beds?: number;
  bathrooms?: number;
}

export function ListingCard({ listing }: { listing: Listing }) {
  const imageUrl = listing.images?.[0] || "/placeholder.svg";
  const location = listing.location
    ? `${listing.location.city || ""}${listing.location.city && listing.location.country ? ", " : ""}${listing.location.country || ""}`
    : "Location unavailable";

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="relative w-full h-48">
        <Image
          src={imageUrl}
          alt={listing.name}
          fill
          className="object-cover"
        />
      </div>
      <CardHeader>
        <CardTitle className="line-clamp-2">{listing.name}</CardTitle>
        <p className="text-sm text-muted-foreground">{location}</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-2xl font-bold">
              {listing.price.currency || "$"}
              {listing.price.rate}
            </span>
            <span className="text-sm text-muted-foreground">per night</span>
          </div>
          {listing.rating && (
            <div className="flex items-center gap-2 text-sm">
              <span>⭐ {listing.rating.toFixed(1)}</span>
              {listing.reviewsCount && (
                <span className="text-muted-foreground">
                  ({listing.reviewsCount} reviews)
                </span>
              )}
            </div>
          )}
          {(listing.bedrooms || listing.beds || listing.bathrooms) && (
            <div className="flex gap-3 text-sm text-muted-foreground">
              {listing.bedrooms && <span>{listing.bedrooms} bedrooms</span>}
              {listing.beds && <span>{listing.beds} beds</span>}
              {listing.bathrooms && <span>{listing.bathrooms} baths</span>}
            </div>
          )}
          {listing.url && (
            <Button asChild className="w-full mt-4">
              <a href={listing.url} target="_blank" rel="noopener noreferrer">
                View on Airbnb
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
