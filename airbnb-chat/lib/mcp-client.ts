import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

export interface MCPTool {
  name: string;
  description?: string;
  inputSchema: {
    type: string;
    properties?: Record<string, unknown>;
    required?: string[];
  };
}

export class AirbnbMCPClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;

  async connect() {
    if (this.client) {
      return;
    }

    this.transport = new StdioClientTransport({
      command: "npx",
      args: ["@openbnb/mcp-server-airbnb", "--ignore-robots-txt"],
    });

    this.client = new Client(
      {
        name: "airbnb-chat-client",
        version: "1.0.0",
      },
      {
        capabilities: {},
      }
    );

    await this.client.connect(this.transport);
  }

  async listTools(): Promise<MCPTool[]> {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const response = await this.client.listTools();
    return response.tools as MCPTool[];
  }

  async callTool(name: string, args: Record<string, unknown>) {
    if (!this.client) {
      throw new Error("Client not connected");
    }

    const response = await this.client.callTool({
      name,
      arguments: args,
    });

    return response;
  }

  async close() {
    if (this.transport) {
      await this.transport.close();
    }
    this.client = null;
    this.transport = null;
  }
}
