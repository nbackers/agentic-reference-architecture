# Decision framework

Choosing the builder, deciding how many agents, picking the protocol, and deciding where the model
is allowed to route.

Last reviewed: December 2026. Product capabilities change quickly. Verify against current
Microsoft documentation before relying on any specific capability named here.

---

## Start with the job

Before choosing a builder, answer these. Most bad builder choices come from skipping them.

| Question | Why it decides things |
|---|---|
| Who will build it, and who will own it in a year? | A maker team cannot maintain a Python service. A platform team may not want to own a low-code solution. |
| Where are the users when they need it? | People in Microsoft 365 Copilot and Teams should not be sent to a separate web app. |
| What data does it need, and where does that data live? | Work data, business data and line-of-business systems each have a natural access path. |
| What can it change? | Read-only agents and agents with side effects need very different controls. |
| What must never happen? | This is the list that becomes the guards, the gates and the evals. |
| How will we know it works? | If nobody can describe a test, nobody can release it safely. |

---

## Choosing the builder

```mermaid
flowchart TD
    START["What is the job?"] --> Q1{"Do users mainly work in<br/>Microsoft 365 Copilot and Teams?"}
    Q1 -->|Yes| Q2{"Is it mostly answering over<br/>work data plus light actions?"}
    Q2 -->|Yes| DA["Declarative agent<br/><small>extends Microsoft 365 Copilot</small>"]
    Q2 -->|No| Q3
    Q1 -->|No or several channels| Q3{"Will a maker or fusion<br/>team build and own it?"}
    Q3 -->|Yes| Q4{"Do connectors, agent flows<br/>and MCP cover the tools?"}
    Q4 -->|Yes| CS["Copilot Studio agent"]
    Q4 -->|No| Q5
    Q3 -->|No - pro-code team| Q5{"Is a managed agent runtime<br/>on Azure acceptable?"}
    Q5 -->|Yes| FAS["Foundry Agent Service<br/><small>prompt, workflow or hosted agents</small>"]
    Q5 -->|No - need full control| MAF["Microsoft Agent Framework<br/>on your own compute"]

    DA -.->|needs custom tools| T["Shared MCP tool layer<br/>behind a gateway"]
    CS -.-> T
    FAS -.-> T
    MAF -.-> T

    style DA fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style CS fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style FAS fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style MAF fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style T fill:#742774,stroke:#4A184A,color:#fff
```

The tree gives a starting point, not a verdict. Real solutions often use two builders: a
declarative or Copilot Studio agent where the users are, and a Foundry or Agent Framework back end
where the heavy lifting is. The worked example does exactly that.

### The four options

| | Declarative agent | Copilot Studio agent | Foundry Agent Service | Agent Framework on your own compute |
|---|---|---|---|---|
| **What it is** | A configured extension of Microsoft 365 Copilot: instructions, knowledge, actions | A low-code agent with topics, generative orchestration, tools and agent flows | A managed runtime for pro-code agents in a Foundry project | An open-source SDK for agents and multi-agent workflows, run wherever you host it |
| **Who builds and owns it** | Makers, IT, or developers with the Microsoft 365 Agents Toolkit | Makers and fusion teams, with pro-code extension | Pro-code teams | Pro-code teams who also own the hosting |
| **Where users are** | Microsoft 365 Copilot, Copilot Chat, Teams | Teams, Microsoft 365 Copilot, web, other channels | Behind your own app, or surfaced through Copilot Studio or Microsoft 365 | Behind your own app or API |
| **Data boundary** | Microsoft 365 service boundary, runs with the user's permissions | Power Platform environment, governed by DLP and environment policy | Your Azure subscription, with private networking options | Wherever you deploy it |
| **Work data** | Work IQ grounding comes with Microsoft 365 Copilot | Available through Microsoft 365 knowledge and connectors; check current Work IQ integration | Through APIs and tools you build or connect | Through APIs and tools you build or connect |
| **Tools** | API plugins from OpenAPI; MCP-based actions were being introduced at the time of writing | Power Platform connectors, agent flows, REST, MCP | Built-in tools, OpenAPI, MCP, functions, A2A | Anything you can code, including MCP and A2A |
| **Model choice** | Microsoft 365 Copilot's orchestrator and models | Platform-managed, with some model choice; check current options | Choice from the Foundry model catalogue | Any model you can call |
| **Scale and latency** | Platform-managed | Platform-managed | You size and govern quotas | You size everything |
| **Governance** | Microsoft 365 admin centre, Agent 365, Purview | Power Platform admin, managed environments, DLP, Agent 365 | Azure RBAC, Azure Policy, Foundry guardrails, Agent 365 integration | Whatever you build, plus Azure controls |
| **Cost model** | Microsoft 365 Copilot licence; some scenarios metered | Copilot credits, metered by consumption | Azure consumption: model tokens, tools, hosting | Azure consumption plus your own hosting |
| **ALM** | Microsoft 365 Agents Toolkit, app packages | Solutions and Power Platform pipelines | Infrastructure as code, azd, GitHub Actions | Your own pipeline |
| **Evals** | Limited, mostly manual testing | Built-in agent testing capabilities, growing | Built-in evaluators and SDK, CI integration | SDK-based, your own pipeline |

Where a cell says "check", I was not certain of the current state. Where a capability is listed,
confirm licensing and regional availability before promising it to a customer.

### Signals you have picked the wrong builder

- A Copilot Studio agent with dozens of custom HTTP calls and string parsing in Power Fx. That is a
  pro-code job wearing low-code clothes.
- A Foundry agent whose only job is to answer questions over SharePoint for people who live in
  Teams. A declarative agent would have been simpler and kept permissions intact.
- An Agent Framework service on your own compute with no requirement that Foundry Agent Service
  could not meet. You now own patching, scaling and identity for no gain.
- Any agent whose owner cannot be named.

---

## When one agent is enough

Default to one agent. Split only when there is a reason you can say out loud.

| Split when | Do not split when |
|---|---|
| The parts need different identities or permissions | The only reason is that the prompt is long |
| The parts are owned by different teams | You want a diagram with more boxes |
| One part must be evaluated or released separately | The parts always run together in the same order |
| The parts need different models for cost or capability | A deterministic step would do the job |
| A part is reused by other solutions | You cannot describe the hand-off contract |

Multi-agent systems add hand-offs, and every hand-off is a place for context to be lost, cost to
grow and errors to compound. [copilot-retail-multiagent](https://github.com/nbackers/copilot-retail-multiagent)
covers this in more depth for Copilot Studio, including when not to split.

The worked example uses four Foundry agents because Intake, Research, Risk and Liaison have
different tools, different grounding and different failure modes, and because each one is
evaluated separately. The orchestrator that sequences them is code, not an agent.

---

## Protocol choice

| Use | When | Avoid when |
|---|---|---|
| **MCP** | You want one tool server consumed by several agent builders, with tools discovered at runtime | The consumer only supports OpenAPI, or the tool is a one-off |
| **OpenAPI** | The API already exists and is well described; declarative agents and many builders consume it directly | You need runtime tool discovery or a richer tool contract |
| **Power Platform connector** | The system already has a certified or custom connector, and DLP policy should govern it | The call is high volume or latency sensitive |
| **A2A** | One agent needs to delegate a task to another agent owned by a different team or platform | A plain tool call would do. Not every function needs to be an agent. |

The rule of thumb: **tools for functions, A2A for delegation.** If the thing you are calling has no
reasoning of its own, it is a tool. Expose it once, through MCP or OpenAPI, behind the gateway in
[pattern 05](patterns/05-ai-and-mcp-gateway.md).

MCP and A2A are both evolving open protocols. Support for specific protocol versions and features
differs between products. Check before committing to a design that depends on one.

---

## Deterministic workflow or LLM routing

The question is not "should we use AI" but "which decisions may the model make".

| Let the model decide | Keep it deterministic |
|---|---|
| How to phrase a summary or a draft | Whether a case is approved |
| Which of several read-only tools to call next | Whether an email is sent |
| How to extract fields from free text, then validate them | The order of mandatory steps |
| Which knowledge to retrieve | Who must approve, and separation of duties |
| Whether a request is ambiguous and needs a question | Thresholds, limits, money, compliance outcomes |

```mermaid
flowchart LR
    A["Step in the process"] --> B{"Does it have a side effect,<br/>or a compliance outcome?"}
    B -->|Yes| C["Deterministic:<br/>workflow, rule or person"]
    B -->|No| D{"Can a wrong answer be<br/>caught before it matters?"}
    D -->|Yes| E["Model may decide,<br/>with validation"]
    D -->|No| C

    style C fill:#742774,stroke:#4A184A,color:#fff
    style E fill:#0F6CBD,stroke:#0A4E8A,color:#fff
```

Generative orchestration in Copilot Studio and tool selection in Foundry agents are good at the
left-hand column. Agent Framework workflows, Copilot Studio agent flows, Power Automate, Logic Apps
and Durable Functions are the right home for the right-hand column. See
[pattern 01](patterns/01-agents-propose-code-decides.md).
