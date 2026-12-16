# 10 - Shadow mode rollout

Last reviewed: December 2026.

## Problem

The agent passed its evals. The business owner is nervous, and they are right to be: a golden set
of fifty cases is not the variety of real work. Going straight from test to replacing a step in a
live process means the first real failures land on real suppliers.

## Forces

- Offline evals cannot cover everything real traffic contains.
- The people currently doing the work are the best judges of whether the agent is right.
- Running two processes in parallel costs time and money.
- A rollout with no exit criteria never finishes.

## Solution

Run the agent **alongside** the existing process before running it **instead of** any part of it.
The agent receives real cases and produces its proposals, but nothing it produces reaches a
supplier or changes a decision. People keep doing the work. Compare the two, and move to the next
stage only when agreed criteria are met.

```mermaid
flowchart LR
    S0["Stage 0<br/><b>Shadow</b><br/><small>agent runs, output hidden</small>"] --> S1["Stage 1<br/><b>Assist</b><br/><small>output shown to the person</small>"]
    S1 --> S2["Stage 2<br/><b>Draft</b><br/><small>person edits and approves</small>"]
    S2 --> S3["Stage 3<br/><b>Approve by exception</b><br/><small>low-risk cases, sampled review</small>"]

    S0 -.->|"criteria not met"| S0
    S1 -.->|"regression"| S0
    S2 -.->|"regression"| S1
    S3 -.->|"regression"| S2

    style S0 fill:#605E5C,stroke:#3B3A39,color:#fff
    style S3 fill:#0F6CBD,stroke:#0A4E8A,color:#fff
```

| Stage | What the agent does | What people do | Move on when |
|---|---|---|---|
| Shadow | Processes real cases. Output stored, not shown. | The work, as today | Agreement with people's outcomes above an agreed level, no safety failures |
| Assist | Output shown to the person doing the work | The work, with the agent's view alongside | People report it helps, override rate is understood |
| Draft | Prepares the proposal or communication | Edit, approve or reject every one | Edit rate falls, no serious errors in sampled review |
| Approve by exception | Handles defined low-risk cases end to end, up to a human gate for side effects | Review a sample and all exceptions | Agreed by the business owner and risk owner, written down |

Some steps should never reach stage 3. In the worked example, the agent never sends supplier
communications and never approves a supplier, at any stage.

## Microsoft implementation options

- **Feature flags** in the orchestrator or Azure App Configuration to switch stages per agent and
  per case type.
- **Separate Foundry projects or Power Platform environments** for shadow traffic, so shadow output
  cannot reach production channels.
- **Tracing in Application Insights** and Foundry observability to compare agent proposals with the
  recorded human outcome.
- **Dataverse or Cosmos DB** to store shadow proposals next to the real decision for comparison.
- **Continuous evaluation** to keep scoring after each stage change. See
  [pattern 08](08-eval-gated-release.md).

## Trade-offs

- Shadow mode costs model spend with no direct benefit. Budget for it and time-box it.
- Comparison needs a recorded human outcome. If the current process does not record one, that is
  the first thing to fix.
- People in the assist stage can anchor on the agent's view. Measure override rates and sample for
  rubber-stamping.
- Data used in shadow mode is real. It needs the same controls as production.

## Used in

- Not implemented in the sibling repos. This is design guidance for taking
  [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) or
  [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) from a
  reference to a live process.
