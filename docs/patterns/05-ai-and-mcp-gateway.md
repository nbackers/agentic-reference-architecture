# 05 - AI and MCP gateway

Last reviewed: December 2026.

## Problem

Every agent calls models and tools directly. Each one holds its own credentials, sets its own
timeouts, retries in its own way and logs in its own format. One runaway loop uses the whole
model quota. Nobody can say which agent spent what.

## Forces

- Model endpoints and tool servers are shared and finite.
- Cost needs to be attributed to an agent, a team or a customer.
- Security wants one place to enforce authentication and inspect traffic.
- Teams want to move fast without asking for a new key each time.
- Logging prompts and completions helps debugging and creates a sensitive data store.

## Solution

Route all model and tool traffic through a gateway. The gateway authenticates the caller, applies
quotas and token limits per caller, emits usage metrics, and balances across backends. Agents hold
no keys. The gateway reaches backends with its own managed identity.

```mermaid
flowchart LR
    A1["Agent A"]
    A2["Agent B"]
    A3["Copilot Studio agent"]

    subgraph GW["Azure API Management - AI and MCP gateway"]
        direction TB
        AU["Validate Entra ID token"]
        QT["Rate limits and<br/>token limits per caller"]
        MT["Emit token metrics"]
        SC["Semantic cache<br/><small>optional</small>"]
        LB["Load balance and<br/>circuit breaker"]
        AU --> QT --> MT --> SC --> LB
    end

    A1 --> AU
    A2 --> AU
    A3 --> AU
    LB --> M1["Model deployment<br/><small>primary region</small>"]
    LB --> M2["Model deployment<br/><small>secondary region</small>"]
    LB --> T["MCP tool servers"]

    style GW fill:#742774,stroke:#4A184A,color:#fff
```

What the gateway is for:

| Concern | Capability |
|---|---|
| Authentication | Validate Microsoft Entra ID tokens; managed identity to backends; no keys in agents |
| Quotas | Request rate limits and token-based limits per subscription, agent or team |
| Attribution | Token usage metrics with dimensions such as agent and team, sent to Azure Monitor |
| Resilience | Backend pools, priority and weighted routing, circuit breakers, retry on throttling |
| Cost and latency | Semantic caching of similar prompts, where answers are safe to reuse |
| Tools | Fronting MCP servers, or exposing existing REST APIs as MCP servers |
| Safety | Optional content safety checks in the request path |

## Microsoft implementation options

- **Azure API Management** with its AI gateway capabilities for model endpoints and its MCP server
  capabilities for tools. Check which capabilities your chosen tier supports.
- A gateway in front of **Foundry** model deployments, Azure OpenAI deployments or other model
  endpoints.
- **Azure Monitor and Application Insights** for the metrics and logs the gateway emits.
- **Microsoft Foundry** has its own quota and model management. The gateway complements it by
  adding per-caller policy across projects and tools.

## Trade-offs

- An extra hop adds latency and a component to run. Size and monitor it like any production
  service.
- Logging full prompts and completions at the gateway is tempting and risky. Log metadata and
  token counts by default. Log payloads only where there is a reason, with retention and access
  controls that match the data.
- Semantic caching can return a stale or wrong-user answer. Do not cache responses that depend on
  the caller's permissions.
- Streaming responses and some tool protocols need specific gateway configuration. Test them.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - the MCP
  tool server sits behind Azure API Management with Entra ID token validation and rate limits.
- Token limits, semantic caching and backend failover for model traffic are described here as a
  design. Check the sibling repo for what it implements.
