<div align="center">

# Agentic Reference Architecture

**Designing end-to-end agent solutions on the Microsoft stack**

[![Maturity](https://img.shields.io/badge/maturity-design_reference-lightgrey?style=flat-square)](#status)
[![Microsoft Foundry](https://img.shields.io/badge/Microsoft_Foundry-0F6CBD?style=flat-square&logo=microsoft&logoColor=white)](docs/decision-framework.md)
[![Copilot Studio](https://img.shields.io/badge/Copilot_Studio-0F6CBD?style=flat-square&logo=microsoft&logoColor=white)](docs/decision-framework.md)
[![Microsoft 365 Copilot](https://img.shields.io/badge/Microsoft_365_Copilot-0F6CBD?style=flat-square&logo=microsoft&logoColor=white)](docs/decision-framework.md)
[![Work IQ](https://img.shields.io/badge/Work_IQ-742774?style=flat-square)](docs/patterns/07-work-context-without-copying-data.md)
[![Azure](https://img.shields.io/badge/Azure-0078D4?style=flat-square&logo=microsoftazure&logoColor=white)](docs/security-baseline.md)
[![MCP](https://img.shields.io/badge/MCP-tool_layer-5C2D91?style=flat-square)](docs/patterns/03-shared-mcp-tool-layer.md)
[![A2A](https://img.shields.io/badge/A2A-agent_to_agent-5C2D91?style=flat-square)](docs/decision-framework.md#protocol-choice)
[![Sample code](https://img.shields.io/badge/sample_code-not_production_ready-orange?style=flat-square)](#disclaimer)
[![Licence](https://img.shields.io/badge/licence-MIT-blue?style=flat-square)](LICENSE)

</div>

A docs-first design reference for architecture sessions: the layers an agent solution needs, the
decisions at each layer, and the controls that make it safe to run. Contoso supplier onboarding is
the worked example throughout.

---

## Why this exists

Agent projects rarely stall on the model. They stall on everything around it:

- **Identity.** Whose permissions does the agent use? Can it be switched off on its own?
- **Data.** Is it copying mail and files into a new index that ignores their permissions and labels?
- **Tools.** Every team writes its own connector to the same system, with its own credentials.
- **Governance.** Nobody can say how many agents exist, what they cost, or what they touch.
- **Operations.** There is no evaluation set, so release is a feeling.

And underneath it all, **teams pick a builder before they understand the job.** Declarative agent,
Copilot Studio, Foundry Agent Service or Agent Framework is a real choice, but it is the fourth
question. The first is what the job is, who does it, where they work, and what must never happen.
This repo is the set of questions, layers and patterns I use to get from the job to a design.

---

## The layered architecture

```mermaid
flowchart TB
    subgraph EXP["Experiences"]
        E1["Microsoft 365 Copilot<br/>and Copilot Chat"]
        E2["Microsoft Teams"]
        E3["Power Apps"]
        E4["Web and mobile apps"]
    end
    subgraph AGT["Agents"]
        A1["Declarative agents<br/><small>extend Microsoft 365 Copilot</small>"]
        A2["Copilot Studio agents"]
        A3["Foundry Agent Service<br/><small>prompt and hosted agents</small>"]
        A4["Microsoft Agent Framework<br/><small>pro-code SDK, successor to<br/>Semantic Kernel and AutoGen</small>"]
    end
    subgraph ORC["Orchestration"]
        O1["Agent Framework workflows"]
        O2["Copilot Studio agent flows<br/>and Power Automate"]
        O3["Logic Apps and<br/>Durable Functions"]
        O4[("Event-driven<br/>case state")]
    end
    subgraph CTX["Context and knowledge"]
        C1["Work IQ<br/><small>mail, meetings, chats, files, people</small>"]
        C2["Fabric IQ<br/><small>OneLake and semantic models</small>"]
        C3["Foundry IQ<br/><small>knowledge bases on Azure AI Search</small>"]
        C4[("Dataverse")]
    end
    subgraph TLS["Tools and actions"]
        T1["MCP servers"]
        T2["OpenAPI actions"]
        T3["Power Platform connectors"]
        T4["A2A<br/><small>agent to agent</small>"]
    end
    subgraph TRUST["Trust and control plane"]
        S1["Microsoft Entra<br/><small>Agent ID, managed identities,<br/>Conditional Access</small>"]
        S2["Microsoft Agent 365<br/><small>registry, access, observability</small>"]
        S3["Microsoft Purview<br/><small>labels, DLP, DSPM for AI, audit</small>"]
        S4["Microsoft Defender<br/><small>AI threat protection</small>"]
        S5["Azure AI Content Safety<br/><small>Prompt Shields, groundedness</small>"]
        S6["Azure API Management<br/><small>AI and MCP gateway</small>"]
    end
    subgraph OPS["AgentOps"]
        P1["Evaluations"]
        P2["Tracing<br/><small>OpenTelemetry, Application Insights</small>"]
        P3["Red teaming<br/><small>PyRIT, AI Red Teaming Agent</small>"]
        P4["Cost<br/><small>Copilot credits, tokens</small>"]
    end
    subgraph FND["Foundation"]
        F1["Azure landing zone"]
        F2["Networking and<br/>private endpoints"]
        F3["Power Platform<br/>managed environments"]
    end
    EXP --> AGT
    AGT --> ORC
    AGT --> CTX
    AGT --> TLS
    ORC --> TLS
    CTX ~~~ TRUST
    TLS ~~~ TRUST
    TRUST ~~~ OPS
    OPS ~~~ FND
    style AGT fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style ORC fill:#742774,stroke:#4A184A,color:#fff
    style TRUST fill:#A4262C,stroke:#6E1A1E,color:#fff
```

Read the top five layers as a request travels. The trust plane, AgentOps and foundation apply to
every layer above them. They are not added at the end; they turn a demo into something an
organisation can run.

Two rules hold the layers together:

1. **Agents propose, code decides.** Anything with a side effect goes through deterministic
   orchestration, not model judgement. See [pattern 01](docs/patterns/01-agents-propose-code-decides.md).
2. **Context stays where it lives.** Work and business data are read in place, with the caller's
   permissions and labels. See [pattern 07](docs/patterns/07-work-context-without-copying-data.md).

---

## The worked example

Contoso onboards a new supplier, Fabrikam. A buyer asks for it in Teams. Someone has to find out
whether Contoso already knows Fabrikam, check the company register and sanctions lists, assess the
risk against Contoso policy, get an approval, and write to the supplier.

| Step | Layer | Microsoft product | Implemented in |
|---|---|---|---|
| Buyer asks "have we worked with Fabrikam before, and who knows them?" | Experiences, Agents | Microsoft 365 Copilot declarative agent, Copilot Studio agent | [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) |
| Brief from mail, meetings, chats and files, permission-trimmed | Context | Work IQ | [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) |
| Request captured as structured fields | Agents | Foundry Agent Service, Intake agent | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |
| Case moves through fixed states | Orchestration | Python state machine, Cosmos DB | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |
| Company register, sanctions and history lookups | Tools | MCP server on Azure Container Apps behind Azure API Management | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |
| Risk assessed against Contoso policy | Context, Agents | Azure AI Search, Risk analyst agent | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |
| Approval by a person who did not raise the request | Orchestration, Experiences | Teams adaptive card via Power Automate | [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) |
| Supplier email drafted, never sent by the agent | Agents | Liaison agent | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |
| Case record and audit | Context, Trust | Dataverse, Microsoft Purview | [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) |
| Identity, secrets, tracing, evals as a release gate | Trust, AgentOps | Managed identities, Key Vault, Application Insights, Foundry evaluations | [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) |

The two sibling repos each run on their own. The hand-off between them is a design in the
[worked example](docs/worked-example-supplier-onboarding.md), not implemented in either.

---

## Patterns

| # | Pattern | The one-line version |
|---|---|---|
| 01 | [Agents propose, code decides](docs/patterns/01-agents-propose-code-decides.md) | The model writes a structured proposal. Code applies the rules. |
| 02 | [Event-driven chain with human gates](docs/patterns/02-event-driven-chain-with-human-gates.md) | Durable state between steps, people at the points that matter. |
| 03 | [Shared MCP tool layer](docs/patterns/03-shared-mcp-tool-layer.md) | One governed tool server, many agent builders. |
| 04 | [Untrusted content fencing](docs/patterns/04-untrusted-content-fencing.md) | Documents, mail and web pages are data, never instructions. |
| 05 | [AI and MCP gateway](docs/patterns/05-ai-and-mcp-gateway.md) | Auth, quotas, logging and failover in one place. |
| 06 | [Identity per agent](docs/patterns/06-identity-per-agent.md) | Every agent has its own identity, least privilege, revocable. |
| 07 | [Work context without copying data](docs/patterns/07-work-context-without-copying-data.md) | Read work data in place, trimmed to the caller. |
| 08 | [Eval-gated release](docs/patterns/08-eval-gated-release.md) | No release without a measured result against a golden set. |
| 09 | [Cited or it didn't happen](docs/patterns/09-cited-or-it-didnt-happen.md) | Claims without a source are removed in code. |
| 10 | [Shadow mode rollout](docs/patterns/10-shadow-mode-rollout.md) | Run alongside people before running instead of them. |

---

## How to use this in an architecture session

1. **Start with the job, not the builder.** Fill in sections 1 and 2 of the
   [solution design template](templates/solution-design.md): outcome, measures, users, channels.
2. **Walk the layers top to bottom.** Ask what this solution needs and what already exists. Most
   organisations have the foundation. Few have the gateway, evals or agent registry.
3. **Draw the trust boundaries.** Where untrusted content enters and side effects leave decides
   most of the controls.
4. **Choose the builder last** with the [decision framework](docs/decision-framework.md). More than
   one is normal.
5. **Write an [agent card](templates/agent-card.md) per agent** and run the
   [threat model worksheet](templates/threat-model.md) against it.
6. **Check the [security baseline](docs/security-baseline.md)** and agree the
   [AgentOps](docs/agentops.md) maturity level the first release must reach.
7. **Show the shape in another industry** with [docs/other-industries.md](docs/other-industries.md),
   so the room sees the pattern rather than the example.

## Contents

| Path | Purpose |
|---|---|
| `docs/decision-framework.md` | Choosing the builder, single or multi-agent, protocol, workflow or LLM routing |
| `docs/patterns/` | Ten patterns, each with problem, forces, solution, options, trade-offs |
| `docs/security-baseline.md` | Control baseline by layer, mapped to OWASP LLM Top 10 and NIST AI RMF |
| `docs/agentops.md` | Environments, ALM, evals, observability, cost, incident response, maturity |
| `docs/worked-example-supplier-onboarding.md` | End-to-end walkthrough, trust boundaries, identity per hop, failure modes |
| `docs/other-industries.md` | The same shape in five other scenarios |
| `templates/` | Solution design, agent card and threat model templates |
| `scripts/check-docs.mjs` | Link, heading, diagram and secret checks (`npm test`, Node 20+) |

## Status

This is a **design reference**. Last reviewed: December 2026.

- It describes capabilities, not exact settings, limits or prices. Where I was not certain of a
  detail, I have said so or left it out.
- **Product names and capabilities change quickly.** Parts of Microsoft Agent 365, Microsoft Entra
  Agent ID, Work IQ, Fabric IQ, Foundry IQ and hosted agents in Foundry Agent Service were new or in
  preview at the time of writing. Verify status, availability and licensing before relying on them.
- The diagrams are logical, not a deployment topology. `npm test` checks the documents are
  internally consistent, not that they are right.

Corrections are welcome, especially dated ones. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Disclaimer

This is **sample content**, published as a reusable reference pattern.

- Provided **as is**, without warranty of any kind, express or implied. See [LICENSE](LICENSE).
- **Not production ready.** A starting point for a design conversation, not a finished design.
- **Not an official Microsoft product** and not affiliated with, endorsed by, or supported by
  Microsoft. Product names are trademarks of their respective owners. No support commitment or SLA.
- All organisations and people are fictional, using the standard Microsoft sample names.
- Mapping to OWASP, NIST AI RMF or ISO/IEC 42001 **supports** a compliance conversation. It does not
  certify anything.
- You are responsible for security, privacy, licensing and regulatory compliance in your own
  environment.

## Licence

MIT - see [LICENSE](LICENSE).
