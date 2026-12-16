# 03 - Shared MCP tool layer

Last reviewed: December 2026.

## Problem

Three teams build three agents on three builders, and each writes its own integration to the same
supplier system. There are three sets of credentials, three ways of handling errors, no shared rate
limit, and no single place to see who called what.

## Forces

- Organisations use more than one agent builder, and that is usually reasonable.
- The systems behind the tools are the same, and so are their owners and their limits.
- Tool owners want to publish once and control access centrally.
- Agent builders want to discover tools and their schemas without a custom integration each time.
- Tools with side effects need far stricter control than read-only ones.

## Solution

Expose each system's capabilities **once**, as an MCP server owned by the system's team. Put it
behind an API gateway that handles authentication, quotas and logging. Every agent builder that
supports MCP consumes the same server. Builders that only support OpenAPI consume the same backend
through an OpenAPI description at the same gateway.

```mermaid
flowchart LR
    subgraph CONSUMERS["Agent builders"]
        direction TB
        F["Foundry Agent Service"]
        C["Copilot Studio"]
        D["Declarative agent<br/><small>API plugin or MCP action</small>"]
        M["Agent Framework"]
    end

    G["Azure API Management<br/><small>validate token, quotas, logs</small>"]

    subgraph TOOLS["Supplier tool server - MCP"]
        direction TB
        T1["lookup_company_register<br/><small>read-only</small>"]
        T2["screen_sanctions<br/><small>read-only</small>"]
        T3["get_supplier_history<br/><small>read-only</small>"]
    end

    F --> G
    C --> G
    D --> G
    M --> G
    G --> TOOLS

    style G fill:#742774,stroke:#4A184A,color:#fff
```

Design rules for the tool server:

- **Read-only by default.** Start with lookups. Add tools with side effects only with an approval
  step in front of them, and as separate tools with separate permissions.
- **Small, typed tools.** One tool per question. Names and descriptions that a model cannot misread.
- **The server enforces permissions.** Do not rely on the agent to choose not to call a tool.
- **Allow-list per consumer.** Each consuming agent is permitted a named set of tools, not the whole
  server.
- **Results are data.** Return structured results and mark free text from external sources as
  untrusted. See [pattern 04](04-untrusted-content-fencing.md).

## Microsoft implementation options

| Concern | Options |
|---|---|
| Hosting the MCP server | Azure Container Apps, Azure Functions, App Service |
| Gateway | Azure API Management, which can front existing MCP servers and expose REST APIs as MCP servers; see [pattern 05](05-ai-and-mcp-gateway.md) |
| Consumers | Foundry Agent Service MCP tool, Copilot Studio MCP support, Microsoft Agent Framework MCP clients; declarative agents through API plugins, with MCP-based actions emerging at the time of writing |
| Discovery and registry | API Center for an inventory of APIs and MCP servers; Agent 365 for the agents that use them |
| Identity | Microsoft Entra ID tokens validated at the gateway; managed identity from the gateway to the server |

## Trade-offs

- A shared server is a shared dependency. It needs an owner, versioning and an SLO.
- Different builders support different MCP features and authentication flows. Test each consumer
  rather than assuming parity.
- Central control slows down a team that wants a tool today. Offer a fast path for read-only tools.
- MCP is still evolving. Pin the protocol version you test against.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - a
  read-only MCP server on Azure Container Apps behind Azure API Management with Entra ID token
  validation and rate limits, consumed by the Foundry agents.
- Consumption of the same server by Copilot Studio and a declarative agent is described here as a
  design. It is not implemented in the sibling repos.
