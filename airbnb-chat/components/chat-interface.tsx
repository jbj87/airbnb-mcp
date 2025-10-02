"use client";

import { useChat } from "@ai-sdk/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ListingCard, type Listing } from "@/components/listing-card";
import { useEffect, useRef, useState } from "react";

export function ChatInterface() {
  const { messages, sendMessage, status, error } = useChat();

  const [input, setInput] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    console.log("Messages updated:", messages);
    console.log("Status:", status);
    console.log("Error:", error);
  }, [messages, status, error]);

  const getMessageText = (message: typeof messages[0]): string => {
    return message.parts
      .filter((part) => part.type === "text")
      .map((part) => (part as { type: "text"; text: string }).text)
      .join("");
  };

  const parseListings = (message: typeof messages[0]): Listing[] => {
    try {
      // Check for tool parts that might contain listing data
      // AI SDK v5 uses tool names like "tool-airbnb_search" instead of "tool-result"
      const toolParts = message.parts.filter((part) =>
        typeof part.type === "string" && part.type.startsWith("tool-")
      );

      for (const toolPart of toolParts) {
        const part = toolPart as { type: string; output?: Array<{ type: string; text?: string }> };

        // Check if this tool part has output
        if (part.output && Array.isArray(part.output)) {
          for (const outputItem of part.output) {
            if (outputItem.type === "text" && outputItem.text) {
              try {
                // Try to parse the JSON from the text
                const data = JSON.parse(outputItem.text);
                if (data.searchResults && Array.isArray(data.searchResults)) {
                  // Convert MCP listing format to our Listing format
                  return data.searchResults.map((item: any) => {
                    // Extract image URL - handle both single picture and array
                    let imageUrl = "/placeholder.svg";
                    if (item.contextualPictures && Array.isArray(item.contextualPictures) && item.contextualPictures.length > 0) {
                      imageUrl = item.contextualPictures[0].picture || "/placeholder.svg";
                    }

                    return {
                      id: item.id,
                      name: item.demandStayListing?.description?.name?.localizedStringWithTranslationPreference || "Unknown",
                      price: {
                        rate: parseInt(item.structuredDisplayPrice?.primaryLine?.accessibilityLabel?.match(/\$(\d+)/)?.[1] || "0"),
                        currency: "$",
                      },
                      location: {
                        city: item.demandStayListing?.location?.city || "Vienna",
                        country: item.demandStayListing?.location?.country || "Austria",
                      },
                      images: [imageUrl],
                      url: item.url,
                      rating: parseFloat(item.avgRatingA11yLabel?.match(/(\d+\.\d+)/)?.[1] || "0"),
                    };
                  });
                }
              } catch (parseError) {
                console.error("Error parsing tool output JSON:", parseError);
              }
            }
          }
        }
      }

      // Fallback: try to extract JSON from text content
      const content = getMessageText(message);
      const jsonMatch = content.match(/\{[\s\S]*"searchResults"[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.searchResults && Array.isArray(data.searchResults)) {
          return data.searchResults.map((item: any) => {
            let imageUrl = "/placeholder.svg";
            if (item.contextualPictures && Array.isArray(item.contextualPictures) && item.contextualPictures.length > 0) {
              imageUrl = item.contextualPictures[0].picture || "/placeholder.svg";
            }

            return {
              id: item.id,
              name: item.demandStayListing?.description?.name?.localizedStringWithTranslationPreference || "Unknown",
              price: {
                rate: parseInt(item.structuredDisplayPrice?.primaryLine?.accessibilityLabel?.match(/\$(\d+)/)?.[1] || "0"),
                currency: "$",
              },
              location: {
                city: item.demandStayListing?.location?.city || "Vienna",
                country: item.demandStayListing?.location?.country || "Austria",
              },
              images: [imageUrl],
              url: item.url,
              rating: parseFloat(item.avgRatingA11yLabel?.match(/(\d+\.\d+)/)?.[1] || "0"),
            };
          });
        }
      }
    } catch (error) {
      console.error("Error parsing listings:", error);
    }
    return [];
  };

  return (
    <div className="flex flex-col h-screen max-w-6xl mx-auto p-4">
      <div className="mb-4">
        <h1 className="text-3xl font-bold">Airbnb Search Chat</h1>
        <p className="text-muted-foreground">
          Ask me to find Airbnb listings for you!
        </p>
      </div>

      <ScrollArea className="flex-1 pr-4 mb-4" ref={scrollRef}>
        <div className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <p className="font-bold">Error:</p>
              <p>{error.message}</p>
            </div>
          )}
          {messages.map((message) => {
            const content = getMessageText(message);
            const listings = parseListings(message);
            const hasListings = listings.length > 0;

            return (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-4 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  {message.role === "assistant" && hasListings ? (
                    <div className="space-y-4">
                      <p className="mb-4">
                        I found {listings.length} listings for you:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {listings.map((listing) => (
                          <ListingCard key={listing.id} listing={listing} />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{content}</p>
                  )}
                </div>
              </div>
            );
          })}
          {status === "streaming" && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg p-4">
                <div className="flex gap-2">
                  <div className="w-2 h-2 bg-current rounded-full animate-bounce" />
                  <div
                    className="w-2 h-2 bg-current rounded-full animate-bounce"
                    style={{ animationDelay: "0.1s" }}
                  />
                  <div
                    className="w-2 h-2 bg-current rounded-full animate-bounce"
                    style={{ animationDelay: "0.2s" }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            sendMessage({ text: input });
            setInput("");
          }
        }}
        className="flex gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search for Airbnb listings... (e.g., 'Find me a place in Paris for 2 adults in December')"
          disabled={status === "streaming"}
          className="flex-1"
        />
        <Button type="submit" disabled={status === "streaming"}>
          Send
        </Button>
      </form>
    </div>
  );
}
