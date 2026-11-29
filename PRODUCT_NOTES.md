# Product notes

## Who uses it, and when
A contract manager at a delegated water operator, or the person at a collectivité who fills SISPEA, in the weeks before 31 March 2027. That is the last day to enter 2024 data before the agencies apply the maximum coefficient to the 2026 fee.

## What they do today
They open the SISPEA simulator for one collectivité at a time, after logging in. An operator with hundreds of contracts has no list of which clients will pay the maximum and why. The national SISPEA report gives coverage rates but no count of services at risk.

## What they can do after one use
Sort their contracts by euros at stake, see the exact SISPEA codes that are blank, and know whether entering 0 is safe. For services with complete data, see whether asset records or losses drive the fee, and how many m³ of losses stand between them and the full score.

## Why the official tools don't do this
The simulator is per collectivité and private. Its result is not sent to the agency. There is no export and no view across services or operators.

## Data
SISPEA 2024 and 2023 drinking-water extracts (OFB, open data). Agency base rates from Journal officiel notices. Formula from décret n° 2024-787.

## How we would know it helped
The share of a portfolio's services with blank fields before and after 31 March 2027, and the change in the coefficients councils vote for 2027.

## Test with real users (not done yet)
Show it to three to five people: two contract or data managers at operators, two staff at intercommunal water services, and one person at a département or DDT who checks SISPEA. Questions for each:
1. Which of your services does the list show, and is the blank field really blank in your contributor space?
2. Would you act on the next action as written? What would you change first?
3. Is the euro figure the number your council looks at, or something else?
Write down what each person says before changing the tool.

## Week one at an operator
SAUR announced a Foundry and AIP partnership with Palantir for contract management on 19 Feb 2025 (Business Wire). At an operator like that: the head of contract management decides who gets a call before 31 March 2027; contract managers and SISPEA contributors act. Join the contract register to SISPEA entity IDs and to the data behind the annual delegate report. Days 1 and 2, check ten blanks with two contract managers and one contributor. Days 3 and 4, rerun one region on their own data and compare three clients with the simulator. Day 5, a 30-minute session with the regional team. After the week, each contract manager has a client list with codes to enter, euros at stake and the deadline.

## How it would run as a deployment
- Data: the operator's own SISPEA entries under its mandate and its contract register, not the open extract.
- Refresh: a weekly rerun of the coefficient per service until 31 March 2027.
- Users: regional contract managers review the list each Monday; SISPEA contributors enter the codes it names.
- Training: one hour for the contributors on the 16 fields and the safe-zero rule.
- Adoption metric: 90 % of the portfolio's blank fields closed by 15 March 2027, checked against the simulator for a sample of clients.

## Risks
- The open extract lags the contributor space by months, so some blanks are already fixed.
- The decree (art. D. 213-48-26) gives a missing indicator its default value. OFB and agency guidance say a missing datum means the maximum coefficient. A milder reading counts blank fire or export volumes as 0. The tool shows all three. Which one the agencies apply in 2027 is open.
- A large service with no data can dominate a département total.

## Out of scope
Wastewater (the separate assainissement performance fee), overseas offices de l'eau, the water consumption fee.
