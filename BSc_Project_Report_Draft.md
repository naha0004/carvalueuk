# CarValue UK – Used Car Price Valuator
## BSc Project Report (Draft)

**By:** <Your Name>

**Submitted to:** The University of Roehampton  
**In partial fulfilment of the requirements for the degree of:** BSc <Your Programme>

**Date:** 20 January 2026

---

## Declaration

I hereby certify that this report constitutes my own work, that where the language of others is used, quotation marks so indicate, and that appropriate credit is given where I have used the language, ideas, expressions, or writings of others.

I declare that this report describes the original work that has not been previously presented for the award of any other degree of any other institution.

**Signed:** <Type name / add signature>  
**Date:** 20 January 2026

---

## Acknowledgements

<Optional: thank supervisor, peers, testers, etc.>

---

## Abstract (≤ 300 words)

This project develops a web-based tool, CarValue UK, intended to support buyers in estimating the market value of a used car in the UK and making an informed purchase decision. The problem addressed is that used-car listing prices vary widely and are influenced by many factors (age, mileage, fuel type, condition, and maintenance history), making it difficult for buyers to assess whether a listing represents fair value.

A proof-of-concept Next.js (React) frontend has been implemented that captures vehicle details via a structured form and produces an estimated valuation with an indicative range. In addition to the valuation, the tool presents decision-support outputs including a deal score, red-flag detection, hidden running-cost estimation, depreciation forecasting, negotiation tips, and an exportable plain-text valuation report. A comparison feature allows users to save up to three vehicles and compare estimated values, asking price differences, and deal scores, persisted locally in the browser.

The current proof of concept uses deterministic, rules-based valuation logic to validate the user workflow and interpretability of outputs prior to integration with a production pricing model or external valuation API. A VRN “Quick Fill” workflow is included to demonstrate intended integration with UK MOT/vehicle data; the data is mocked at this stage to support prototyping without external dependencies.

<After evaluation is completed: summarise methods, findings, and limitations.>

---

## Table of Contents

1. Introduction
   - Problem Statement / Research Question
   - Aims
   - Objectives
2. Background and Context
   - Background
   - Summary of relevant published work (Literature review)
   - Competitor Analysis / Related work
3. Tools and Methods
   - Rationale for technical tools selected
   - Rationale for research methods used
   - Project management and product lifecycle
   - Legal, ethical and professional issues
   - Risk register
4. Requirements / Specifications
5. Solution design
6. Solution implementation
7. Solution testing / evaluation
8. Discussion
9. Conclusion
   - Summary
   - Recommendations for further work
   - Reflection (first person)
10. References (IEEE)
11. Appendices

---

## List of Figures

- Figure 1: High-level component architecture (to be added)
- Figure 2: User journey / flow (to be added)

## List of Tables

- Table 1: Competitor comparison matrix (to be added)
- Table 2: Risk register (included below)
- Table 3: Requirements/user stories traceability (included below)

---

# 1. Introduction

## Initial Project Motivation and Context

It was observed that UK used-car buyers face uncertainty when evaluating listings because similar vehicles can be advertised at significantly different prices. The valuation task is further complicated by incomplete information in listings and the presence of potential risk indicators (e.g., short MOT remaining, missing service history, unusually low prices). The project aims to produce a user-facing tool that not only estimates a vehicle’s market value but also surfaces interpretable decision-support information to reduce purchase risk.

## Problem Statement and/or Research Question

**Problem statement:** Used-car buyers need a practical way to estimate fair market value and identify potential risks using limited listing information.

**Research question (draft):** To what extent can a web-based valuation tool provide usable and trustworthy decision support for UK used-car buyers using a constrained set of inputs available to typical consumers?

## Aims (broad outcomes)

1. To design and implement a usable web interface for collecting vehicle details and presenting a market-value estimate.
2. To provide interpretability features that help users understand the estimate and identify potential purchase risks.
3. To define an evaluation approach that assesses usability and decision-support effectiveness for representative users.

## Objectives (tangible steps)

1. Implement a Next.js frontend with a valuation workflow (input → compute → results).
2. Implement a proof-of-concept valuation estimator and price-range display.
3. Implement decision-support modules: deal score, red flags, hidden costs, depreciation forecast, negotiation tips.
4. Implement a comparison feature supporting up to three saved vehicles with local persistence.
5. Define and execute an evaluation plan (usability + technical behaviour checks).

---

# 2. Background and Context

## Background

In the UK, used-car transactions are high-stakes consumer purchases, and buyers often rely on incomplete listing details and their own prior knowledge to judge whether a car is appropriately priced. A tool that combines estimated valuation with transparent heuristics (e.g., how mileage and age influence value) and practical guidance (e.g., negotiation leverage and running costs) may support better decision-making.

This section should be supported with references describing used-car pricing factors, information asymmetry in second-hand markets, and user trust/interpretability considerations in decision-support systems. **Citations are intentionally left as placeholders until the researcher selects legitimate sources.**

## Summary of relevant published work (Literature review) (draft scaffold)

This draft report includes a scaffold rather than a full literature review.

The literature review should cover at least the following themes, each supported by credible sources:

1. **Used-car valuation factors and pricing models:** vehicle age, mileage, brand effects, fuel type, and condition proxies. (Add 5–10 sources)
2. **Decision support and interpretability:** how explanations, confidence ranges, and warnings affect trust and decision quality. (Add 5–8 sources)
3. **Data quality and bias:** missing data, measurement error (e.g., odometer issues), and implications for fairness and robustness. (Add 3–6 sources)
4. **Human-centred evaluation methods:** usability testing, think-aloud, SUS, and mixed-method evaluation for consumer tools. (Add 3–6 sources)

A summary table may be included to compare approaches (e.g., rules-based vs ML models; interpretability techniques; evaluation metrics), highlighting benefits and limitations and explicitly connecting findings to design decisions in Sections 3–6.

## Competitor Analysis / Related work (draft)

Competitor/related systems typically include price guides, listing platforms, and dealer buy/valuation services. The analysis should focus on comparable user tasks: input requirements, clarity of outputs, interpretability, and decision support.

**Table 1 (draft structure): competitor comparison matrix**

| System | Inputs required | Output type | Interpretability | Comparison features | Notes/limitations |
|---|---|---|---|---|---|
| <Competitor A> | <…> | <…> | <…> | <…> | <…> |
| <Competitor B> | <…> | <…> | <…> | <…> | <…> |
| CarValue UK (this project) | Make/year/fuel/transmission (+ optional VRN) | Estimate + range + deal score + red flags + costs | Heuristic explanations and derived indicators | Save up to 3 cars | POC uses deterministic estimator |

---

# 3. Tools and Methods

## Rationale for the technical tools selected

The artefact is implemented as a Next.js (React) web application.

- **Next.js / React:** selected to support component-based UI development, rapid iteration, and a clear separation of concerns between form capture, computation, and presentation.
- **UI component library (Radix-based components):** selected to improve consistency and accessibility affordances while reducing development time for common UI elements.

Alternatives (to be expanded):
- A multi-page server-rendered approach was not selected for the proof of concept because the primary focus is rapid prototyping of the end-to-end workflow and user evaluation.

## Rationale for the research methods used

A user-centred evaluation method is planned because the success criteria include usability and interpretability, not only numeric valuation accuracy.

- **Think-aloud usability testing** is suitable for identifying friction points and misinterpretations in decision-support outputs (e.g., deal score and red flags).
- **Short post-task questionnaire (e.g., SUS + trust/usefulness items)** provides quantifiable usability feedback.

The planned methodology aligns with the project objective of validating whether the interface supports user decision-making.

## Project management and Product lifecycle

<To be completed with the actual management tool used.>

The project should be managed using an appropriate tool (e.g., GitHub Projects, Trello, Jira) with regular updates. The lifecycle should follow an iterative approach (e.g., agile sprints) where a working vertical slice is implemented early and improved based on feedback.

## Legal, ethical and Professional issues

The following considerations were identified:

- **Privacy:** If VRNs are processed via an external API, they should be treated as personal data in context. In the current proof of concept, VRN lookup is mocked and no data is sent to a backend.
- **Consumer harm risk:** Valuations can influence financial decisions; outputs must be framed as guidance and include limitations and disclaimers.
- **Transparency:** Interpretability features (ranges, red flags, and cost breakdowns) reduce the risk of misleading users with a single number.

Ethical clearance process:
- <Insert ethics approval / form reference and describe process.>

## Risk register

**Table 2: Risk register (draft, to be updated during project)**

| Risk | Likelihood | Impact | Mitigation | Contingency |
|---|---:|---:|---|---|
| Rules-based estimator produces inaccurate prices | Medium | High | Present range + disclaimers; validate behaviour; plan model/API integration | Restrict claims; focus evaluation on usability |
| External MOT API integration fails (keys/outages) | Medium | Medium | Manual entry fallback; progressive enhancement | Disable feature; keep workflow usable |
| Users over-trust results | Medium | High | Clear guidance text; avoid absolute language; red flags + costs | Add stronger disclaimers; revise UI wording |
| Project scope expands beyond time available | Medium | High | Prioritise core workflow + evaluation; freeze features before testing | De-scope non-essential outputs |
| Data privacy concerns with VRN storage | Low–Medium | Medium | Avoid storing VRN by default; minimise retention | Remove VRN persistence entirely |

---

# 4. Requirements / Specifications

## Persona (draft)

**Persona 1: Budget-conscious buyer**
- Background: purchases a used car every 5–8 years; moderate digital literacy.
- Goal: determine if a listing is a fair price and avoid high-risk vehicles.
- Pain points: limited knowledge of pricing; overwhelmed by conflicting prices; fear of hidden costs.

## User stories

**Table 3: User stories and traceability**

| ID | User story | Acceptance criteria | Implemented in artefact |
|---|---|---|---|
| US1 | As a buyer, the user wants to enter basic vehicle details and receive a valuation estimate. | Required fields validated; estimate displayed | Yes (valuation workflow) |
| US2 | As a buyer, the user wants to use a VRN to reduce manual entry. | VRN input; fields auto-filled where available | Yes (mocked Quick Fill) |
| US3 | As a buyer, the user wants to understand if the asking price is fair. | Difference shown; verdict indicators shown | Yes (price comparison + verdict) |
| US4 | As a buyer, the user wants warnings for suspicious listings. | Red flags displayed when triggered | Yes (red-flag detector) |
| US5 | As a buyer, the user wants to compare multiple cars. | Save up to 3; comparison table | Yes (localStorage + comparison view) |
| US6 | As a buyer, the user wants to export results for later. | Downloadable report generated | Yes (text export) |

## User journey (draft)

1. User navigates to the valuation section.
2. User enters VRN (optional) or manually enters vehicle details.
3. User submits details; tool computes estimate.
4. Tool displays valuation and decision-support outputs.
5. User optionally saves the vehicle and compares with others.
6. User optionally exports a valuation report.

---

# 5. Solution design

## High-level design

The solution is designed as a single-page flow composed of independent React components:

- **Landing/hero sections**: provide context and entry into the valuator.
- **Valuation form**: captures inputs, runs proof-of-concept computation, handles save/compare, and controls when results are shown.
- **Results view**: renders valuation, interpretability modules, and export.
- **Comparison view**: renders a table comparing saved cars.

Data flow follows a simple pattern: form state → derived calculations → presentation. Local persistence is used for saved comparisons.

A component diagram and user flow should be included as figures (to be added).

---

# 6. Solution implementation (based on the current code)

## Frontend structure

The main page composes the key sections of the application into a single user journey. The valuation workflow is implemented in a client-side form component.

## Implemented features (evidence)

The proof-of-concept currently implements:

1. **Vehicle input form:** make/model/year/mileage/fuel/transmission and additional attributes.
2. **Mock VRN/MOT workflow:** demonstrates intended integration and auto-fill.
3. **Deterministic valuation estimator:** combines make baselines with age/mileage and other adjustments.
4. **Result interpretation modules:** deal score, red flags, hidden costs, depreciation, negotiation tips.
5. **Export:** generates a downloadable plain-text report.
6. **Comparison:** save up to three cars with `localStorage` persistence.

## Noted implementation limitation

The export function is labelled “PDF export” in the UI but currently generates a `.txt` report. This is acceptable for proof-of-concept evidence but should be corrected or described accurately in the final submission.

---

# 7. Solution testing / evaluation

This draft includes an evaluation plan aligned to the implemented features.

## Usability evaluation (planned)

- Method: moderated think-aloud sessions.
- Tasks: manual valuation, VRN quick fill, interpret red flags, compare vehicles, export report.
- Metrics: task success rate, time-on-task, observed errors, SUS score, perceived trust/usefulness.

## Technical behaviour checks (planned)

The estimator will be tested for expected monotonic behaviour (e.g., higher mileage should not increase value when other variables are held constant) and stability across versions.

<Insert results once testing is performed.>

---

# 8. Discussion

The proof-of-concept demonstrates an end-to-end decision-support workflow that goes beyond a single numeric valuation by presenting interpretability aids and practical guidance. The deterministic estimator supports rapid iteration of UX and feature usefulness; however, the approach is limited in accuracy and should not be presented as a production-grade valuation model without validation.

Following evaluation, the discussion should compare observed findings (e.g., usability issues, trust signals, misinterpretations) against similar studies or design guidance identified in the literature review.

---

# 9. Conclusion

## Summary

A functioning web-based used-car valuation proof-of-concept has been implemented using Next.js (React). The artefact supports manual entry and an optional VRN-based quick-fill workflow, produces an estimated valuation and range, and provides decision-support outputs including deal scoring, red-flag detection, hidden-cost estimation, depreciation forecasting, negotiation tips, export, and comparison features.

## Recommendations for further work

1. Replace the rules-based estimator with a validated pricing model or API integration.
2. Implement real MOT/vehicle data integration and robust error handling.
3. Conduct and report formal usability evaluation with representative users.
4. Add stronger calibration/uncertainty measures and explain confidence meaningfully.
5. Improve accessibility and add automated tests for key calculations.

## Reflection (first person)

<Write in first person. Suggested prompts: what was learned, what changed, what would be done differently, and how supervision feedback shaped decisions.>

---

# 10. References (IEEE)

This draft intentionally does not include AI-generated references. The final report should include only sources that were genuinely read and used.

[1] <Add legitimate source here>

---

# 11. Appendices

## Appendix A: How to run the artefact

From the project root:

1. Install dependencies: `pnpm install`
2. Run development server: `pnpm dev`
3. Build: `pnpm build`
4. Start production server: `pnpm start`

## Appendix B: Evidence of project management

<Insert screenshots/exports from GitHub Projects/Trello/Jira showing regular updates.>

## Appendix C: Ethics form

<Insert ethics form and approval details.>

## Appendix D: Risk register

<Insert final risk register (can reuse Table 2 and add dates/owners).>
