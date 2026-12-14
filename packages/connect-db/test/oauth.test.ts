import { describe, expect, it } from "vitest";
import {
  MCP_LOCAL_PATH,
  hasMcpScope,
  mcpPluginIdForScope,
  mcpLocalPath,
  mcpResourceForOrigin,
  mcpScopeForEndpoint,
  parseMcpPublicPath,
  parseMcpResource,
} from "../src/index.js";

const options = { baseDomain: "getbb.app", allowHttp: false };

describe("parseMcpPublicPath", () => {
  it("names bb's own server at /mcp", () => {
    expect(parseMcpPublicPath("/mcp")).toEqual({ pluginId: null });
  });

  it("names a third-party plugin at /mcp/<id>", () => {
    expect(parseMcpPublicPath("/mcp/antiphon")).toEqual({
      pluginId: "antiphon",
    });
    expect(parseMcpPublicPath("/mcp/my-plugin-2")).toEqual({
      pluginId: "my-plugin-2",
    });
  });

  it("refuses built-in plugin ids, so /mcp stays the only way to bb--mcp", () => {
    expect(parseMcpPublicPath("/mcp/bb--mcp")).toBeNull();
    expect(parseMcpPublicPath("/mcp/bb--account")).toBeNull();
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
      "/mcpx",
      "/mcp-antiphon",
      "/api/v1/plugins/antiphon/http/mcp",
    ]) {
      expect(parseMcpPublicPath(path), path).toBeNull();
    }
  });
});

describe("per-endpoint scopes and paths", () => {
  it("keeps bb's own endpoint unchanged", () => {
    expect(mcpScopeForEndpoint(null)).toBe("bb");
    expect(mcpLocalPath(null)).toBe(MCP_LOCAL_PATH);
    expect(mcpResourceForOrigin("https://sawyer.getbb.app", null)).toBe(
      "https://sawyer.getbb.app/mcp",
    );
  });

  it("gives each plugin its own scope, resource and local route", () => {
    expect(mcpScopeForEndpoint("antiphon")).toBe("plugin:antiphon");
    expect(mcpLocalPath("antiphon")).toBe("/api/v1/plugins/antiphon/http/mcp");
    expect(mcpResourceForOrigin("https://sawyer.getbb.app", "antiphon")).toBe(
      "https://sawyer.getbb.app/mcp/antiphon",
    );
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

describe("mcpPluginIdForScope", () => {
  it("names the plugin a scope grants, and nothing for bb or malformed scopes", () => {
    expect(mcpPluginIdForScope("plugin:antiphon")).toBe("antiphon");
    expect(mcpPluginIdForScope("bb")).toBeNull();
    expect(mcpPluginIdForScope("plugin:")).toBeNull();
    expect(mcpPluginIdForScope("plugin:bb--mcp")).toBeNull();
    expect(mcpPluginIdForScope("plugin:Antiphon")).toBeNull();
    expect(mcpPluginIdForScope("")).toBeNull();
  });
});

describe("parseMcpResource", () => {
  it("parses bb's own resource with the bb scope", () => {
    expect(parseMcpResource("https://sawyer.getbb.app/mcp", options)).toEqual({
      handle: "sawyer",
      resource: "https://sawyer.getbb.app/mcp",
      pluginId: null,
      scope: "bb",
    });
  });

  it("parses a plugin resource with only that plugin's scope", () => {
    expect(
      parseMcpResource("https://sawyer.getbb.app/mcp/antiphon", options),
    ).toEqual({
      handle: "sawyer",
      resource: "https://sawyer.getbb.app/mcp/antiphon",
      pluginId: "antiphon",
      scope: "plugin:antiphon",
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
