# 07 - Work context without copying data

Last reviewed: December 2026.

## Problem

A team wants their agent to know "have we worked with Fabrikam before?". The obvious build is to
export mailboxes, Teams chats and SharePoint files into a new vector index. That index now holds
some of the most sensitive data in the organisation, without the permissions, sensitivity labels,
retention or audit of the originals. And it starts going stale the moment it is built.

## Forces

- The most useful context for knowledge work is in mail, meetings, chats, files and the people
  graph.
- That data is permission-trimmed per user, carries sensitivity labels, and is subject to
  retention and legal hold.
- A copy breaks all of that unless someone rebuilds it, and nobody rebuilds it well.
- Business data such as supplier master records lives elsewhere and has its own access model.

## Solution

**Read work context in place, as the user, through Work IQ.** Use the Microsoft 365 agent surfaces
that already have it, and pass only the minimum needed onwards. Keep business data in its own
platform and read it through its own semantic layer. Index into a new store only content the
organisation owns as reference material, such as policies.

```mermaid
flowchart LR
    U["Buyer"] --> DA["Declarative agent or<br/>Copilot Studio agent"]
    DA --> WIQ["Work IQ<br/><small>mail, meetings, chats, files, people</small>"]
    WIQ --> TRIM["Permission trimming<br/>and sensitivity labels"]
    TRIM --> ANS["Cited brief<br/><small>for this buyer only</small>"]

    DA --> FIQ["Fabric IQ<br/><small>supplier spend, master data</small>"]
    OR["Back-end agents"] --> KB["Foundry IQ knowledge base<br/><small>Contoso policies on Azure AI Search</small>"]

    ANS -->|"case link and summary fields only"| CASE[("Case record")]

    style WIQ fill:#0F6CBD,stroke:#0A4E8A,color:#fff
    style TRIM fill:#742774,stroke:#4A184A,color:#fff
```

| Context | Where it lives | How the agent reads it |
|---|---|---|
| Work data: mail, meetings, chats, files, people | Microsoft 365 | Work IQ, in the user's context |
| Business data: spend, master records, contracts metadata | OneLake, semantic models, line-of-business systems | Fabric IQ, or tools over the system's API |
| Reference knowledge: policies, procedures | SharePoint or a document store | Foundry IQ knowledge base on Azure AI Search, or Microsoft 365 knowledge sources |
| Case state | Dataverse or Cosmos DB | The orchestrator, under its own identity |

Rules:

- **Do not move work data into back-end stores.** If a back-end agent needs a fact from mail, a
  person confirms it into a case field, or the brief is summarised into a field with a citation.
- **Respect labels downstream.** Content labelled confidential should not be copied into a less
  protected place. Use Purview DLP and labels to enforce it, not only good intentions.
- **Cite the source.** A brief that says "Contoso worked with Fabrikam in 2024" links to the thread
  or file. See [pattern 09](09-cited-or-it-didnt-happen.md).
- **No judgements about people.** "Who knows them" returns people and the evidence of contact, not
  an assessment of anyone.

## Microsoft implementation options

- **Work IQ** for permission-trimmed intelligence over Microsoft 365 work data, used by Microsoft 365
  Copilot and declarative agents, and available to other agents through supported integrations.
  Check the current integration options for Copilot Studio and pro-code agents.
- **Fabric IQ** for business data in OneLake and semantic models.
- **Foundry IQ** for knowledge bases built on Azure AI Search.
- **Microsoft Purview** for sensitivity labels, DLP, DSPM for AI and audit of agent interactions.

Work IQ, Fabric IQ and Foundry IQ were announced together and some capabilities were in preview at
the time of writing. Check current status.

## Trade-offs

- Less control over retrieval quality than a custom index. You cannot tune what you do not own.
- Answers differ by user, by design. Testing needs representative test users, not one service
  account.
- Some back-end processes genuinely need a fact from work data. Make that hand-off explicit and
  human-confirmed rather than automatic.

## Used in

- [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) - the
  Supplier Relationship Advisor declarative agent and a Copilot Studio agent use Work IQ for
  "have we worked with them before, who knows them, brief me", with a privacy filter and no
  judgements about people.
- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - Contoso
  policies, which Contoso owns as reference content, are indexed in Azure AI Search for the Risk
  analyst.
