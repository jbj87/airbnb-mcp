"use client";

import { useChat } from "ai/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ListingCard, type Listing } from "@/components/listing-card";
import { useEffect, useRef } from "react";

export function ChatInterface() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } =
    useChat({
      api: "/api/chat",
    });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const parseListings = (content: string): Listing[] => {
    try {
      // Try to extract JSON from the content
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      // If parsing fails, return empty array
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
          {messages.map((message) => {
            const listings = parseListings(message.content);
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
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  )}
                  {message.toolInvocations?.map((invocation) => (
                    <div key={invocation.toolCallId} className="mt-2 text-sm opacity-70">
                      {invocation.state === "call" && (
                        <div>Calling {invocation.toolName}...</div>
                      )}
                      {invocation.state === "result" && (
                        <div>✓ {invocation.toolName} completed</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {isLoading && (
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

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={handleInputChange}
          placeholder="Search for Airbnb listings... (e.g., 'Find me a place in Paris for 2 adults in December')"
          disabled={isLoading}
          className="flex-1"
        />
        <Button type="submit" disabled={isLoading}>
          Send
        </Button>
      </form>
    </div>
  );
}
