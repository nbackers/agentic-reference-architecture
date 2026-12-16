# 02 - Event-driven chain with human gates

Last reviewed: December 2026.

## Problem

An end-to-end process takes days, not seconds. It waits for a register lookup, a risk review and a
person's approval. A single long-running agent conversation cannot hold that state reliably, cannot
be resumed after a failure, and gives nobody a clear view of where a case is.

## Forces

- Each step has different latency, from milliseconds to days.
- People must approve at specific points, and they will not all be online at once.
- Steps fail and need retrying without repeating side effects.
- Auditors want to know who did what, when, and on what evidence.
- Chat history is not a system of record.

## Solution

Hold the case as **durable state** outside any agent. Each step reads the case, does one job, writes
the result, and emits an event. The orchestrator moves the case between named states. Human gates
are states like any other: the case waits there until a person acts, and the approval is an event.

```mermaid
stateDiagram-v2
    [*] --> Requested
    Requested --> Intake: request received
    Intake --> Research: fields valid
    Intake --> NeedsInfo: fields missing
    NeedsInfo --> Intake: requester replies
    Research --> RiskReview: lookups complete
    RiskReview --> AwaitingApproval: proposal recorded
    AwaitingApproval --> Approved: approver accepts
    AwaitingApproval --> Rejected: approver rejects
    Approved --> DraftingComms: approval recorded
    DraftingComms --> AwaitingSend: draft ready
    AwaitingSend --> Completed: person sends
    Rejected --> [*]
    Completed --> [*]
```

Rules that make this work:

- **Idempotent steps.** Every step can be run twice without doing anything twice. Use the case id
  and step name as the idempotency key.
- **Gates carry a link, not evidence.** The approval card points to the case. It does not copy the
  evidence into a chat message where it outlives its permissions.
- **Separation of duties in code.** The approver cannot be the requester. Check it when the
  approval event arrives, not only when the card is sent.
- **Timeouts are states.** A case that waits too long goes somewhere visible, not nowhere.

## Microsoft implementation options

| Concern | Options |
|---|---|
| Case state | Cosmos DB, Dataverse, Azure SQL |
| Events | Azure Service Bus, Event Grid, Dataverse events, Cosmos DB change feed |
| Orchestration | Agent Framework workflows, Durable Functions, Logic Apps, Power Automate, Copilot Studio agent flows |
| Human gates | Teams adaptive cards through Power Automate approvals, a Power Apps review screen, a step in an Agent Framework workflow that waits for external input |

## Trade-offs

- More moving parts than a single agent, and more to monitor.
- State machines need care when the process changes. Version the states and migrate open cases.
- Approvals in Teams are convenient and easy to rubber-stamp. Show the minimum a person needs to
  decide, with a link to the rest, and sample approvals for review.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - case
  state in Cosmos DB, a deterministic state machine and a human approval gate.
- [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) - Teams
  adaptive card approvals through Power Automate, Dataverse case records, separation of duties and
  an approval card that never carries evidence.
