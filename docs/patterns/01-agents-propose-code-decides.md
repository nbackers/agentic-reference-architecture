# 01 - Agents propose, code decides

Last reviewed: December 2026.

## Problem

A model is asked to decide whether a supplier is approved, whether an email is sent, or which state
a case moves to next. It usually gets it right. When it gets it wrong, nobody can say why, the same
input can give a different answer tomorrow, and a sentence hidden in a supplier's document can
change the outcome.

## Forces

- Models are good at reading messy input and proposing a structured answer.
- Models are not repeatable, not explainable in the way an auditor expects, and can be steered by
  the content they read.
- Business owners want the speed of the model and the predictability of a rule.
- Regulated decisions need a reason that can be written down and replayed.

## Solution

Split every step into a **proposal** and a **decision**. The model writes a proposal in a fixed
schema. Code validates it, applies ordered rules, and records the decision and the reason. The model
never calls a tool with a side effect, and never moves the case to its next state.

```mermaid
flowchart LR
    IN["Input<br/><small>request, documents, tool results</small>"] --> AG["Agent<br/><small>writes a proposal</small>"]
    AG --> P["Proposal<br/><small>fixed JSON schema</small>"]
    P --> V{"Schema valid?"}
    V -->|No| H["Escalate to a person"]
    V -->|Yes| R["Ordered rules in code"]
    R --> D["Decision and reason<br/><small>recorded</small>"]
    D --> S["Next state or<br/>human gate"]

    style AG fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style R fill:#742774,stroke:#4A184A,color:#fff
    style H fill:#D93F0B,stroke:#9E2E08,color:#fff
```

What goes in the proposal is evidence and a recommendation, never an action. For example, the Risk
analyst proposes `risk_level`, `reasons` and `cited_policies`. The orchestrator decides that any
`high` risk, any sanctions match, or any missing citation sends the case to a person.

## Microsoft implementation options

| Layer | Options |
|---|---|
| Structured proposal | Structured outputs in Foundry Agent Service and Azure OpenAI models; typed outputs in Microsoft Agent Framework; generative answers with variable capture in Copilot Studio |
| Rules and state | Agent Framework workflows, Durable Functions, Logic Apps, Copilot Studio agent flows, Power Automate conditions, plain code |
| Decision record | Cosmos DB, Dataverse, Azure SQL, with the proposal and rule version stored alongside |

## Trade-offs

- More code to write and maintain than a single prompt that "just decides".
- Rules need an owner. When policy changes, someone has to change the rule, not the prompt.
- More cases reach a person at first. That is the point, and it falls as rules are tuned against
  real proposals.
- The model's reasoning is still useful context for the person. Keep it, but label it as the
  model's.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - the
  orchestrator is a deterministic state machine. Agents return proposals; code moves the case.
- [frontline-safety-copilot](https://github.com/nbackers/frontline-safety-copilot) - the workflow
  branch is chosen by ordered rules in code, not by the model.
