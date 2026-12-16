# Security baseline

A control baseline for agent solutions on the Microsoft stack, organised by layer, with how to
verify each control. Then a mapping to the OWASP Top 10 for LLM Applications 2025, the NIST AI Risk
Management Framework and ISO/IEC 42001.

Last reviewed: December 2026. Capabilities are named at the level of what they do. Exact settings,
tiers and availability change; check current Microsoft documentation.

> **This baseline supports compliance. It does not certify it.** Mapping a control to a framework
> shows where it helps. Whether your solution meets a framework is a judgement for your own risk,
> security and compliance owners.

---

## How to use it

Treat every row as on unless there is a written reason to turn it off. In a design review, go
through the "how to verify" column with the team. A control nobody can verify is a control nobody
has.

---

## Identity

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| No keys or connection strings in agents or config | Keys leak and cannot be tied to a caller | Managed identities, Microsoft Entra ID authentication, Key Vault for anything unavoidable | Secret scanning finds nothing; config contains endpoints only |
| Local or key-based auth disabled on Azure resources that support it | Removes the bypass around Entra ID | Resource settings to disable local auth, enforced with Azure Policy | Azure Policy compliance shows no non-compliant resources |
| One identity per agent | Trace, limit and revoke one agent alone | Microsoft Entra Agent ID, preview at the time of writing; managed identities | Inventory lists one identity per agent with a named owner |
| Least privilege, data-plane roles | An agent can reach only what its job needs | Azure RBAC data-plane roles, scoped Microsoft Graph permissions | Role assignments reviewed against the agent card |
| Conditional Access for agents and their admins | Same policy discipline as people and apps | Microsoft Entra Conditional Access, including agent-specific policy where supported | Policies listed; sign-in logs show them applied |
| Delegated or app identity chosen per call | Avoid accidental over-reach | On-behalf-of flows; app-only only where justified | Identity matrix in the solution design has no blanks |
| Owner, sponsor and access review | Orphaned agents keep their access | Entra access reviews, Agent 365 registry | Last review date recorded per agent |

## Network

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Private endpoints for data and model services | Keep traffic off the public internet | Private endpoints for Foundry, Azure AI Search, Cosmos DB, Key Vault, Storage | Public network access disabled; DNS resolves to private addresses |
| Egress control | An injected agent cannot send data anywhere | Azure Firewall or network security groups, managed network options in Foundry | Outbound only to an allow-list; denied attempts logged |
| Gateway in front of models and tools | One place for auth, quotas and logging | Azure API Management | Backends reject traffic not from the gateway |
| Environment isolation for low-code | Separate dev, test, prod and shadow | Power Platform managed environments, environment groups, IP firewall where available | Environment strategy documented; production locked down |

## Data

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Sensitivity labels respected end to end | Labelled content must not leak into weaker stores | Microsoft Purview Information Protection | Test with labelled synthetic content; confirm it is not copied out |
| DLP for agents and connectors | Stop sensitive data reaching the wrong connector or channel | Purview DLP, Power Platform DLP policies | Policies applied to the agent's environment; test blocked flows |
| DSPM for AI | See which agents touch which sensitive data | Purview Data Security Posture Management for AI | Agent appears in DSPM reports |
| Retention and deletion | Agent interactions and case data are records | Purview retention, Cosmos DB and Dataverse retention design | Retention policy covers agent interaction data |
| Data residency | Contractual and regulatory location requirements | Regional deployment choices, data zone deployments for models | Model and data regions recorded per environment |
| No copy of work data into back-end stores | Copies lose permissions and labels | Work IQ in place; see [pattern 07](patterns/07-work-context-without-copying-data.md) | Data-flow diagram shows no mail or chat export |

## Model

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Content filters on every deployment | Harmful input and output | Foundry guardrails and content filters, Azure AI Content Safety | Filter configuration recorded per deployment |
| Prompt attack detection, direct and indirect | Jailbreaks and cross-prompt injection | Prompt Shields, including document attack detection | Red team cases are detected; detections appear in traces |
| Groundedness checks | Catch answers not supported by sources | Groundedness detection, groundedness evaluators | Eval results show groundedness per release |
| Model version pinned | Silent upgrades change behaviour | Explicit model versions and upgrade policy on deployments | Deployment shows a pinned version; upgrades go through evals |

## Tools

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Read-only by default | Limits what an injected or confused agent can do | Tool design; separate tools for side effects | Tool list shows each tool as read or write |
| Approval before side effects | Sending, paying, approving need a person or a rule | Human gates in workflows, Power Automate approvals | Trace shows a gate before every write tool call |
| Allow-listed tools per agent | An agent sees only its tools | Tool configuration per agent, scoping at the gateway | Calling an unlisted tool fails at the server |
| Tool servers enforce their own authorisation | Do not trust the agent to choose correctly | Entra ID tokens validated at the gateway and server | Test with a token lacking the role; it is refused |
| MCP servers inventoried | Unknown servers are unknown risk | API Center, Agent 365 | Every MCP server in use is in the inventory |

## Output

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Schema validation on structured output | Malformed output must not drive a decision | Structured outputs plus validation in code | Invalid output goes to a person in tests |
| Citations checked against retrieval | Invented sources are removed | Code check; see [pattern 09](patterns/09-cited-or-it-didnt-happen.md) | Eval includes invented-citation cases |
| No auto-send | External communication is a side effect | Draft-only agents; a person sends | No send permission on any agent identity |
| Output encoding for downstream systems | Model output is untrusted input to the next system | Standard output encoding and validation | Tests cover script and markup in output |

## Operations

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Tracing without sensitive payloads | Debug without building a shadow data store | OpenTelemetry, Application Insights, Foundry tracing with content capture off by default | Sample traces show metadata and ids, not document text |
| Audit of agent activity | Who did what, as whom | Purview audit, Entra sign-in logs, Agent 365 | Audit search returns agent actions for a test case |
| Threat detection | Spot attacks on AI workloads | Microsoft Defender for Cloud AI threat protection | Alerts routed to the security operations team |
| Kill switch per agent | Stop one agent quickly | Disable the agent, revoke its identity, gateway block; see [agentops.md](agentops.md) | Drill run and timed |
| Red teaming before go-live | Find failure modes before users do | AI Red Teaming Agent in Foundry, preview at the time of writing; PyRIT | Report on file with findings closed or accepted |
| Incident response playbook includes agents | AI incidents are still incidents | Existing incident process with agent-specific steps | Playbook names the agent owner and steps |

## Supply chain

| Control | Why | Microsoft capability | How to verify |
|---|---|---|---|
| Pinned dependencies | Reproducible builds; no surprise upgrades | Lock files, pinned action versions | CI fails on an unpinned change |
| Dependency updates | Known vulnerabilities fixed | Dependabot | Dependabot enabled and PRs reviewed |
| Secret scanning and push protection | Stop keys reaching the repo | GitHub secret scanning, gitleaks in CI | Scans run on every push |
| Code scanning | Common vulnerabilities in tool servers and orchestrators | CodeQL | Alerts triaged |
| Model and package provenance | Models and packages from trusted sources | Foundry model catalogue, private package feeds | Sources recorded in the solution design |

---

## Mapping to OWASP Top 10 for LLM Applications 2025

| ID | Risk | Main controls in this baseline | Patterns |
|---|---|---|---|
| LLM01 | Prompt Injection | Prompt Shields, fencing, read-only readers, gates on side effects | [04](patterns/04-untrusted-content-fencing.md), [01](patterns/01-agents-propose-code-decides.md) |
| LLM02 | Sensitive Information Disclosure | Labels, DLP, DSPM for AI, permission trimming, tracing without payloads | [07](patterns/07-work-context-without-copying-data.md), [06](patterns/06-identity-per-agent.md) |
| LLM03 | Supply Chain | Pinned dependencies, Dependabot, CodeQL, trusted model sources, MCP inventory | [03](patterns/03-shared-mcp-tool-layer.md) |
| LLM04 | Data and Model Poisoning | Owned reference content only in indexes, review of indexed sources, evals for regressions | [07](patterns/07-work-context-without-copying-data.md), [08](patterns/08-eval-gated-release.md) |
| LLM05 | Improper Output Handling | Schema validation, output encoding, no auto-send | [01](patterns/01-agents-propose-code-decides.md), [09](patterns/09-cited-or-it-didnt-happen.md) |
| LLM06 | Excessive Agency | Least privilege, read-only by default, allow-listed tools, human gates | [06](patterns/06-identity-per-agent.md), [02](patterns/02-event-driven-chain-with-human-gates.md) |
| LLM07 | System Prompt Leakage | No secrets or authorisation logic in prompts; authorisation enforced in tools | [03](patterns/03-shared-mcp-tool-layer.md) |
| LLM08 | Vector and Embedding Weaknesses | Index access control, no copy of work data, per-user trimming | [07](patterns/07-work-context-without-copying-data.md) |
| LLM09 | Misinformation | Citations as a contract, groundedness checks, human review sampling | [09](patterns/09-cited-or-it-didnt-happen.md), [08](patterns/08-eval-gated-release.md) |
| LLM10 | Unbounded Consumption | Rate and token limits at the gateway, budgets, loop limits in orchestration | [05](patterns/05-ai-and-mcp-gateway.md) |

## Mapping to NIST AI RMF

The NIST AI Risk Management Framework has four functions. The Generative AI Profile adds
generative-specific guidance under the same functions.

| Function | What it means for an agent solution | Where it shows up here |
|---|---|---|
| Govern | Owners, policies, accountability, inventory of agents | Agent cards, Agent 365 registry, owner and sponsor per identity, [AgentOps maturity](agentops.md#maturity-model) |
| Map | Context, intended use, users, impacts, what must never happen | [Solution design template](../templates/solution-design.md), trust boundary diagrams, [threat model](../templates/threat-model.md) |
| Measure | Evaluate, test, monitor | [Eval-gated release](patterns/08-eval-gated-release.md), red teaming, continuous evaluation, tracing |
| Manage | Prioritise and act on risk, respond to incidents | Human gates, kill switch, incident response, [shadow mode rollout](patterns/10-shadow-mode-rollout.md) |

## A note on ISO/IEC 42001

ISO/IEC 42001 specifies requirements for an AI management system at the organisation level. It is
about how an organisation governs AI, not about one solution. The artefacts in this repo - agent
cards, threat models, eval records, incident playbooks - are the kind of evidence such a system
draws on. Using them does not make an organisation conformant, and nothing here has been assessed
against the standard.
