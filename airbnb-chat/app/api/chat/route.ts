import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, tool } from "ai";
import { z } from "zod";
import { AirbnbMCPClient } from "@/lib/mcp-client";

export const maxDuration = 30;

// Helper to convert JSON Schema to Zod schema
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function jsonSchemaToZod(schema: { type: string; properties?: Record<string, unknown>; required?: string[] }): z.ZodObject<any> {
  const shape: Record<string, z.ZodTypeAny> = {};

  if (schema.properties) {
    for (const [key] of Object.entries(schema.properties)) {
      // Use z.unknown() for dynamic schema properties
      const field = z.unknown();
      shape[key] = schema.required?.includes(key) ? field : field.optional();
    }
  }

  return z.object(shape);
}

export async function POST(req: Request) {
  const { messages } = await req.json();

  // Convert UIMessages to ModelMessages
  const modelMessages = convertToModelMessages(messages);

  // Initialize MCP client
  const mcpClient = new AirbnbMCPClient();
  await mcpClient.connect();

  try {
    // Get tools from MCP server
    const mcpTools = await mcpClient.listTools();

    // Convert MCP tools to AI SDK tools
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const tools: any = {};

    for (const mcpTool of mcpTools) {
      const zodSchema = jsonSchemaToZod(mcpTool.inputSchema);
      const toolName = mcpTool.name;

      tools[mcpTool.name] = tool({
        description: mcpTool.description || "",
        inputSchema: zodSchema,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        execute: async (args: any) => {
          console.log("Executing tool:", toolName, "with args:", args);
          const response = await mcpClient.callTool(toolName, args);
          console.log("Tool response:", response);
          return response.content;
        },
      } as unknown as Parameters<typeof tool>[0]);
    }

    const result = await streamText({
      model: openai("gpt-4-turbo"),
      messages: modelMessages,
      tools,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Error in chat route:", error);
    await mcpClient.close();
    throw error;
  }
}
