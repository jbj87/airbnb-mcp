import { openai } from "@ai-sdk/openai";
import { streamText, tool } from "ai";
import { z } from "zod";
import { AirbnbMCPClient } from "@/lib/mcp-client";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages } = await req.json();

  // Initialize MCP client
  const mcpClient = new AirbnbMCPClient();
  await mcpClient.connect();

  try {
    const result = await streamText({
      model: openai("gpt-4-turbo"),
      messages,
      tools: {
        search_airbnb: tool({
          description:
            "Search for Airbnb listings based on location, dates, and other criteria",
          parameters: z.object({
            location: z.string().describe("City or location to search"),
            checkin: z
              .string()
              .optional()
              .describe("Check-in date in YYYY-MM-DD format"),
            checkout: z
              .string()
              .optional()
              .describe("Check-out date in YYYY-MM-DD format"),
            adults: z
              .number()
              .optional()
              .describe("Number of adults (default: 1)"),
            children: z
              .number()
              .optional()
              .describe("Number of children (default: 0)"),
            infants: z
              .number()
              .optional()
              .describe("Number of infants (default: 0)"),
            pets: z.number().optional().describe("Number of pets (default: 0)"),
            page: z.number().optional().describe("Page number (default: 1)"),
          }),
          execute: async (args) => {
            const response = await mcpClient.callTool("search_airbnb", args);
            return response.content;
          },
        }),
        get_listing: tool({
          description: "Get detailed information about a specific Airbnb listing",
          parameters: z.object({
            listing_id: z.string().describe("The Airbnb listing ID"),
          }),
          execute: async (args) => {
            const response = await mcpClient.callTool("get_listing", args);
            return response.content;
          },
        }),
      },
      maxSteps: 5,
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error("Error in chat route:", error);
    await mcpClient.close();
    throw error;
  }
}
