# 06 - Identity per agent

Last reviewed: December 2026.

## Problem

Agents run under a shared service account, a developer's own credentials, or an API key in a
configuration file. When something goes wrong, nobody can tell which agent did it, the only way to
stop one agent is to stop all of them, and the permissions are whatever the account happened to
have.

## Forces

- Some agents act for a user and must see only what that user can see.
- Some agents act on their own, on a schedule or in response to an event.
- Security teams want to apply Conditional Access, reviews and lifecycle to agents as they do to
  people and apps.
- Developers want to get started without waiting for an identity request.
- Keys are easy, and keys leak.

## Solution

Give every agent **its own identity**, with the least privilege for its job, an owner, and a way to
revoke it in one step. Decide explicitly, per tool call, whether the agent acts **on behalf of the
user** or **as itself**.

```mermaid
flowchart TB
    U["Buyer<br/><small>signed in to Microsoft 365</small>"] --> DA["Declarative agent"]
    DA -->|"on behalf of the user"| W["Work IQ<br/><small>permission-trimmed to the buyer</small>"]

    EV["Case event"] --> OR["Orchestrator<br/><small>managed identity</small>"]
    OR -->|"as itself"| AG["Foundry agents<br/><small>agent identity each</small>"]
    AG -->|"token for the gateway"| GW["API Management"]
    GW -->|"managed identity"| MCP["MCP tool server"]
    OR -->|"managed identity, data role"| DB[("Cosmos DB<br/><small>local auth disabled</small>")]
    OR -->|"managed identity"| KV["Key Vault"]

    style OR fill:#742774,stroke:#4A184A,color:#fff
    style GW fill:#742774,stroke:#4A184A,color:#fff
```

| Choice | Use when | Watch for |
|---|---|---|
| **On behalf of the user** | The answer must respect what this user can see: mail, files, records | The agent can do anything the user can. Scope the delegated permissions tightly. |
| **Agent's own identity** | Background work, events, shared data the user should not need direct access to | The agent becomes a privileged principal. Least privilege, owner, review. |
| **Managed identity** | Azure resource to Azure resource, with no secret to store | One managed identity per workload, not one for everything. |

Baseline rules:

- **No keys.** Disable local or key-based authentication on Azure resources that support it, and use
  Microsoft Entra ID with role-based access.
- **One identity per agent**, so it can be traced, limited and revoked alone.
- **Named owner and sponsor** for each agent identity, reviewed on a schedule.
- **Conditional Access for agents** where the platform supports it.
- **Separate identities for reading untrusted content and for acting.** See
  [pattern 04](04-untrusted-content-fencing.md).

## Microsoft implementation options

| Concern | Options |
|---|---|
| Agent identities | Microsoft Entra Agent ID, which gives agents a first-class identity type in Entra, preview at the time of writing; check which builders create one automatically |
| Azure workloads | System-assigned or user-assigned managed identities |
| Delegated access | On-behalf-of flows with Microsoft Entra ID; Microsoft 365 Copilot and declarative agents run in the user's context |
| Policy | Conditional Access, access reviews, lifecycle workflows, Privileged Identity Management for the humans who administer agents |
| Inventory | Microsoft Agent 365 as a registry of agents and their access; Entra admin centre for agent identities |
| Secrets that cannot be avoided | Key Vault, accessed by managed identity, with rotation |

## Trade-offs

- More identities to manage. That is the cost of being able to revoke one.
- On-behalf-of flows are harder to build and test than app-only access, and some tools do not
  support them.
- Agent identity features were new at the time of writing and differ between builders. Expect some
  agents to need a managed identity or app registration until coverage is complete.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - managed
  identities everywhere, local authentication disabled, Key Vault, and Entra ID token validation at
  the gateway.
- [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) - user
  context for Work IQ, Entra Agent ID and Agent 365 for the Microsoft 365 agents.
