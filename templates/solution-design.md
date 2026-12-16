# Solution design: [solution name]

> Template. Replace everything in square brackets. Delete guidance blockquotes when done. Keep it
> short where the answer is short. A one-page design that is complete beats a twenty-page design
> that is not.
>
> Last reviewed: December 2026.

| | |
|---|---|
| Version | [0.1] |
| Date | [YYYY-MM-DD] |
| Business owner | [role] |
| Technical owner | [role] |
| Risk owner | [role] |
| Status | [Draft / In review / Agreed] |

---

## 1. Business outcome and measures

> What changes for the business if this works? Measures must exist today, or the first job is to
> start recording them.

| Outcome | Measure | Today | Target | How measured |
|---|---|---|---|---|
| [Supplier onboarding takes less time] | [Median days from request to approval] | [value] | [value] | [source] |
| [Fewer incomplete requests] | [% returned for more information] | [value] | [value] | [source] |

**What must never happen:**

- [For example: a supplier is approved without a sanctions check]
- [For example: an email is sent to a supplier without a person reviewing it]

## 2. Users and channels

| User | Job to be done | Where they work | How often |
|---|---|---|---|
| [Buyer] | [Raise and track onboarding requests] | [Teams, Microsoft 365 Copilot] | [Weekly] |
| [Approver] | [Approve or reject with evidence] | [Teams] | [Daily] |

## 3. Agent inventory

> One row per agent. Write an [agent card](agent-card.md) for each. If you cannot name the owner,
> the agent is not ready to design.

| Agent | Purpose | Builder | Owner | Autonomy level | Agent card |
|---|---|---|---|---|---|
| [Intake] | [Structure the request] | [Foundry Agent Service] | [role] | [Proposes only] | [link] |

Builder choice rationale: [one paragraph, referencing the decision framework criteria].

## 4. Tools and data

| Tool or data source | System owner | Read or write | Protocol | Through gateway | Data classification |
|---|---|---|---|---|---|
| [lookup_company_register] | [team] | [Read] | [MCP] | [Yes] | [Public] |
| [Work IQ] | [Microsoft 365] | [Read, as user] | [Platform] | [n/a] | [Confidential, label-aware] |

Data that must not be copied: [list].

## 5. Identity matrix

> One row per hop. No blanks. "Shared service account" is not an answer.

| From | To | Identity | Delegated or app | Permission | Revocable alone |
|---|---|---|---|---|---|
| [Orchestrator] | [Cosmos DB] | [Managed identity] | [App] | [Data role, one database] | [Yes] |

## 6. Controls

> Go through the [security baseline](../docs/security-baseline.md). List exceptions here, with a
> reason and an owner. Anything not listed is assumed on.

| Baseline control | Exception | Reason | Compensating control | Owner | Review date |
|---|---|---|---|---|---|
| [Private endpoints] | [Not in pilot] | [Pilot uses synthetic data] | [Public access limited by IP] | [role] | [date] |

Threat model: [link to completed [threat model](threat-model.md)].

## 7. Evaluations and success criteria

| Agent | Golden set size | Key checks | Release threshold | Online evaluation | Human review sample |
|---|---|---|---|---|---|
| [Risk analyst] | [40 cases] | [Citations valid, risk band correct] | [All deterministic checks pass, 90% band agreement] | [Groundedness on sampled traces] | [10 cases a week] |

Thresholds in this table are examples. Agree real ones with the business owner.

## 8. Rollout plan

| Stage | Scope | Entry criteria | Exit criteria | Date |
|---|---|---|---|---|
| Shadow | [All new requests] | [Eval gate passing] | [Agreement level met for 4 weeks] | [date] |
| Assist | [One buying team] | [Shadow exit met] | [Positive feedback, overrides understood] | [date] |

See [shadow mode rollout](../docs/patterns/10-shadow-mode-rollout.md).

AgentOps maturity required for first production release: [Level 2].

## 9. Costs

> Do not paste prices from memory. Use current pricing and your agreement.

| Cost driver | Estimate basis | Monthly estimate | Owner | Attribution |
|---|---|---|---|---|
| [Copilot credits] | [Cases per month x expected actions per case] | [value] | [role] | [Environment] |
| [Model tokens] | [Cases x tokens per case] | [value] | [role] | [Gateway metrics by agent] |

Cost per completed case: [value and how calculated].

## 10. Risks

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| [Approvers rubber-stamp] | [Medium] | [High] | [Minimal card, sampled review, override tracking] | [role] |

## 11. Open questions

| Question | Who answers | By when | Answer |
|---|---|---|---|
| [Is the company register API licensed for automated lookups?] | [role] | [date] | |

## 12. Decisions

| Date | Decision | Alternatives considered | Decided by |
|---|---|---|---|
| [date] | [Foundry Agent Service for back-end agents] | [Copilot Studio only, Agent Framework on Container Apps] | [role] |
