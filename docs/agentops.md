# AgentOps

How to run agent solutions once they exist: environments and ALM, evaluation, observability, cost,
incident response, and a maturity model to agree where a first release needs to be.

Last reviewed: December 2026. Tooling names and capabilities change; check current documentation.

---

## Environments and ALM

Agents are software. They need the same path from development to production as anything else,
plus a few things that are specific to them: prompts, model versions, knowledge and evaluation
sets are all part of the release.

```mermaid
flowchart LR
    DEV["Dev"] --> TEST["Test<br/><small>golden set must pass</small>"]
    TEST --> SHADOW["Shadow<br/><small>real traffic, hidden output</small>"]
    SHADOW --> PROD["Production"]
    PROD -.->|"failures feed golden set"| TEST

    style TEST fill:#742774,stroke:#4A184A,color:#fff
    style PROD fill:#0F6CBD,stroke:#0A4E8A,color:#fff
```

| Builder | Unit of release | Promotion | Notes |
|---|---|---|---|
| Copilot Studio | Solution containing the agent, topics, flows, connection references and environment variables | Power Platform pipelines, or a pipeline using the Power Platform CLI | Managed solutions in test and production; managed environments for governance |
| Declarative agent | App package with manifest, instructions and actions | Microsoft 365 Agents Toolkit, admin centre deployment | Keep the manifest and instructions in source control |
| Foundry Agent Service | Agent definitions, tool configuration, model deployments, infrastructure | Infrastructure as code with Bicep and azd, deployed by GitHub Actions or Azure Pipelines | One Foundry project per environment; agent definitions in source control, not only in the portal |
| Agent Framework | Container or function app, plus its infrastructure | Your normal CI/CD | Treat prompts and eval sets as code |

What goes into a release, and so into source control:

- Instructions and prompts, versioned.
- Model deployment name **and version**.
- Tool definitions and the allow-list per agent.
- Knowledge sources and index definitions, not the indexed content.
- The golden set and the thresholds that gate release.
- Content filter and guardrail configuration.

Never in source control: secrets, real case data, exported conversations.

---

## Evaluation strategy

Three loops, each catching what the others miss. See [pattern 08](patterns/08-eval-gated-release.md).

| Loop | When | What | Who acts |
|---|---|---|---|
| Offline | Every change, in CI | Golden set per agent: deterministic checks, task outcomes, model-graded quality, safety | The pipeline blocks; the team fixes |
| Online | Continuously in production | Evaluators over sampled traces: groundedness, task adherence, safety signals, cost per case | Alerts to the agent owner on a drop |
| Human | Weekly, or per volume | A sample of real cases graded by people who know the work | Findings become golden set cases |

Rules of thumb:

- Measure the guards as well as the model. A guard that never fires in production is either
  unnecessary or broken.
- Track override and edit rates at human gates. A rising override rate is an early warning; a zero
  override rate may mean rubber-stamping.
- Re-run the full golden set when the platform changes underneath you, not only when you change.

---

## Observability

| Signal | Source | Use |
|---|---|---|
| Traces of agent runs, tool calls and model calls | OpenTelemetry with the GenAI semantic conventions, exported to Application Insights | Debugging, latency, tool error rates |
| Foundry agent traces and metrics | Foundry observability | Agent-level runs, evaluations over traces |
| Agent inventory and activity | Microsoft Agent 365 | Which agents exist, who owns them, what they access |
| Copilot Studio analytics | Copilot Studio and Power Platform admin centre | Sessions, outcomes, escalations, credit consumption |
| Gateway metrics | Azure API Management to Azure Monitor | Token use by caller, throttling, backend health |
| Security signals | Microsoft Defender for Cloud, Purview audit | Attacks, sensitive data access |

The OpenTelemetry GenAI semantic conventions were still marked as in development at the time of
writing. Expect attribute names to change and pin the instrumentation version.

**Trace ids, not payloads.** Record case ids, agent names, tool names, token counts, durations,
filter and detection results. Do not record document text, mail content or full prompts by
default. If content capture is needed to debug, turn it on for a bounded time, in a non-production
environment where possible, with access and retention set to match the data.

---

## Cost management

| Cost driver | Where it appears | Control |
|---|---|---|
| Copilot Studio usage | Copilot credits, by agent and environment | Capacity planning per environment; usage reporting; chargeback by owner |
| Microsoft 365 Copilot and declarative agents | Licences, plus metered use where it applies | Licence assignment; check current metering rules for your scenario |
| Model tokens in Foundry or Azure OpenAI | Azure consumption | Token limits per caller at the gateway; budgets and alerts in Azure Cost Management |
| Tool hosting, search, storage | Azure consumption | Normal Azure cost practice; tags per agent and environment |
| Shadow mode | Model spend with no direct output | Time-boxed and budgeted in the rollout plan |

Cost per completed case is the number the business cares about. Measure it, not just total spend.

[copilot-credit-observability](https://github.com/nbackers/copilot-credit-observability) covers
Copilot Studio credit consumption and chargeback in detail.

I have deliberately not included prices, credit rates or rate limits here. They change and differ
by agreement. Use the current Microsoft pricing pages and your own agreement.

---

## Incident response for agents

An agent incident is still an incident. Use the existing process and add agent-specific steps.

| Step | Action | How |
|---|---|---|
| Contain | Stop the agent from acting | Disable the agent in its platform; block its identity at the gateway; turn off the feature flag |
| Contain | Stop the agent's identity | Disable or revoke the agent identity or managed identity role assignments |
| Contain | Stop side effects in flight | Pause the orchestrator; hold cases at the next human gate |
| Assess | Find what it did | Traces by agent and time window; Purview audit; gateway logs |
| Assess | Find what it read | Retrieval logs per run; DSPM for AI |
| Recover | Fix and prove the fix | Add the failure to the golden set; release only through the eval gate |
| Learn | Close the loop | Update the agent card, threat model and playbook |

**Practise the kill switch.** Time how long it takes to stop one agent without stopping the
others. If the answer is "we would have to redeploy", the switch does not exist yet.

---

## Maturity model

| Level | Name | Characteristics | Typical gaps |
|---|---|---|---|
| 0 | Experiment | One person, one environment, manual testing, personal credentials | No owner, no identity, no evals |
| 1 | Pilot | Named owner, separate dev and test, a small golden set run by hand, agent identity, basic tracing | Evals not in CI, no cost attribution, no kill switch drill |
| 2 | Production | ALM pipeline, eval gate in CI, tracing to Application Insights, gateway with quotas, human gates, agent card and threat model on file | Online evaluation, shadow mode, red teaming as routine |
| 3 | Operated | Continuous evaluation, human review sampling, cost per case tracked, red teaming before each major release, kill switch drilled | Reuse across teams, central registry |
| 4 | Managed platform | Shared tool layer and gateway, agent registry, standard templates, chargeback, policy enforced by platform rather than by review | Keeping pace with platform change |

Agree in the design session which level the first production release must reach. For anything
with side effects outside the organisation, level 2 is the minimum.
