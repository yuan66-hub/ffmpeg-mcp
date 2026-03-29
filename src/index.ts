#!/usr/bin/env node
/**
 * FFmpeg MCP Server - Entry point
 *
 * Supports three transport modes:
 *   --transport stdio  (default) - For Claude Code, Cursor, Windsurf, etc.
 *   --transport sse    - Server-Sent Events on HTTP (legacy, protocol 2024-11-05)
 *   --transport http   - Streamable HTTP transport (protocol 2025-03-26)
 *
 * Options:
 *   --port <number>    - Port for SSE/HTTP transport (default: 3100)
 *   --host <string>    - Host to bind (default: 127.0.0.1)
 */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";
import { randomUUID } from "node:crypto";
import { createServer } from "./server.js";
import type { Request, Response } from "express";

function parseArgs() {
  const args = process.argv.slice(2);
  const options: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--") && i + 1 < args.length) {
      options[args[i].slice(2)] = args[i + 1];
      i++;
    }
  }
  return {
    transport: (options.transport || "stdio") as "stdio" | "sse" | "http",
    port: parseInt(options.port || "3100", 10),
    host: options.host || "127.0.0.1",
  };
}

async function startStdio() {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("FFmpeg MCP Server running on stdio");
}

async function startSSE(host: string, port: number) {
  const app = createMcpExpressApp();

  const transports = new Map<string, SSEServerTransport>();

  app.get("/sse", async (req: Request, res: Response) => {
    const server = createServer();
    const transport = new SSEServerTransport("/messages", res);
    transports.set(transport.sessionId, transport);

    res.on("close", () => {
      transports.delete(transport.sessionId);
    });

    await server.connect(transport);
  });

  app.post("/messages", async (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string;
    const transport = transports.get(sessionId);
    if (transport) {
      await transport.handlePostMessage(req, res, req.body);
    } else {
      res.status(404).json({ error: "Session not found" });
    }
  });

  app.listen(port, host, () => {
    console.error(`FFmpeg MCP Server (SSE) running at http://${host}:${port}/sse`);
  });
}

async function startHTTP(host: string, port: number) {
  const app = createMcpExpressApp();

  const transports = new Map<string, StreamableHTTPServerTransport>();

  app.all("/mcp", async (req: Request, res: Response) => {
    const sessionId = req.headers["mcp-session-id"] as string | undefined;
    let transport: StreamableHTTPServerTransport;

    if (sessionId && transports.has(sessionId)) {
      // Reuse existing session
      transport = transports.get(sessionId)!;
    } else if (!sessionId && req.method === "POST" && isInitializeRequest(req.body)) {
      // New session
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (sid) => {
          transports.set(sid, transport);
        },
      });

      transport.onclose = () => {
        const sid = transport.sessionId;
        if (sid) transports.delete(sid);
      };

      const server = createServer();
      await server.connect(transport);
    } else if (!sessionId && req.method === "POST") {
      // Stateless mode for clients that don't send session headers
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });

      const server = createServer();
      await server.connect(transport);

      res.on("close", () => {
        transport.close();
        server.close();
      });
    } else {
      res.status(400).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: "Bad Request: No valid session" },
        id: null,
      });
      return;
    }

    await transport.handleRequest(req, res, req.body);
  });

  app.listen(port, host, () => {
    console.error(`FFmpeg MCP Server (Streamable HTTP) running at http://${host}:${port}/mcp`);
  });
}

async function main() {
  const config = parseArgs();

  switch (config.transport) {
    case "stdio":
      await startStdio();
      break;
    case "sse":
      await startSSE(config.host, config.port);
      break;
    case "http":
      await startHTTP(config.host, config.port);
      break;
    default:
      console.error(`Unknown transport: ${config.transport}`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
