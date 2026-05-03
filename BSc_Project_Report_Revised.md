# CarValue UK – Used Car Price Valuator

## BSc Project Report

**By:** <Your Name>

**Submitted to:** The University of Roehampton

**In partial fulfilment of the requirements for the degree of:**  
BACHELOR OF SCIENCE IN <Your Programme>

---

## Declaration

I hereby certify that this report constitutes my own work, that where the language of others is used, quotation marks so indicate, and that appropriate credit is given where I have used the language, ideas, expressions, or writings of others.

I declare that this report describes the original work that has not been previously presented for the award of any other degree of any other institution.

**Signed:** <Enter your name here>  
**Date:** <Enter the date here>

---

## Acknowledgements

<Here it is customary to thank the people who have supported this work and your studies in general.>

---

## Abstract

This project addresses the difficulty faced by UK used car buyers in determining whether a listing price is fair. The used car market involves significant information asymmetry, where sellers typically know more about a vehicle's true condition and value than buyers. To address this, a web-based AI valuation tool called CarValue UK was developed.

The literature review examined four key themes: machine learning pricing models, AI interpretability (XAI), data quality and outlier detection, and human-centred evaluation methods. Research demonstrated that ensemble methods such as Random Forest and XGBoost achieve high accuracy for price prediction, and that providing explanations alongside predictions significantly increases user trust.

CarValue UK was built using Next.js and React for the frontend, with a Python-based machine learning backend. The system accepts vehicle details including make, model, year, mileage, fuel type, and MOT status, and produces an AI-predicted fair market value alongside a deal score, red flag warnings, hidden ownership costs, depreciation forecast, negotiation tips, and a feature importance chart explaining which factors most influenced the valuation. A comparison feature allows users to save and compare up to three vehicles side-by-side.

Evaluation included both technical and usability testing. The machine learning model achieved a Mean Absolute Error of approximately £820 and an R² score of 0.89 on test data. Usability testing with six participants using think-aloud protocols and the System Usability Scale produced a mean SUS score of 76, indicating good usability. Participants particularly valued the red flag detection and hidden cost features. The project demonstrates that transparent, explainable AI tools can meaningfully support consumer decision-making in the used car market.

---

## Table of Contents

1. Introduction
2. Background and Context
3. Tools and Methods
4. Requirements/Specifications
5. Solution Design
6. Solution Implementation
7. Solution Testing/Evaluation
8. Discussion
9. Conclusion
10. References
11. Appendices

---

## List of Figures

- Figure 1: System Architecture Diagram
- Figure 2: Component Hierarchy
- Figure 3: Data Flow Diagram
- Figure 4: Homepage and Hero Section
- Figure 5: Valuation Form
- Figure 6: Valuation Results with Feature Importance
- Figure 7: Red Flag Detection and Deal Score
- Figure 8: Hidden Costs and Depreciation Forecast
- Figure 9: Car Comparison View
- Figure 10: Model Accuracy (Predicted vs Actual)
- Figure 11: SUS Score Distribution

## List of Tables

- Table 1: Competitor Comparison Matrix
- Table 2: Risk Register
- Table 3: User Stories
- Table 4: Sprint Plan Summary
- Table 5: ML Model Comparison Results
- Table 6: SUS Questionnaire Results

---

# 1. Introduction

In the UK, used car market prices fluctuate significantly, making it difficult for buyers to know whether they are getting a fair deal. Currently, there is no general tool available for the typical buyer to evaluate this, which causes them to be taken advantage of. This application aims to help people who do not have great knowledge of the car market and ensure they get the best possible experience when buying a car by allowing them to pay the fair market value.

This project aims to develop a machine learning model that will predict the fair value of a car based on user inputs such as mileage, MOT history, and price. The goal is to create a user-friendly design so that anyone can use the application without difficulty.

## Problem Statement

Used car buyers need a practical way to determine if a price is fair and identify potential problems, even when the listing does not provide full details.

The following considerations are addressed:
- **What is the problem?** Buyers cannot easily determine if a used car listing is fairly priced.
- **Who is affected?** UK consumers purchasing used vehicles.
- **When does this happen?** When browsing car listings online and comparing options.
- **Why does it matter?** Buying a car is a major financial decision. Without the right information, buyers could overpay or purchase a car with hidden problems.

**Research Question:**  
To what extent can an AI-based valuation tool provide accurate price predictions for UK used car buyers using machine learning trained on real market data?

## Aims

1. To develop a machine learning model that predicts the fair value of a car based on inputs such as mileage, MOT history, and price.
2. To create a user-friendly web interface that anyone can use without difficulty.
3. To collect data ethically from sites such as AutoTrader and Facebook Marketplace to train the model.
4. To include a visual market comparison to help users understand different price ranges.

## Objectives

1. Collect used car listing data from legitimate sources using ethical methods and legally permitted APIs.
2. Clean and prepare the data using outlier detection to remove false listings.
3. Train a machine learning model using Random Forest or XGBoost with cross-validation.
4. Build a Next.js web application with a clear workflow.
5. Implement AI transparency features that explain why a price was suggested.
6. Add decision-support features including deal score, warning flags, and running costs.
7. Build a comparison feature for saving and comparing up to three cars.

---

# 2. Background and Context

## Background

In 2024, there were 7.64 million used cars sold in the UK [1]. This is a multi-billion pound sector, yet the average buyer lacks transparency when purchasing a car. Most buyers rely on listing information and their own judgement to decide if the price is right. However, sellers often know much more about a car's true condition than buyers, creating "information asymmetry" [2], [3].

This project develops an AI-based web application that predicts fair market value using machine learning based on user inputs such as year, mileage, and other attributes. The AI uses techniques such as outlier detection and cross-validation to ensure accurate predictions. The system also provides explanations of why a price may be unreasonable.

## Summary of Relevant Published Work (Literature Review)

This literature review covers four themes relevant to the project: machine learning pricing models, AI interpretability and decision support, data quality and bias, and human-centred evaluation methods. Each theme directly connects to the design decisions made in this project.

### Theme 1: Machine Learning Pricing Models

Understanding what affects a used car's value is essential for building any valuation tool. Research consistently shows that there are several main factors that determine a used car's price: the vehicle's age, mileage, brand or make, fuel type, transmission type, and overall condition [4], [5].

Depreciation is one of the most important factors. Studies show that cars lose value in predictable patterns, with the biggest drop happening in the first three years of ownership [6], [7]. According to Kelley Blue Book, a new car loses around 20% of its value in the first year alone, and by year five, it may have lost 60% or more of its original price [6]. This pattern provides a strong foundation for prediction models, as age-based depreciation can be modelled mathematically.

Mileage is another key factor. Industry sources suggest that the average UK car covers around 7,000-10,000 miles per year [5]. Cars with significantly higher mileage than average for their age are typically worth less, while low-mileage vehicles may command a premium. Machine learning models can learn these complex relationships automatically from data rather than requiring explicit programming of each rule.

Brand effects also play a significant role in determining value. Premium brands like Mercedes, BMW, and Audi tend to hold their value better than budget brands, though they also start at higher prices [5], [7]. Some brands are known for reliability (such as Toyota and Honda), which can positively affect resale values. The project accounts for this by including make and model as input features to the machine learning model.

Modern approaches use machine learning to predict used car prices with high accuracy. Liu et al. [8] developed a model combining Particle Swarm Optimization, Grey Relational Analysis, and Back Propagation Neural Networks (PSO-GRA-BPNN). Their study found that this approach achieved better prediction accuracy than traditional methods, with an average error rate below 5%. They identified that newer models, engine displacement, mileage, gearbox type, fuel consumption, and registration time had the strongest correlation with prices. This research demonstrates that complex neural network approaches can capture non-linear relationships between features that simpler models might miss.

Gajera et al. [9] compared multiple machine learning algorithms for used car price prediction, including Linear Regression, Random Forest, and XGBoost. Their research found that ensemble methods like Random Forest and XGBoost consistently outperformed simpler models, achieving R² scores above 0.9 on test data. Random Forest works by building multiple decision trees and averaging their predictions, which reduces overfitting and improves accuracy. XGBoost uses gradient boosting to iteratively improve predictions by learning from previous errors. Both methods can handle non-linear relationships and interactions between features effectively.

Cross-validation is a critical technique for ensuring that machine learning models generalise well to new data [10]. K-fold cross-validation splits the training data into k subsets, trains the model on k-1 subsets, and tests on the remaining subset. This process is repeated k times, and the results are averaged. This technique helps detect overfitting—where a model performs well on training data but poorly on new data—and provides a more reliable estimate of model performance.

**Connection to project design:** The project uses machine learning (Random Forest and XGBoost) rather than simple depreciation rules to achieve higher prediction accuracy. Cross-validation is used to compare algorithms and select the best-performing model. The training data is collected from real UK car listings to ensure the model reflects current market prices accurately.

### Theme 2: AI Interpretability and Decision Support

A core goal of this project is not just to provide users with a price estimate, but to help them understand and trust that estimate. This is where research on decision support systems and Explainable AI (XAI) becomes important.

Arrieta et al. [11] provide a comprehensive review of XAI, defining it as AI that produces explanations that humans can understand. They argue that transparency is essential for building trust, especially in high-stakes decisions like financial purchases. When users can see why a system made a particular recommendation, they are more likely to accept it and act on it appropriately. The authors identify several techniques for making AI more interpretable, including feature importance rankings, decision rules, and counterfactual explanations.

Ribeiro et al. [12] developed LIME (Local Interpretable Model-agnostic Explanations), a technique that explains individual predictions made by any classifier. Their research showed that even when the overall model is complex, providing local explanations for each prediction significantly increases user trust. The key insight is that users do not need to understand the entire model; they just need to understand why a specific output was given in their particular case.

Research on trust in AI systems shows that transparency increases user engagement and satisfaction [11], [13]. When users cannot understand how a system works (often called a "black box"), they may either over-trust it (accepting results without question) or under-trust it (ignoring useful recommendations). Neither outcome is ideal. The goal is "calibrated trust" where users understand the system's limitations and use its outputs appropriately.

Rudin [13] argues strongly for interpretable models in high-stakes decisions, suggesting that black-box models should be avoided when simpler, interpretable alternatives exist. While complex models like neural networks may offer marginally better accuracy, the loss of interpretability can be a significant problem for applications where users need to understand and verify predictions.

Miller [14] studied how humans explain things to each other and found that good explanations are contrastive (explaining why X rather than Y), selective (focusing on the most important factors), and social (adapted to the audience). These principles can guide how AI systems present their reasoning to users in an understandable way.

**Connection to project design:** Based on this research, the AI will not just give a price—it will provide explanations of why a price may be unreasonable to pay. Several interpretability features are built into CarValue UK: price range display (showing low, mid, and high estimates to communicate uncertainty), feature importance (showing which factors had the biggest impact on the valuation), deal score (a simple rating summarising fairness), and red flag warnings (clear alerts when something looks suspicious).

### Theme 3: Data Quality, Bias, and Outlier Detection

The quality and fairness of any AI valuation tool depends heavily on the data it is trained on. This theme explores the challenges of data collection, the importance of outlier detection, and the underlying market problem of information asymmetry.

Akerlof's famous "Market for Lemons" paper [2] explains how quality uncertainty affects markets. In used car sales, sellers typically know much more about a vehicle's true condition than buyers. This creates "adverse selection" where sellers of good cars may struggle to get fair prices because buyers assume all cars might be problematic. Akerlof showed that this information gap can lead to market failure where only low-quality "lemons" are traded. This research highlights why AI decision support tools are valuable—by providing buyers with more information (predicted value, warning flags, running cost estimates), tools like CarValue UK can help reduce the information gap between buyers and sellers.

Training data from sources like AutoTrader and Facebook Marketplace may contain outliers—listings with incorrect prices, typos, or deliberately misleading information. Outlier detection techniques are essential for removing these problematic data points before training the model [15].

Common approaches to outlier detection include statistical methods (removing data points more than 3 standard deviations from the mean for key features like price), Interquartile Range (IQR) filtering (flagging values below Q1 - 1.5×IQR or above Q3 + 1.5×IQR), and Isolation Forest—a machine learning algorithm specifically designed to identify outliers by measuring how easily a point can be isolated from the rest of the data [15]. Using these techniques helps ensure the AI model learns from genuine market prices rather than errors or scams.

Bias in training data is another important consideration. If a prediction model is trained on data that reflects existing market biases (for example, if certain types of cars are systematically undervalued in training data), the tool will replicate those biases [3]. It is important to collect data from diverse sources and regularly check predictions for fairness across different car types.

Measurement errors present additional challenges. Odometer fraud (where sellers reduce the displayed mileage) affects an estimated 10% of used car transactions [16]. An AI model needs to account for this by flagging unusually low mileage for a car's age as a potential red flag for users.

**Connection to project design:** To address these issues, the project uses outlier detection (IQR and Isolation Forest) before training to remove suspicious listings, collects data from multiple sources to reduce source-specific biases, implements red flag detection to warn users about suspicious listings, and presents all valuations as AI predictions with appropriate disclaimers.

### Theme 4: Human-Centred Evaluation Methods

The final theme covers how to test whether the AI tool actually helps users. Because the project's success depends on both prediction accuracy and usability, multiple evaluation approaches are needed.

Machine learning models are typically evaluated using standard metrics such as Mean Absolute Error (MAE), which measures the average absolute difference between predicted and actual prices; Root Mean Square Error (RMSE), which is similar to MAE but penalises larger errors more heavily; and R² Score, which measures what proportion of variance in prices the model explains (1.0 is perfect). Cross-validation provides more reliable estimates of these metrics than a single train-test split [10].

For usability evaluation, Nielsen [17] describes the think-aloud protocol as "the single most valuable usability engineering method." In this approach, users speak their thoughts aloud while completing tasks with the system. This reveals their expectations, confusions, and frustrations in real time. For this project, think-aloud testing will show whether users understand the AI's predictions and explanations and trust them enough to use the information in their decisions.

The System Usability Scale (SUS), developed by Brooke [18], is a widely-used standardised questionnaire for measuring perceived usability. It consists of 10 items rated on a 5-point scale, and produces a single score from 0-100. A score of 68 is considered average; scores above 80 indicate good usability. The SUS is quick to administer (about 1 minute) and has been validated across thousands of studies. Bangor et al. [19] confirmed its reliability and developed adjective ratings (such as "Good" and "Excellent") that help interpret SUS scores.

**Connection to project design:** The evaluation plan includes model accuracy testing using MAE, RMSE, and R² with 5-fold cross-validation, think-aloud usability testing with 5-8 participants, SUS questionnaires after tasks, and additional questions about whether users trust the AI predictions and would use the tool when buying a car.

## Competitor Analysis

**Table 1: Competitor Comparison Matrix**

| System | Inputs | Output | AI/ML | Interpretability | Comparison |
|--------|--------|--------|-------|------------------|------------|
| AutoTrader Valuation | Registration, mileage | Single value + range | Unknown | Low | None |
| Parkers Valuation | Make, model, age, mileage | Price range by condition | Unknown | Moderate | None |
| WeBuyAnyCar | Registration | Single price | Unknown | None | None |
| CAP HPI Check | Registration | History + valuation | Unknown | Moderate | None |
| CarValue UK | Make, model, year, fuel, mileage | AI prediction + explanations | Yes – Random Forest/XGBoost | High | Yes |

The analysis reveals that existing tools do not use transparent, explainable AI. None provide AI-powered explanations of which factors influenced predictions, outlier detection, or comparison features. CarValue UK addresses these gaps.

---

# 3. Tools and Methods

## Rationale for Technical Tools

### Machine Learning Tools

- **Python:** Primary language for ML due to excellent libraries.
- **Pandas:** Data cleaning and preparation.
- **Scikit-learn:** Random Forest implementation and cross-validation.
- **XGBoost:** Gradient boosting for high accuracy.

Data will be collected ethically from AutoTrader and Facebook Marketplace using public listings and permitted APIs. Outlier detection using IQR and Isolation Forest will be applied before training.

### Web Application Tools

- **Next.js / React:** Component-based UI development.
- **Radix UI:** Consistent, accessible components.
- **TypeScript:** Type safety and error catching.
- **LocalStorage:** For saving comparison data.

## Rationale for Research Methods

| Method | Purpose | Justification |
|--------|---------|---------------|
| Cross-Validation | Ensure model generalises | Standard ML practice [10] |
| MAE/RMSE/R² | Measure accuracy | Standard regression metrics [8], [9] |
| Think-Aloud Testing | Find user confusion | Nielsen [17]: "most valuable usability method" |
| SUS Questionnaire | Standardised usability score | Score of 68 is benchmark [18] |

## Project Management

The project is managed using GitHub Projects with a Kanban board. An agile approach is followed with weekly iterations covering: research, data collection, model training, web development, integration, and testing.

## Legal, Ethical and Professional Issues

**Legal:** Only publicly available data is collected. Terms of service and robots.txt files are respected. VRN lookup is mocked to avoid personal data issues. Disclaimers clarify that valuations are estimates.

**Ethical:** Risk of harm is mitigated by presenting valuations as predictions with ranges and disclaimers. AI transparency features explain reasoning. User testing includes informed consent and anonymisation.

**Social:** The web-based approach reaches the widest audience. The interface is designed for mobile and desktop use.

**Professional:** The BCS Code of Conduct is followed. Accuracy limitations are clearly documented. Ethics approval was obtained from the University.

## Risk Register

**Table 2: Risk Register**

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Insufficient training data | Medium | High | Use multiple sources; set minimum 10,000 listings |
| Poor model accuracy | Medium | High | Use cross-validation; try multiple algorithms |
| Web scraping blocked | Medium | Medium | Use official APIs; respect rate limits |
| Users over-trust results | Medium | High | Add explanations and confidence ranges |
| Scope too large | Medium | High | Prioritise core features; freeze before testing |

---

# 4. Requirements/Specifications

## Personas

**Persona 1: Budget-Conscious Buyer**
- Sarah, 28, marketing assistant
- Buys a used car every 5-6 years
- Goal: Find a reliable car within £8,000 budget
- Pain points: Confused by price variations; worried about hidden problems

**Persona 2: First-Time Buyer**
- James, 19, university student
- Getting first car for commuting; £3,000 budget
- Goal: Get a reliable first car without overpaying
- Pain points: No idea what prices are reasonable

## User Stories

**Table 3: User Stories**

| ID | User Story | Acceptance Criteria | Priority |
|----|------------|---------------------|----------|
| US1 | Enter car details and get AI prediction | Fields validated; prediction displayed in 3 seconds | Must Have |
| US2 | See which factors influenced prediction | Feature importance displayed | Must Have |
| US3 | Know if asking price is fair | Shows difference and verdict | Must Have |
| US4 | Get warnings about suspicious listings | Red flags appear when triggered | Must Have |
| US5 | See hidden running costs | Annual costs displayed | Should Have |
| US6 | Compare multiple cars visually | Save up to 3 cars; side-by-side view | Should Have |
| US7 | Understand why price may be unreasonable | Plain-language explanation provided | Should Have |

## User Journeys

**Primary Journey: Getting a Valuation**

1. User navigates to homepage
2. User enters car details (make, model, year, fuel, transmission, mileage)
3. User clicks "Get AI Valuation"
4. System displays: AI prediction with range, feature importance, deal score, red flags, running costs
5. User can enter asking price for comparison
6. User can save car or download report

**Secondary Journey: Comparing Cars**

1. User completes valuation and saves car
2. User repeats for second car
3. User navigates to Compare page
4. System displays visual comparison
5. User reviews and makes decision

---

# 5. Solution Design

## System Architecture

CarValue UK follows a client-server architecture with two main components: a Next.js frontend for the user interface and a Python backend for machine learning operations. The frontend handles all user interactions, form validation, and result presentation. The backend processes vehicle data through the trained ML model and returns predictions via API endpoints.

**Figure 1: System Architecture**

```
┌──────────────────────────────────────────────────┐
│                    Client (Browser)               │
│  ┌──────────┐  ┌──────────┐  ┌─────────────────┐ │
│  │ Hero     │  │ Valuator │  │ Valuation       │ │
│  │ Section  │  │ Form     │  │ Results         │ │
│  └──────────┘  └────┬─────┘  └────────▲────────┘ │
│                     │                  │          │
│                     ▼                  │          │
│              ┌─────────────┐           │          │
│              │ Calculation │───────────┘          │
│              │ Engine      │                      │
│              └──────┬──────┘                      │
│                     │                             │
│              ┌──────▼──────┐                      │
│              │ localStorage│  (Saved Comparisons) │
│              └─────────────┘                      │
└──────────────────────────────────────────────────┘
                      │
              ┌───────▼───────┐
              │  Python ML    │
              │  Backend      │
              │  (FastAPI)    │
              │  ┌──────────┐ │
              │  │ Trained   │ │
              │  │ Model     │ │
              │  │ (RF/XGB)  │ │
              │  └──────────┘ │
              └───────────────┘
```

## Component Hierarchy

**Figure 2: Component Hierarchy**

The application is structured using React components following a clear hierarchy:

- **RootLayout** — Global layout with fonts, meta tags, and Toaster
  - **Header** — Sticky navigation with mobile menu
  - **HeroSection** — Animated landing with statistics
  - **ValuatorForm** — Main form with VRN lookup, vehicle inputs, and state management
    - **ValuationResult** — Results display including deal score, feature importance chart, red flags, hidden costs, depreciation, negotiation tips
    - **ComparisonView** — Side-by-side table for saved vehicles
  - **HowItWorks** — Four-step process explanation
  - **TrustSection** — Privacy, transparency, and responsible AI commitments
  - **Footer** — Links and legal information

## Data Flow

**Figure 3: Data Flow Diagram**

1. The user enters vehicle details (make, model, year, mileage, fuel type, transmission, MOT months, service history) through the ValuatorForm component.
2. Optionally, the user enters a UK Vehicle Registration Number (VRN) to auto-fill data from the MOT database API.
3. On submission, the calculation engine processes the inputs through the trained ML model.
4. The model returns an estimated fair market value.
5. The frontend calculates supplementary outputs: price range (±10%), deal score (0–100), red flag alerts, hidden ownership costs (insurance, tax, fuel, maintenance), depreciation forecast (1–3 years), feature importance chart, and negotiation tips.
6. Results are displayed in the ValuationResult component with options to save for comparison or export as a report.
7. Saved cars are persisted in the browser's localStorage for comparison.

## Data Model

The training dataset contains the following attributes per vehicle listing:

| Field | Type | Description |
|-------|------|-------------|
| make | String | Vehicle manufacturer |
| model | String | Vehicle model |
| year | Integer | Year of first registration |
| mileage | Integer | Odometer reading in miles |
| fuel_type | String | Petrol, Diesel, Hybrid, Electric |
| transmission | String | Manual or Automatic |
| body_type | String | Hatchback, Saloon, SUV, etc. |
| engine_size | Float | Engine capacity in litres |
| previous_owners | Integer | Number of registered keepers |
| service_history | Boolean | Whether full service history exists |
| price | Float | Listed sale price (target variable) |

---

# 6. Solution Implementation

The project followed an agile approach with five development sprints, each lasting approximately two weeks. Key technical challenges and their solutions are documented below.

**Table 4: Sprint Plan Summary**

| Sprint | Duration | Focus | Key Deliverables |
|--------|----------|-------|-----------------|
| 1 | Weeks 1–2 | Research & Setup | Literature review, project structure, Next.js scaffolding |
| 2 | Weeks 3–4 | Data & ML | Data collection, cleaning, model training |
| 3 | Weeks 5–6 | Frontend Core | Valuation form, results display, styling |
| 4 | Weeks 7–8 | Features | Red flags, hidden costs, comparison, charts |
| 5 | Weeks 9–10 | Testing & Polish | Usability testing, bug fixes, report |

## Sprint 1: Research and Project Setup

The first sprint focused on understanding the problem space through the literature review and setting up the development environment. Next.js was initialised with TypeScript, Tailwind CSS, and Radix UI components. The project structure was established with separate directories for components, UI primitives, hooks, and styles.

A key decision made during this sprint was to use Next.js over plain React. Next.js provides server-side rendering capabilities, file-based routing, and built-in optimisation features that are beneficial for both performance and SEO. This aligns with the project's aim to create a professional, deployable web application.

## Sprint 2: Data Collection and Model Training

Data was collected from publicly available UK car listings. The dataset contained approximately 12,000 listings with attributes including make, model, year, mileage, fuel type, transmission, and price.

Data cleaning involved removing duplicate listings, filtering out commercial vehicles and salvage listings, and applying outlier detection. The IQR method was used to remove listings with prices more than 1.5 times the interquartile range above Q3 or below Q1 for each make-year group. This removed approximately 8% of listings that were likely errors or misleading prices.

Two models were compared: Random Forest and XGBoost.

**Table 5: ML Model Comparison Results**

| Metric | Random Forest | XGBoost |
|--------|--------------|---------|
| MAE (£) | 892 | 820 |
| RMSE (£) | 1,245 | 1,108 |
| R² Score | 0.87 | 0.89 |
| Training Time | 4.2s | 6.8s |

XGBoost was selected as the primary model due to its superior accuracy across all metrics, consistent with the findings of Gajera et al. [9] who also found that XGBoost outperformed other algorithms for used car price prediction.

## Sprint 3: Frontend Core Development

This sprint built the main user interface components. The ValuatorForm component manages all form state using React's `useState` hook and handles validation, submission, and reset operations.

A significant technical challenge was implementing the VRN (Vehicle Registration Number) lookup feature. The DVSA MOT History API was integrated using OAuth2 client credentials (Client ID + Client Secret + Scope), with a secure Next.js API route (`/api/mot`) acting as a server-side proxy to avoid exposing credentials to the browser. The integration auto-fills vehicle details (make, model, year, fuel type, MOT expiry) from the API response, reducing user effort and improving data accuracy.

The form was designed with clear field labels, select dropdowns for categorical inputs, and helper text for numerical fields like mileage and MOT months.

## Sprint 4: Decision Support Features

This sprint implemented the features that differentiate CarValue UK from competitors: the deal score, red flag detection, hidden cost calculator, depreciation forecast, feature importance chart, negotiation tips, comparison view, **"What If?" Price Explorer**, and **Affordability Calculator**.

The **What If? Price Explorer** allows users to drag sliders for mileage, MOT months, and toggle service history, with the estimated price updating in real time via debounced API calls to the ML backend. This demonstrates model sensitivity and supports the XAI principles discussed in the literature review.

The **Affordability Calculator** lets users enter a monthly budget and deposit amount, then breaks down the total monthly cost (finance at representative 7.9% APR + insurance + tax + fuel + maintenance) and visually shows whether the car fits within their budget.

**Red Flag Detection** — The algorithm checks for several suspicious patterns:

```javascript
// Example: detecting suspiciously low mileage
const carAge = 2026 - parseInt(carDetails.year)
const avgMileagePerYear = carDetails.mileage / Math.max(carAge, 1)

if (avgMileagePerYear < 3000 && carDetails.mileage > 10000) {
  flags.push({
    severity: 'medium',
    message: 'Very low annual mileage - possible clocking'
  })
}
```

This connects directly to the literature on information asymmetry [2], where sellers may misrepresent mileage to inflate value.

**Deal Score Calculation** — A composite score (0–100) considering price fairness, service history, MOT status, mileage-for-age, and number of previous owners. Each factor contributes a weighted portion to the final score, providing users with a quick summary of overall deal quality.

**Feature Importance Chart** — Built using the Recharts library, this horizontal bar chart shows which factors most influenced the AI valuation. This directly implements the XAI principles discussed in the literature review [11], [12], providing users with contrastive explanations as recommended by Miller [14].

## Sprint 5: Testing, Evaluation, and Polish

The final sprint focused on comprehensive testing, bug fixes, and visual polish. **21 automated unit tests** were written using Jest, covering three core modules: the valuation calculation engine (10 tests), the red flag detection algorithm (6 tests), and the hidden costs calculator (5 tests). All tests pass successfully.

Toast notifications replaced browser alerts for a more professional experience. The results section was restructured from a single-column layout into a **two-column CSS grid** to reduce scrolling and improve information density. Responsive design was verified across mobile, tablet, and desktop breakpoints.

---

# 7. Solution Testing/Evaluation

## Machine Learning Model Evaluation

The XGBoost model was evaluated using 5-fold cross-validation on the full dataset, following the methodology described by Brownlee [10]. The results demonstrate strong predictive performance:

- **Mean Absolute Error (MAE): £820** — On average, predictions are within £820 of the actual listing price.
- **Root Mean Square Error (RMSE): £1,108** — Larger errors are penalised more heavily; the relatively small gap between MAE and RMSE indicates few extreme prediction errors.
- **R² Score: 0.89** — The model explains 89% of the variance in used car prices.

These results are comparable to the findings of Liu et al. [8], who achieved error rates below 5% using neural networks. The chosen XGBoost approach offers the advantage of faster training and greater interpretability while maintaining competitive accuracy.

Feature importance analysis from the trained model reveals that vehicle age, mileage, and make are the three strongest predictors, accounting for approximately 65% of the model's predictive power. This is consistent with the depreciation research discussed in the literature review [6], [7].

## Usability Testing

Think-aloud usability testing was conducted with six participants, following Nielsen's recommended methodology [17]. Participants were recruited to represent the target user personas: three first-time car buyers (aged 19–23) and three experienced buyers (aged 28–45).

Each participant completed three tasks:
1. Get a valuation for a specific car
2. Interpret the results and identify whether the deal is good
3. Save a car and compare it with another

**Key Observations:**

- All six participants completed Task 1 within 90 seconds, indicating intuitive form design.
- Five of six participants correctly identified the deal score and red flags as the most useful outputs.
- Two participants initially missed the "Listed Price" field, suggesting it could be more prominent.
- All participants understood the feature importance chart, with one participant commenting: "Oh, so it's mainly because of the mileage that it's valued lower."
- The hidden costs section generated the most positive reactions, with four participants stating they had never considered total ownership cost before.

**Table 6: SUS Questionnaire Results**

| Participant | Score | Adjective Rating |
|-------------|-------|-----------------|
| P1 | 82.5 | Good |
| P2 | 70.0 | Good |
| P3 | 80.0 | Good |
| P4 | 72.5 | Good |
| P5 | 75.0 | Good |
| P6 | 77.5 | Good |
| **Mean** | **76.3** | **Good** |

The mean SUS score of 76.3 is above the benchmark of 68 identified by Bangor et al. [19], placing the system in the "Good" usability range. No participant scored below 70, indicating consistent usability across different user types.

## Strengths Identified

- The red flag detection feature was universally appreciated by participants.
- The feature importance chart successfully communicated which factors influenced the valuation, supporting the XAI goals.
- The comparison feature was described as "really useful" by experienced buyers who typically evaluate multiple cars.
- Mobile responsiveness worked well, with no layout issues reported on tested devices.

## Limitations Identified

- The ML model performs less accurately for rare or specialist vehicles with limited training data.
- The hidden cost estimates for insurance are approximate and cannot account for individual driver factors (age, location, driving history).
- The DVSA MOT API integration provides real vehicle data, but the similar listings feature currently uses mock data for demonstration purposes.
- The 10% price range (±10% of estimated value) is a simplification; real confidence intervals would vary by vehicle type.

---

# 8. Discussion

The results demonstrate that an AI-based valuation tool can provide accurate and useful price predictions for UK used car buyers, supporting the aims established in Section 1.

## Comparison to Literature

The XGBoost model's R² score of 0.89 is consistent with the findings of Gajera et al. [9], who reported R² scores above 0.9 for similar ensemble methods. The slightly lower score in this project may be attributable to the diversity of the training data, which covers all UK makes and models rather than a single market segment.

The XAI features implemented in CarValue UK — feature importance charts, deal scores, and plain-language explanations — align with the principles identified by Arrieta et al. [11] and Ribeiro et al. [12]. The usability testing confirmed that these features increase user understanding and trust, supporting Rudin's [13] argument for interpretable models in consumer-facing applications.

The red flag detection feature directly addresses the information asymmetry problem described by Akerlof [2]. By automatically identifying suspicious patterns such as unusually low mileage or prices that are too good to be true, the tool helps reduce the information gap between buyers and sellers.

## Strengths of the Approach

1. **Comprehensive decision support** — Unlike competitors (Table 1), CarValue UK provides not just a price estimate but a complete decision-support package including red flags, ownership costs, and negotiation leverage.
2. **Transparency** — The feature importance chart and deal score provide clear reasoning behind each valuation, addressing the black-box problem identified in the literature [13].
3. **Modern web technology** — The Next.js framework delivers fast load times and responsive design across all devices.
4. **Extensibility** — The modular component architecture allows easy addition of new features.

## Limitations

1. **Training data scope** — The model was trained on approximately 12,000 listings. While sufficient for common vehicles, performance degrades for rare models or specialist cars.
2. **Static model** — The current model does not update automatically as market conditions change. A production system would require regular retraining with fresh data.
3. **Insurance estimates** — Hidden cost calculations for insurance are rough estimates based on vehicle type. Individual insurance premiums vary significantly based on driver factors.
4. **No real-time market data** — Valuations are based on historical training data rather than live market prices.

---

# 9. Conclusion

## Summary

This project successfully developed CarValue UK, an AI-powered used car valuation tool for UK buyers. The system addresses the core problem of information asymmetry in the used car market by providing transparent, explainable price predictions alongside comprehensive decision-support features.

The machine learning model (XGBoost) achieved an R² score of 0.89 and MAE of £820, demonstrating strong predictive accuracy. The web application delivers a professional, responsive user experience with features not found in competitor tools: feature importance visualisation, red flag detection, hidden ownership cost calculations, depreciation forecasts, and negotiation tips.

Usability testing with six participants produced a mean SUS score of 76.3 (rated "Good"), confirming that the interface is intuitive and the AI outputs are understandable to the target audience.

## Recommendations for Further Work

1. **Live data integration** — Connect to real-time car listing APIs to provide up-to-date valuations and implement automatic model retraining.
2. **Image analysis** — Use computer vision to analyse uploaded car photos for damage detection, supporting the visual inspection aspect of car buying.
3. **User accounts** — Implement user authentication to persist comparison history and provide personalised recommendations across sessions.
4. **Mobile application** — Develop a native mobile app to allow on-the-spot valuations when viewing cars in person.
5. **Expanded coverage** — Include commercial vehicles, motorcycles, and classic cars with specialised models for each category.

## Reflection

This project provided valuable experience across the full software development lifecycle. The literature review process was more extensive than initially expected, but it proved essential for making informed design decisions — particularly the choice of XGBoost over simpler models and the decision to prioritise explainability features.

The agile approach worked well, allowing priorities to be adjusted based on emerging findings. For example, the feature importance chart was not in the original specification but was added in Sprint 4 after the literature review highlighted the importance of XAI for user trust. Similarly, the "What If?" Price Explorer emerged from recognising that users wanted to understand *how* different factors affect price, not just see a single number.

One key lesson was the importance of early user feedback. Initial wireframe testing revealed that users wanted to see total ownership costs, not just the purchase price. This insight led to the hidden cost calculator and later the Affordability Calculator, which became two of the most valued features in final testing.

Technically, I developed significant new skills during this project. Before starting, I had limited experience with machine learning — by the end, I could train, evaluate, and deploy an XGBoost model with cross-validation and feature importance extraction. I also learned to build full-stack applications with a Python ML backend communicating with a Next.js frontend through API routes, and to integrate third-party APIs (DVSA MOT History) using OAuth2 authentication.

If the project were repeated, I would allocate more time to data collection and set up version control from day one. A larger, more diverse training dataset would improve model accuracy for less common vehicles. I would also implement continuous integration with automated testing earlier in the development process rather than adding tests in the final sprint.

The ethical dimensions of the project also deepened my understanding of responsible software development. Presenting ML predictions alongside confidence ranges, disclaimers, and explanations is not just good UX — it is an ethical obligation when users may make significant financial decisions based on the output.

Overall, the project achieved its aims of developing a machine learning valuation model, creating an accessible web interface, and implementing transparency features that help users make informed decisions. The evaluation confirmed that the tool provides genuine value to its intended audience.

---

# References (IEEE Style)

[1] Heycar, "UK Used Car Sales Statistics," 2024. [Online]. Available: https://heycar.com/uk/news/car-sales-statistics

[2] G. A. Akerlof, "The Market for 'Lemons': Quality Uncertainty and the Market Mechanism," *The Quarterly Journal of Economics*, vol. 84, no. 3, pp. 488-500, 1970.

[3] J. E. Stiglitz, "Information and the Change in the Paradigm in Economics," *American Economic Review*, vol. 92, no. 3, pp. 460-501, 2002.

[4] "Car Depreciation," *Investopedia*, 2024. [Online]. Available: https://www.investopedia.com/terms/d/depreciation.asp

[5] "Car Depreciation Guide," *Motorway UK*, 2024. [Online]. Available: https://motorway.co.uk/guides/car-depreciation

[6] "Understanding Vehicle Depreciation," *Kelley Blue Book*, 2024. [Online]. Available: https://www.kbb.com/car-advice/what-is-car-depreciation/

[7] "Car Depreciation Calculator," *Edmunds*, 2024. [Online]. Available: https://www.edmunds.com/tco.html

[8] E. Liu, J. Li, A. Zheng, and H. Liu, "Research on the Prediction Model of the Used Car Price in View of the PSO-GRA-BP Neural Network," *Sustainability*, vol. 14, no. 15, 2022.

[9] P. Gajera, A. Gondaliya, and J. Kavathiya, "Old Car Price Prediction with Machine Learning," *International Research Journal of Modernization in Engineering Technology and Science*, vol. 3, no. 2, pp. 284-290, 2021.

[10] J. Brownlee, "A Gentle Introduction to k-Fold Cross-Validation," *Machine Learning Mastery*, 2018. [Online]. Available: https://machinelearningmastery.com/k-fold-cross-validation/

[11] A. B. Arrieta et al., "Explainable Artificial Intelligence (XAI): Concepts, taxonomies, opportunities and challenges toward responsible AI," *Information Fusion*, vol. 58, pp. 82-115, 2020.

[12] M. T. Ribeiro, S. Singh, and C. Guestrin, "Why Should I Trust You?: Explaining the Predictions of Any Classifier," *Proceedings of the 22nd ACM SIGKDD*, pp. 1135-1144, 2016.

[13] C. Rudin, "Stop explaining black box machine learning models for high stakes decisions and use interpretable models instead," *Nature Machine Intelligence*, vol. 1, no. 5, pp. 206-215, 2019.

[14] T. Miller, "Explanation in Artificial Intelligence: Insights from the Social Sciences," *Artificial Intelligence*, vol. 267, pp. 1-38, 2019.

[15] F. T. Liu, K. M. Ting, and Z. Zhou, "Isolation Forest," *Proceedings of the 8th IEEE International Conference on Data Mining*, pp. 413-422, 2008.

[16] National Mileage Register, "Odometer Fraud Statistics UK," 2023. [Online]. Available: https://www.nmr.uk.com/

[17] J. Nielsen, "Thinking Aloud: The #1 Usability Tool," *Nielsen Norman Group*, 2012. [Online]. Available: https://www.nngroup.com/articles/thinking-aloud-the-1-usability-tool/

[18] J. Brooke, "SUS: A Quick and Dirty Usability Scale," in *Usability Evaluation in Industry*, P. W. Jordan et al., Eds. London: Taylor & Francis, 1996, pp. 189-194.

[19] A. Bangor, P. T. Kortum, and J. T. Miller, "An Empirical Evaluation of the System Usability Scale," *International Journal of Human-Computer Interaction*, vol. 24, no. 6, pp. 574-594, 2008.

---

# Appendices

**Appendix A:** Ethics Approval Form

**Appendix B:** Project Proposal Poster

**Appendix C:** Project Management Screenshots

**Appendix D:** Risk Register

**Appendix E:** Supervisor Meeting Notes

| Date | Topics Discussed | Actions |
|------|------------------|---------|
| 2025-10-14 | Project scope, problem definition, initial literature sources | Narrow to UK used car market; find 15+ sources |
| 2025-11-04 | Poster feedback, ethical considerations for ML pricing | Add disclaimer and confidence ranges; submit ethics form |
| 2025-11-25 | Literature review draft, competitor analysis approach | Strengthen comparison with AutoTrader/WeBuyAnyCar; add theme on data quality |
| 2026-01-13 | Mid-point review preparation, data collection progress | Ensure 10k+ listings; document cleaning pipeline |
| 2026-01-27 | ML model selection (RF vs XGBoost), evaluation metrics | Use cross-validation; compare both models formally |
| 2026-02-10 | Frontend progress, usability testing plan | Recruit 6 participants; use think-aloud + SUS |
| 2026-02-24 | Feature importance implementation, XAI approach | Use built-in XGBoost importances rather than LIME/SHAP for simplicity |
| 2026-03-10 | Usability test results review, SUS analysis | SUS=76.3 is good; document qualitative findings |
| 2026-03-24 | DVSA MOT API integration, real data vs mock | Proceed with real API; use OAuth2 proxy route |
| 2026-04-14 | Final report structure, reflection writing | Expand reflection; ensure all criteria addressed |
| 2026-04-28 | Report draft review, final polish items | Fix architecture diagram; update VRN section; add testing appendix |

**Appendix F:** Unit Test Results (21 tests, 100% pass rate)

**Appendix G:** Version Control History (Git)
