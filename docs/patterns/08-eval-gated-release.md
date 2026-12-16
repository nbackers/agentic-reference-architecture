# 08 - Eval-gated release

Last reviewed: December 2026.

## Problem

Someone changes a prompt, swaps a model version or adds a tool. It looks better in three manual
tests. It ships. A week later the Risk analyst has stopped citing policies in a fifth of cases, and
nobody noticed because nobody was measuring.

## Forces

- Agent behaviour changes with prompts, models, tools, knowledge and platform updates, some of which
  you do not control.
- Manual testing does not scale and is biased towards the cases the tester thought of.
- Automated evaluators, including model-graded ones, are imperfect.
- A gate that blocks every release gets bypassed. A gate that blocks nothing is theatre.

## Solution

Keep a **golden set** per agent: inputs, the expected properties of a good answer, and the things
that must never appear. Run it in CI on every change. Release only when agreed thresholds are met.
Keep evaluating in production, on sampled real traffic, with people reviewing a share of it.

```mermaid
flowchart LR
    CH["Change<br/><small>prompt, model, tool, knowledge</small>"] --> CI["CI pipeline"]
    CI --> GS["Golden set<br/><small>per agent</small>"]
    GS --> EV["Evaluators<br/><small>code checks and model-graded</small>"]
    EV --> TH{"Thresholds met?"}
    TH -->|No| BLK["Block release"]
    TH -->|Yes| SH["Shadow or canary"]
    SH --> PR["Production"]
    PR --> CE["Continuous evaluation<br/><small>sampled traffic</small>"]
    CE --> HR["Human review sample"]
    HR -->|"new failure cases"| GS

    style TH fill:#742774,stroke:#4A184A,color:#fff
    style BLK fill:#D93F0B,stroke:#9E2E08,color:#fff
```

What to measure, in order of importance:

1. **Deterministic checks first.** Schema valid, citations present and real, no forbidden phrases,
   correct tool called, no side-effecting tool called. These are cheap, exact and never flaky.
2. **Task outcomes.** Did the Intake agent extract the right fields? Did the Risk analyst reach the
   expected risk band for a known case?
3. **Model-graded quality.** Groundedness, relevance, coherence, intent resolution, tool call
   accuracy. Useful for trends, not exact enough to be the only gate.
4. **Safety.** Harmful content, protected material, jailbreak and indirect attack resistance.
5. **Cost and latency.** Tokens and time per case, against a budget.

Golden set rules:

- Start with 20 to 50 cases per agent, written with the business owner. Grow it from production
  failures.
- Include cases that should be refused or escalated, not only cases with a good answer.
- Version the set with the code. A change to the set is a reviewed change.
- Never put real customer data in it. Use synthetic cases that preserve the shape.

## Microsoft implementation options

| Concern | Options |
|---|---|
| Offline evaluation | Foundry evaluations and the Azure AI Evaluation SDK, with built-in quality, agent and safety evaluators plus custom ones |
| CI gate | GitHub Actions or Azure Pipelines running the evaluation and failing below threshold |
| Copilot Studio | Built-in agent testing and evaluation capabilities; check current status and what can be automated |
| Online evaluation | Continuous evaluation in Foundry over traced production traffic, where available; scheduled runs against sampled logs otherwise |
| Safety testing | AI Red Teaming Agent in Foundry, preview at the time of writing; PyRIT for scripted attacks |
| Review | A sampling queue in Dataverse or a simple review app for people to grade answers |

## Trade-offs

- Golden sets cost time to write and maintain. That time is the specification, written down.
- Model-graded scores move when the grader model changes. Pin the grader and track it.
- Thresholds set too tight stop all releases. Start loose, tighten as the set matures.
- Evals check what you thought of. Production review finds what you did not.

## Used in

- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - evals
  run as a CI gate, with an offline mode so the pipeline runs without live services.
- [frontline-safety-copilot](https://github.com/nbackers/frontline-safety-copilot) - deterministic
  guards with scenario tests in CI; the model itself is not accuracy tested there, and it says so.
