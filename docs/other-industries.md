# Other industries

The supplier onboarding example has a shape that recurs across industries. A request arrives, an
agent gathers context, tools check facts, a model proposes an assessment, code applies the rules,
a person decides, and an agent drafts the follow-up that a person sends.

This page maps that shape to five other scenarios. It helps a room see the pattern rather than the
example.

Last reviewed: December 2026. All organisations are fictional.

---

## The shape

```mermaid
flowchart LR
    R["Request<br/><small>chat, form, email</small>"] --> C["Context brief<br/><small>work data, in place</small>"]
    C --> I["Structured intake<br/><small>model proposes, schema checks</small>"]
    I --> L["Fact checks<br/><small>read-only tools</small>"]
    L --> A["Assessment proposal<br/><small>grounded in policy</small>"]
    A --> RU["Rules in code"]
    RU --> G["Human gate"]
    G --> D["Drafted follow-up<br/><small>a person sends</small>"]
    D --> REC[("System of record")]

    style RU fill:#742774,stroke:#4A184A,color:#fff
    style G fill:#D93F0B,stroke:#9E2E08,color:#fff
```

---

## Which layer changes

| Layer | Supplier onboarding | Insurance claims intake | Employee onboarding | Field service work orders | Complaints and remediation | Referral triage |
|---|---|---|---|---|---|---|
| Experiences | Teams, Microsoft 365 Copilot | Web and mobile for customers, Teams for handlers | Teams, Microsoft 365 Copilot | Mobile and Power Apps for technicians | Web chat for customers, Teams for case handlers | Web form for referrers, Teams for coordinators |
| Agents | Declarative, Copilot Studio, Foundry | Copilot Studio front door, Foundry back end | Declarative, Copilot Studio | Copilot Studio in Power Apps, Foundry for diagnostics | Copilot Studio front door, Foundry back end | Copilot Studio, Foundry |
| Context | Work IQ, policies | Policy wording, claim history | Work IQ, HR policies, Fabric IQ for role data | Asset history, manuals | Complaint history, product terms, Fabric IQ | Service directory, eligibility criteria |
| Tools | Register, sanctions, history | Policy lookup, fraud signals, weather or event data | HR system, identity provisioning requests, equipment catalogue | Asset registry, parts stock, scheduling | Account history, transaction lookup | Service directory, capacity lookup |
| Orchestration | State machine, approval | Claims states, adjuster gate | Joiner workflow, manager and IT gates | Work order states, dispatch gate | Complaint states, remediation approval | Triage states, coordinator gate |
| What never happens automatically | Approval, supplier email | Claim decision, payment | Access granted beyond role defaults | Dispatch to unsafe work | Redress decision, customer letter | Eligibility decision, contact with the person referred |
| Trust and control | As baseline | Fraud and privacy controls added | Privacy, separation of duties for access | Safety guards on output | Conduct rules, vulnerable customer handling | Privacy, sensitive personal data, strict human gate |

---

## Insurance claims intake - Litware Insurance

**The job.** A policyholder reports damage to their home after a storm. Litware needs the claim
captured completely, checked against the policy, screened for obvious fraud signals, and routed to
the right adjuster.

- **Intake** turns the customer's description and photos into structured claim fields. Photos are
  untrusted content and the model's reading is kept separate from the customer's account.
- **Fact checks** look up the policy, cover dates and prior claims through read-only tools.
- **Assessment** proposes a claim category and complexity, citing policy wording.
- **Rules** route by category, value band and fraud signals. Any fraud signal goes to a person.
- **Never automatic:** the claim decision and any payment.

## Employee onboarding - Adventure Works

**The job.** A new starter joins next month. Their manager wants everything ready on day one:
accounts, equipment, induction and a buddy.

- **Context** uses Work IQ, in the manager's context, to draft a welcome pack and suggest people the
  starter should meet. No judgements about colleagues.
- **Tools** raise requests in the HR and IT systems for role-default access and equipment.
- **Rules** decide which access is role-default and which needs approval. Anything beyond the
  default goes to the access owner, not the manager alone.
- **Never automatic:** access beyond role defaults, and anything that changes pay or contract.

## Field service work orders - Northwind Traders

**The job.** A refrigeration unit at a Northwind Traders store reports a fault. A technician needs
the right job, the right parts and the right safety controls before they arrive.

- **Experience** is a Power Apps mobile app with an embedded agent for the technician. See
  [pcf-copilot-studio-agent](https://github.com/nbackers/pcf-copilot-studio-agent) for embedding
  agents in Power Apps.
- **Context** draws on asset history and manuals, cited.
- **Assessment** proposes a likely fault and parts list. Rules check stock and technician
  qualifications.
- **Safety** follows [frontline-safety-copilot](https://github.com/nbackers/frontline-safety-copilot):
  the model never states that work is safe; deterministic guards decide the workflow branch.
- **Never automatic:** dispatching to work that needs a permit or isolation.

## Complaints and remediation - Woodgrove Bank

**The job.** A customer complains that a fee was charged incorrectly. Woodgrove must log the
complaint, investigate, decide on redress and respond within its required timeframes.

- **Intake** extracts the complaint, product and dates into structured fields, and flags possible
  signs of customer vulnerability for a person to consider. The agent does not decide whether
  someone is vulnerable.
- **Tools** retrieve account history and fee records, read-only.
- **Assessment** proposes whether the fee matches the product terms, citing the terms.
- **Rules** apply timeframe tracking and route any proposed redress to an authorised person.
- **Never automatic:** the redress decision and the final response letter.
- **Note.** Financial services complaint handling is regulated. Map the controls to your own
  regulatory obligations; this repo does not do that for you.

## Referral triage - Proseware Community Services

**The job.** Proseware receives referrals to community support services, such as housing support
or social programmes, from partner organisations. Coordinators need each referral checked for
completeness and matched to services with capacity.

This is framed non-clinically. It is about routing a referral to a service, not about health
assessment, diagnosis or treatment.

- **Intake** checks the referral for required fields and asks the referrer for anything missing.
- **Tools** look up the service directory and current capacity.
- **Assessment** proposes candidate services against published eligibility criteria, with citations.
- **Rules** apply the published criteria. Anything outside them goes to a coordinator.
- **Never automatic:** an eligibility decision, or any contact with the person being referred.
- **Note.** Referral data is sensitive personal data. Privacy, retention and access controls carry
  more weight here than in any other scenario on this page.

---

## What does not change

Across all six scenarios:

- Agents propose, code decides. See [pattern 01](patterns/01-agents-propose-code-decides.md).
- Durable case state with human gates. See [pattern 02](patterns/02-event-driven-chain-with-human-gates.md).
- Untrusted content is fenced and readers are read-only. See [pattern 04](patterns/04-untrusted-content-fencing.md).
- One identity per agent. See [pattern 06](patterns/06-identity-per-agent.md).
- Claims are cited. See [pattern 09](patterns/09-cited-or-it-didnt-happen.md).
- Release is gated on evals, and rollout starts in shadow mode. See
  [pattern 08](patterns/08-eval-gated-release.md) and [pattern 10](patterns/10-shadow-mode-rollout.md).
