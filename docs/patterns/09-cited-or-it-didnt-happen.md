# 09 - Cited or it didn't happen

Last reviewed: December 2026.

## Problem

An agent says "Fabrikam was flagged in a 2024 audit" or "policy requires two approvers for this
category". It sounds right. There is no way to check it without redoing the work, so people either
trust it blindly or ignore it. Both are bad.

## Forces

- Models produce fluent text whether or not a source supports it.
- A prompt that asks for citations gets citations, including invented ones.
- Reviewers have little time. They need to check a claim in one click, not one search.
- Some answers are summaries across many sources, which makes one-to-one citation harder.

## Solution

Treat citations as a **contract enforced in code**. Every factual claim in a structured output
carries a reference to something that was actually retrieved in this run. Code checks each
reference against the retrieval log. Claims with no valid reference are removed or the output is
rejected, and either way it is visible.

```mermaid
flowchart LR
    R["Retrieval and tool calls"] --> LOG[("Retrieved sources<br/><small>ids for this run</small>")]
    R --> A["Agent"]
    A --> O["Output<br/><small>claims, each with source ids</small>"]
    O --> C{"Every source id<br/>in this run's log?"}
    LOG --> C
    C -->|Yes| OK["Pass, with links<br/>for the reviewer"]
    C -->|No| X["Remove claim or reject,<br/>and record why"]

    style C fill:#742774,stroke:#4A184A,color:#fff
    style X fill:#D93F0B,stroke:#9E2E08,color:#fff
```

Contract rules:

- **Claim-level, not answer-level.** A list of sources at the bottom is not a citation.
- **Ids, not free text.** The model returns the id of a retrieved chunk, policy or tool result.
  Code turns the id into a link.
- **The log is the authority.** An id the model produces that is not in this run's retrieval log is
  invented, whatever it looks like.
- **Policies are allow-listed.** A Risk analyst may cite only policy ids that exist in the policy
  index.
- **"Not found" is an answer.** If nothing supports a claim, the agent says so. That is more useful
  than a guess.

## Microsoft implementation options

| Concern | Options |
|---|---|
| Retrieval with references | Azure AI Search and Foundry IQ knowledge bases return document and chunk references; Microsoft 365 Copilot and Work IQ return citations to the source items |
| Structured output | Structured outputs in Foundry Agent Service; typed outputs in Agent Framework |
| Enforcement | A validation step in the orchestrator, an Agent Framework workflow step, or an Azure Function |
| Measurement | Groundedness evaluators in Foundry; groundedness detection in Azure AI Content Safety |

## Trade-offs

- Stricter outputs mean more "not found" answers at first. People prefer that to confident errors
  once they have seen one.
- Claim-level citation needs a structured output. Free-form chat answers are harder to enforce.
- A valid citation does not prove the claim is a correct reading of the source. Groundedness
  evaluation and human review sampling cover that gap.

## Used in

- [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) - the guard
  library requires citations on every claim in a brief.
- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - the Risk
  analyst is grounded in Contoso policies through Azure AI Search.
- [frontline-safety-copilot](https://github.com/nbackers/frontline-safety-copilot) - procedure ids
  the model invents are removed in code against an allow-list.
