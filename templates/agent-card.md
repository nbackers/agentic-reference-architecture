# Agent card: [agent name]

> Template. One card per agent. Keep it with the agent's source and update it in the same change
> as the agent. If a field cannot be filled in, that is a finding.
>
> Last reviewed: December 2026.

| | |
|---|---|
| Agent | [Risk analyst] |
| Solution | [Contoso supplier onboarding] |
| Version | [1.0] |
| Last updated | [YYYY-MM-DD] |
| Builder | [Foundry Agent Service / Copilot Studio / declarative agent / Agent Framework] |
| Environment | [Dev / Test / Shadow / Prod] |

## Purpose

[One or two sentences. What job does this agent do, and for whom?]

**Out of scope:** [what this agent must not be used for].

## Owner

| Role | Name or team |
|---|---|
| Business owner | [role] |
| Technical owner | [team] |
| Sponsor for the agent identity | [role] |
| On-call or escalation | [team] |

## Identity

| Item | Value |
|---|---|
| Identity type | [Entra Agent ID / managed identity / user delegated] |
| Acts as | [Itself / on behalf of the user] |
| Conditional Access | [Policy names or "platform default"] |
| Last access review | [date] |

## Tools

| Tool | Read or write | Through gateway | Approval needed | Notes |
|---|---|---|---|---|
| [Azure AI Search: policies index] | [Read] | [n/a] | [No] | |
| [screen_sanctions] | [Read] | [Yes] | [No] | |

The agent cannot call any tool not on this list. [How that is enforced.]

## Data access

| Data | Classification | Access path | Copied or stored by the agent? |
|---|---|---|---|
| [Contoso procurement policies] | [Internal] | [Azure AI Search index] | [No] |
| [Register results] | [Public, untrusted] | [MCP tool result] | [Stored in case as structured fields] |

Untrusted inputs: [list, and how they are fenced].

## Autonomy level

Pick one.

- [ ] **Answers only.** Responds to a person; no tools with side effects.
- [ ] **Proposes.** Produces a structured proposal that code or a person decides on.
- [ ] **Acts with approval.** Can trigger a side effect after a human gate.
- [ ] **Acts by exception.** Can act on defined low-risk cases; a person reviews a sample.

## Human gates

| Gate | Who | What they see | What they decide |
|---|---|---|---|
| [Approval] | [Approver, not the requester] | [Case link and risk summary] | [Approve or reject] |

## Output contract

[Schema name or link. Required fields. Citation requirements. Phrases that must never appear.]

## Evals

| Item | Value |
|---|---|
| Golden set | [path, number of cases] |
| Release threshold | [thresholds] |
| Last offline result | [date, result] |
| Online evaluation | [what, how often] |
| Human review sample | [size, cadence] |
| Last red team | [date, report link] |

## Kill switch

| Action | How | Who can do it | Last drilled |
|---|---|---|---|
| Disable the agent | [Feature flag, platform toggle] | [role] | [date] |
| Revoke its identity | [Disable agent identity, remove role assignments] | [role] | [date] |
| Block at the gateway | [Subscription or product disabled] | [role] | [date] |

Effect on other agents when this one is disabled: [none / describe].

## Known limitations

- [For example: not evaluated on suppliers outside the Contoso operating regions]
