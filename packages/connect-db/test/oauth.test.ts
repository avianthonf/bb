import { describe, expect, it } from "vitest";
import {
  BB_MCP_ENDPOINT,
  MCP_LOCAL_PATH,
  type McpEndpoint,
  hasMcpScope,
  mcpEndpointForScope,
  mcpResourceForOrigin,
  parseMcpPublicPath,
  parseMcpResource,
  pluginMcpEndpoint,
} from "../src/index.js";

const options = { baseDomain: "getbb.app", allowHttp: false };

const antiphon: McpEndpoint = {
  kind: "plugin",
  pluginId: "antiphon",
  publicPath: "/mcp/antiphon",
  localPath: "/api/v1/plugins/antiphon/http/mcp",
  scope: "plugin:antiphon",
};

describe("BB_MCP_ENDPOINT", () => {
  it("keeps bb's own endpoint unchanged as the bb--mcp plugin's route", () => {
    expect(BB_MCP_ENDPOINT).toEqual({
      kind: "bb",
      pluginId: "bb--mcp",
      publicPath: "/mcp",
      localPath: MCP_LOCAL_PATH,
      scope: "bb",
    });
    expect(
      mcpResourceForOrigin("https://sawyer.getbb.app", BB_MCP_ENDPOINT),
    ).toBe("https://sawyer.getbb.app/mcp");
  });
});

describe("pluginMcpEndpoint", () => {
  it("gives each plugin its own path, local route and scope", () => {
    expect(pluginMcpEndpoint("antiphon")).toEqual(antiphon);
    expect(mcpResourceForOrigin("https://sawyer.getbb.app", antiphon)).toBe(
      "https://sawyer.getbb.app/mcp/antiphon",
    );
  });

  it("accepts plugin ids up to 64 characters", () => {
    expect(pluginMcpEndpoint("a".repeat(64))?.pluginId).toBe("a".repeat(64));
    expect(pluginMcpEndpoint("a".repeat(65))).toBeNull();
  });

  it("refuses built-in plugin ids, so /mcp stays the only way to bb--mcp", () => {
    expect(pluginMcpEndpoint("bb--mcp")).toBeNull();
    expect(pluginMcpEndpoint("bb--account")).toBeNull();
  });
});

describe("parseMcpPublicPath", () => {
  it("names bb's own server at /mcp", () => {
    expect(parseMcpPublicPath("/mcp")).toBe(BB_MCP_ENDPOINT);
  });

  it("names a third-party plugin at /mcp/<id>", () => {
    expect(parseMcpPublicPath("/mcp/antiphon")).toEqual(antiphon);
  });

  it("refuses anything that is not exactly one plugin id", () => {
    for (const path of [
      "/",
      "/mcp/",
      "/mcp/antiphon/",
      "/mcp/antiphon/messages",
      "/mcp/Antiphon",
      "/mcp/-antiphon",
      "/mcp/anti_phon",
      "/mcp/anti%2fphon",
      "/mcp/..",
      "/mcp/.%2e",
      "/mcp/antiphon;v=1",
      "/mcp/bb--mcp",
      `/mcp/${"a".repeat(65)}`,
      "/mcpx",
      "/mcp-antiphon",
      "/api/v1/plugins/antiphon/http/mcp",
    ]) {
      expect(parseMcpPublicPath(path), path).toBeNull();
    }
  });
});

describe("hasMcpScope", () => {
  it("matches whole scope tokens only", () => {
    expect(hasMcpScope("bb", "bb")).toBe(true);
    expect(hasMcpScope("openid plugin:antiphon", "plugin:antiphon")).toBe(true);
    expect(hasMcpScope("plugin:antiphon", "bb")).toBe(false);
    expect(hasMcpScope("plugin:antiphon", "plugin:anti")).toBe(false);
    expect(hasMcpScope("plugin:antiphon-x", "plugin:antiphon")).toBe(false);
    expect(hasMcpScope("", "bb")).toBe(false);
  });
});

describe("mcpEndpointForScope", () => {
  it("maps a granted scope back to the one endpoint it reaches", () => {
    expect(mcpEndpointForScope("bb")).toBe(BB_MCP_ENDPOINT);
    expect(mcpEndpointForScope("plugin:antiphon")).toEqual(antiphon);
  });

  it("maps malformed or built-in plugin scopes to no endpoint", () => {
    for (const scope of [
      "",
      "plugin:",
      "plugin:bb--mcp",
      "plugin:Antiphon",
      "bb plugin:antiphon",
      "admin",
    ]) {
      expect(mcpEndpointForScope(scope), scope).toBeNull();
    }
  });
});

describe("parseMcpResource", () => {
  it("parses bb's own resource to bb's endpoint", () => {
    expect(parseMcpResource("https://sawyer.getbb.app/mcp", options)).toEqual({
      handle: "sawyer",
      resource: "https://sawyer.getbb.app/mcp",
      endpoint: BB_MCP_ENDPOINT,
    });
  });

  it("parses a plugin resource to that plugin's endpoint", () => {
    expect(
      parseMcpResource("https://sawyer.getbb.app/mcp/antiphon", options),
    ).toEqual({
      handle: "sawyer",
      resource: "https://sawyer.getbb.app/mcp/antiphon",
      endpoint: antiphon,
    });
  });

  it("refuses plugin resources the gate would not route", () => {
    for (const resource of [
      "https://sawyer.getbb.app/mcp/bb--mcp",
      "https://sawyer.getbb.app/mcp/antiphon/",
      "https://sawyer.getbb.app/mcp/antiphon?x=1",
      "https://sawyer.getbb.app/mcp/antiphon#x",
      "https://sawyer--8000.getbb.app/mcp/antiphon",
      "http://sawyer.getbb.app/mcp/antiphon",
      "https://sawyer.example.com/mcp/antiphon",
    ]) {
      expect(parseMcpResource(resource, options), resource).toBeNull();
    }
  });
});
