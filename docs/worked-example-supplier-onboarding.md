# Worked example: Contoso supplier onboarding

An end-to-end walkthrough of the design, across Microsoft 365 and Azure: who does what, whose
identity is used at each hop, what is decided by code and what by a model, and what happens when
things fail.

Last reviewed: December 2026.

The two sibling repos implement the halves:

- [workiq-supplier-onboarding](https://github.com/nbackers/workiq-supplier-onboarding) - the
  Microsoft 365 side: the Supplier Relationship Advisor declarative agent, a Copilot Studio agent,
  Work IQ, Teams approvals through Power Automate, Dataverse case records.
- [foundry-supplier-onboarding](https://github.com/nbackers/foundry-supplier-onboarding) - the Azure
  side: a deterministic Python orchestrator, four Foundry prompt agents, a read-only MCP tool server
  behind Azure API Management, Cosmos DB case state.

Each runs on its own. **The bridge between them - a Dataverse case event starting the Foundry
orchestrator, and status flowing back - is described here as a design.** It is not implemented in
either repo.

---

## The scenario

A buyer at Contoso wants to onboard Fabrikam as a packaging supplier. Before raising the request,
the buyer wants to know whether Contoso has worked with Fabrikam before and who knows them. Once
raised, the request needs company register and sanctions checks, a risk assessment against Contoso
procurement policy, approval by someone other than the buyer, and a welcome email to Fabrikam that
a person sends.

All names are fictional.

---

## Sequence

```mermaid
sequenceDiagram
    autonumber
    actor B as Buyer
    participant M as Teams or Microsoft 365 Copilot
    participant CS as Advisor agent
    participant WIQ as Work IQ
    participant DV as Dataverse
    participant PA as Power Automate
    participant OR as Foundry orchestrator
    participant AG as Foundry agents
    participant GW as API Management
    participant MCP as MCP tool server
    participant AIS as Azure AI Search
    participant DB as Cosmos DB
    actor AP as Approver

    B->>M: Have we worked with Fabrikam before?
    M->>CS: Question, in the buyer's context
    CS->>WIQ: Brief me on Fabrikam
    WIQ-->>CS: Permission-trimmed results with sources
    CS-->>B: Cited brief and who knows them
    B->>CS: Start onboarding
    CS->>DV: Create case with summary fields and links only
    DV-)OR: Case created event
    OR->>DB: Case state Requested
    OR->>AG: Intake agent extracts fields
    AG-->>OR: Proposal, schema validated in code
    OR->>AG: Research agent
    AG->>GW: lookup_company_register and get_supplier_history
    GW->>MCP: Token validated, rate limited
    MCP-->>AG: Structured results, marked as data
    AG->>GW: screen_sanctions
    GW->>MCP: Token validated, rate limited
    MCP-->>AG: Screening result
    AG-->>OR: Research proposal with sources
    OR->>AG: Risk analyst agent
    AG->>AIS: Retrieve Contoso policies
    AIS-->>AG: Policy passages with ids
    AG-->>OR: Risk proposal with policy citations
    OR->>OR: Rules check citations and choose the gate
    OR->>DB: Case state AwaitingApproval
    OR-)DV: Status update
    DV-)PA: Approval needed
    PA->>AP: Adaptive card in Teams with a case link
    AP->>PA: Approve
    PA->>DV: Record approval, check approver is not requester
    DV-)OR: Approval event
    OR->>AG: Liaison agent drafts welcome email
    AG-->>OR: Draft
    OR->>DV: Attach draft to case
    DV-)B: Draft ready for review
    Note over B: Buyer reviews and sends from Outlook.<br/>No agent can send.
```

---

## Data flow and trust boundaries

```mermaid
flowchart LR
    subgraph EXT["External - untrusted"]
        direction TB
        REG["Company register"]
        SAN["Sanctions list source"]
        DOC["Supplier documents<br/>and email"]
    end

    subgraph M365["Microsoft 365 tenant"]
        direction TB
        USR["Buyer and approver"]
        DA["Microsoft 365 Copilot<br/>and declarative agent"]
        WIQ["Work IQ"]
        PV["Microsoft Purview<br/><small>labels, DLP, audit</small>"]
    end

    subgraph PP["Power Platform managed environment"]
        direction TB
        CSA["Copilot Studio agent"]
        PAF["Power Automate approvals"]
        DVC[("Dataverse case")]
    end

    subgraph AZ["Azure subscription - private network"]
        direction TB
        APIM["API Management<br/><small>AI and MCP gateway</small>"]
        ORC["Orchestrator<br/><small>state machine</small>"]
        FA["Foundry agents"]
        MCPS["MCP tool server"]
        SRCH["Azure AI Search<br/><small>Contoso policies</small>"]
        COS[("Cosmos DB")]
        KV["Key Vault"]
        AI["Application Insights"]
    end

    USR --> DA
    USR --> CSA
    DA --> WIQ
    CSA --> WIQ
    CSA -->|"summary fields and links"| DVC
    DVC -->|"case event"| ORC
    ORC --> FA
    FA --> APIM
    APIM --> MCPS
    MCPS -->|"read-only calls"| REG
    MCPS -->|"read-only calls"| SAN
    FA --> SRCH
    ORC --> COS
    ORC -->|"status"| DVC
    DVC --> PAF
    PAF --> USR
    DOC -.->|"untrusted content,<br/>fenced"| FA
    ORC -.-> AI
    ORC -.-> KV
    PV -.-|"governs"| DA

    style EXT fill:#A4262C,stroke:#6E1A1E,color:#fff
    style APIM fill:#742774,stroke:#4A184A,color:#fff
    style ORC fill:#742774,stroke:#4A184A,color:#fff
```

Three boundaries matter most:

1. **External to Azure.** Register and sanctions results and any supplier document are untrusted.
   They enter only through the MCP server or as fenced content, and only read-only agents see them.
   See [pattern 04](patterns/04-untrusted-content-fencing.md).
2. **Microsoft 365 to Azure.** Work data does not cross. Only case summary fields and links do,
   which a person has seen. See [pattern 07](patterns/07-work-context-without-copying-data.md).
3. **Azure to the outside world.** Nothing leaves automatically. The welcome email is sent by a
   person.

---

## Identity at each hop

| Hop | Identity | Permission | Notes |
|---|---|---|---|
| Buyer to declarative agent or Copilot Studio agent | Buyer, signed in | Normal Microsoft 365 access | Conditional Access applies as usual |
| Agent to Work IQ | Buyer, delegated | What the buyer can already see | Results permission-trimmed and label-aware |
| Copilot Studio agent to Dataverse | Agent's connection, scoped | Create and update case rows only | Connection reference per environment |
| Dataverse event to orchestrator | Integration identity | Send to one queue or endpoint | Part of the bridge design, not implemented |
| Orchestrator to Cosmos DB | Orchestrator managed identity | Data-plane role on one database | Local auth disabled |
| Orchestrator to Foundry agents | Orchestrator managed identity | Invoke agents in one project | One Foundry project per environment |
| Foundry agents to API Management | Agent identity | Token for the tool gateway, specific tools | Agent identity support varies; check current state |
| API Management to MCP server | Gateway managed identity | Call the backend | Backend accepts only gateway traffic |
| MCP server to register and sanctions sources | Server's own credentials, in Key Vault | Read-only access | Fictional sources in the sibling repo |
| Risk analyst to Azure AI Search | Agent or project managed identity | Read one index | Index holds Contoso-owned policy content only |
| Power Automate to approver | Flow connection | Post adaptive card | Card carries a link, never evidence |
| Approver's response to Dataverse | Approver, signed in | Update approval on one case | Separation of duties checked in code |
| Liaison draft to the supplier | Buyer, in Outlook | Buyer's own mailbox | No agent has send permission |

---

## Deterministic or model-driven

| Step | Who decides | Why |
|---|---|---|
| Brief on Fabrikam | Model, over Work IQ results, with citations required | Summarising is what models are good at |
| Who knows Fabrikam | Work IQ results, filtered by a privacy rule in code | People data needs a rule, not a judgement |
| Extracting request fields | Model proposes, schema validates | Free text in, structured fields out |
| Which state comes next | Code | A process, not a judgement |
| Which lookups to run | Code, fixed for every case | Every supplier gets the same checks |
| Interpreting register and history results | Model proposes | Messy results, needs reading |
| Sanctions outcome | Tool result plus a rule; any possible match goes to a person | Never left to model interpretation |
| Risk level | Model proposes with policy citations; code applies thresholds | Explainable outcome with a stated rule |
| Whether approval is needed and by whom | Code | Separation of duties is a rule |
| Approval | A person | Accountability |
| Welcome email text | Model drafts | Drafting is low risk when a person sends |
| Sending | A person | External side effect |

---

## Failure modes

| Failure | What happens | Where it is handled |
|---|---|---|
| Work IQ finds nothing about Fabrikam | The brief says nothing was found. No guessing. | Advisor agent, citations-required guard |
| Brief contains a claim with no source | Claim removed before it is shown | Guard library in workiq-supplier-onboarding |
| Intake output fails schema validation | Case goes to NeedsInfo, buyer asked to clarify | Orchestrator |
| Company register lookup times out | Retried with the same idempotency key, then case held and flagged | Orchestrator, gateway retry policy |
| Possible sanctions match | Case goes straight to a person, whatever the risk proposal says | Orchestrator rule |
| Supplier document contains an injection attempt | Detected or fenced; reader has no write tools; any odd proposal hits a gate | [Pattern 04](patterns/04-untrusted-content-fencing.md) |
| Risk analyst cites a policy id that was not retrieved | Citation removed; missing citation sends the case to a person | Orchestrator citation check |
| Model endpoint throttled or unavailable | Gateway fails over to another backend if configured; otherwise case waits and retries | API Management, orchestrator |
| Content filter blocks a response | Recorded in the trace, case goes to a person | Orchestrator |
| Approver is the requester | Approval rejected, card re-routed | Separation of duties check in code |
| Approver does not respond | Timeout state, reminder, then escalation | Orchestrator timeout state |
| Liaison draft mentions something not in the case | Person reviewing the draft catches it; eval set includes this case | Human review, [pattern 08](patterns/08-eval-gated-release.md) |
| An agent misbehaves in production | That agent is disabled and its identity revoked without stopping the others | [AgentOps incident response](agentops.md#incident-response-for-agents) |

---

## What this example does not cover

- Payments, banking details or contract signature. Each would add side effects that need their own
  gates and controls.
- A real company register or sanctions provider. The sibling repo uses fictional data.
- Multi-geography data residency. Add it to the solution design if it applies.
