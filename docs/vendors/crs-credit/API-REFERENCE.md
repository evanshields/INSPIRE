# CRS Credit API Reference

**Vendor:** CRS Credit (eCredit Data API v1)
**Documentation:** https://crscreditapi.redoc.ly/
**Support:** support@crscreditapi.com
**Last Reviewed:** 2026-03-16

> Response schemas are documented as "subject to change based on customer's unique order configuration or due to API changes made by our data providers." Re-verify against the live docs before building integrations.

---

## Table of Contents

1. [Authentication](#1-authentication)
2. [Environments & General Info](#2-environments--general-info)
3. [Equifax (Consumer Credit)](#3-equifax-consumer-credit)
4. [Experian (Consumer Credit + Business + Identity/Fraud)](#4-experian-consumer-credit--business--identityfraud)
5. [TransUnion (Consumer Credit + Identity/Fraud)](#5-transunion-consumer-credit--identityfraud)
6. [LexisNexis (Business Verification, Alt Credit, Public Records, Compliance)](#6-lexisnexis-business-verification-alt-credit-public-records-compliance)
7. [CIC (Criminal & Eviction Records)](#7-cic-criminal--eviction-records)
8. [PitchPoint (Public Records, Property, Foreclosure)](#8-pitchpoint-public-records-property-foreclosure)
9. [Data Furnishing (Metro 2)](#9-data-furnishing-metro-2)
10. [System / Retention Endpoints](#10-system--retention-endpoints)
11. [Key Integration Notes](#11-key-integration-notes)

---

## 1. Authentication

**Method:** Username/password login returning a Bearer token.

### Login

```
POST /users/login
```

**Request:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "id": "string",
  "clientName": "string",
  "clientNumber": "string",
  "name": "string",
  "email": "string",
  "roles": ["string"],
  "enabled": true,
  "token": "string",
  "expires": 3600,
  "refreshToken": "string"
}
```

### Token Refresh

```
POST /users/refresh-token
```

**Request:**
```json
{
  "refreshToken": "string"
}
```

**Response:** Same structure as login.

### Usage

All product endpoints require the token in the Authorization header:

```
Authorization: Bearer {token}
```

**Credentials:** Contact CRS sales (support@crscreditapi.com) to obtain account credentials. No self-service signup.

---

## 2. Environments & General Info

| Item | Details |
|------|---------|
| API Name | eCredit Data API v1 |
| Base URL | Provided in Postman collection from CRS sales |
| Formats | JSON and XML (both request and response) |
| Sandbox | Available via Swagger UI; **never use real identities** -- use only provided test data |
| Production | No testing permitted in production |
| PDF Pattern | Two-step: (1) request JSON report, save `RequestID` header, (2) use RequestID to fetch PDF |
| Async Products | CIC Criminal/Eviction use POST-then-poll pattern |

---

## 3. Equifax (Consumer Credit)

### 3.1 Credit Report (JSON)

```
POST /equifax/credit-report/{option}
```

**Product Code:** EQF1001

**Path Parameter:** `{option}` -- customer-specific config value from CRS

**Request Body:**

| Field | Type | Max | Required | Notes |
|-------|------|-----|----------|-------|
| firstName | string | 15 | Yes | |
| lastName | string | 25 | Yes | |
| middleName | string | - | No | |
| suffix | string | - | No | |
| ssn | string | 9 | No | Digits only |
| dob | string | - | No | |
| age | string | - | No | |
| phone | string | - | No | |
| houseNumber | string | - | No | |
| quadrant | string | - | No | |
| streetName | string | - | No | |
| streetType | string | - | No | |
| apartmentNumber | string | - | No | |
| city | string | 20 | Yes | |
| state | string | 2 | Yes | |
| zip | string | 9 | No | |
| occupation | string | - | No | |
| employerName | string | - | No | |

**Response includes:** `pdfReportId`, `data` object with subject identity, addresses, employment, bankruptcies, collections, alert codes

**Response Header:** `RequestID` -- save this for PDF retrieval

### 3.2 Credit Report (PDF)

```
POST /equifax/custom-credit-report/{requestId}/{config}
```

**Product Code:** PDFEQF1001

Uses the `RequestID` from step 1.

> Note: Equifax Business Principal Report uses the same consumer credit report endpoint.

---

## 4. Experian (Consumer Credit + Business + Identity/Fraud)

### 4.1 Consumer Credit Report (JSON)

```
POST /experian/credit-profile/credit-report/basic/{config}
```

**Product Code:** EXP1001

**Request Body:**

| Field | Type | Max | Required | Notes |
|-------|------|-----|----------|-------|
| firstName | string | 20 | Yes | |
| lastName | string | 32 | Yes | |
| middleName | string | - | No | |
| nameSuffix | string | - | No | Enum: Sr, Jr, III, IV, V, VI, VII, VIII, IX, X |
| ssn | string | 4-11 | No | Supports last-4 or full-9 |
| dob | string | - | No | |
| phone | string | - | No | |
| street1 | string | 48 | Yes | |
| city | string | 28 | Yes | |
| state | string | 2 | Yes | |
| zip | string | 5-10 | Yes | |

**Response includes:** `headerRecord`, `addressInformation`, `consumerIdentity`, `inquiry`, `publicRecord`, `summaries`, `fraudShield`, `employmentInformation`, `mla/ofac`

### 4.2 Consumer Credit Report (PDF)

```
POST /experian/credit-profile/custom-credit-report/pdf/{requestId}/{config}
```

Uses the `RequestID` header from step 1.

### 4.3 Precise ID Standalone (Fraud/Identity)

```
POST /experian/cc2/{option}
```

**Product Code:** EXP3002

Same request body as consumer credit. Response includes:

| Field | Description |
|-------|-------------|
| initialDecision | Initial fraud decision |
| finalDecision | Final fraud decision |
| preciseIDScore | Overall identity score |
| preciseMatchScore | Match quality score |
| validationScore | Data validation score |
| verificationScore | Identity verification score |
| fpdScore | First-party fraud score |
| kbaScore | Knowledge-based auth score |
| reasons[] | Decision reason codes |
| ofacValue | OFAC screening result |
| ofacCount | OFAC match count |

### 4.4 Precise ID + OTP Verification

**Step 1:** Request OTP

```
POST /experian/cc2/{option}/otp
```

**Product Code:** EXP3003

Response adds: `sessionId`, `oneTimePasscode`, `oneTimePasscodeSent`

**Step 2:** Verify OTP

```
POST /experian/cc2/{option}/otp
```

Request body:
```json
{
  "sessionId": "string",
  "code": "string"
}
```

Response adds: `oneTimePasscodeMatch`

### 4.5 Precise ID + OTP + KBA (Knowledge IQ)

```
POST /experian/cc2/{option}/kiq
```

**Product Code:** EXP3004

Additional request fields: `riskStrategyNumber`, `languageCode`, `championChallengerRandomNumber`, `outWalletQuestionsRequest`, `sessionId`, `answers` (outWalletAnswer1-8)

Response adds: `questions[]` for KBA challenge

### 4.6 Business Search (BusinessIQ)

```
POST /ccc/exp/search
```

**Product Code:** EXP2002

**Request Body:**

| Field | Type | Required |
|-------|------|----------|
| name | string | Yes |
| city | string | No |
| state | string | No |
| street | string | No |
| zip | string | No |
| phone | string | No |
| taxId | string | No |

**Response:** Array of matches with `bin` (Business Identification Number), `businessName`, `phone`, `address`, `numberOfTradelines`, various indicators

### 4.7 Intelliscore+ (Business Scoring)

```
POST /ccc/exp/score
```

**Product Code:** EXP2002

**Request Body:**
```json
{
  "bin": "string"
}
```

Uses the BIN from business search. Response includes: `businessNameAndAddress[]`, `intelliscoreScoreInformation[]`, `intelliscoreFactors[]`, `executiveElements` (bankruptcies, liens, judgments, trade data, UCC filings)

### 4.8 Additional Experian Business Products

These are available via the API (product codes assigned) but endpoint details are provided in the CRS Postman collection:

| Product Code | Product |
|-------------|---------|
| EXP2003 | Business Aggregates |
| EXP2004 | Bankruptcies |
| EXP2005 | Collections |
| EXP2006 | Compliance Insight |
| EXP2007 | Business Contacts |
| EXP2008 | Corporate Linkage |
| EXP2009 | Corporate Registrations |
| EXP2011 | Business Facts |
| EXP2012 | Fraud Shields |
| EXP2013 | Government Details |
| EXP2014 | Headers |
| EXP2015 | IST Watch |
| EXP2017 | Judgments |
| EXP2019 | Liens |
| EXP2021 | Premier Profile |
| EXP2022 | Quick Search |
| EXP2023 | Reverse Address |
| EXP2024 | Reverse Phone |
| EXP2025 | Reverse Tax ID |
| EXP2026 | Risk Dashboards |
| EXP2030 | Trades |
| EXP2031 | UCC Filings |
| EXP3203 | Reverse Phone Append |

---

## 5. TransUnion (Consumer Credit + Identity/Fraud)

### 5.1 Consumer Credit Report (JSON)

```
POST /transunion/credit-report/basic/{config}
```

**Product Code:** TUC3002

**Request Body:** Same structure as Experian consumer (firstName, lastName, street1, city, state, zip required; middleName, nameSuffix, dob, ssn, phone optional with same constraints).

### 5.2 Consumer Credit Report (PDF)

```
POST /transunion/custom-credit-report/pdf/{requestId}/{config}
```

**Product Code:** TUC1001

Uses RequestID from step 1.

### 5.3 TruValidate Identity Verification

```
POST /transunion/identity-manager-verification/basic/{config}
```

**Product Code:** TUC3002

Same request body as consumer credit. Response content types: application/json, application/xml, text/html, text/properties, application/pdf

### 5.4 Additional TransUnion Identity Products

| Product Code | Product |
|-------------|---------|
| TUC3002 | ID Search (name/SSN search, returns up to 8 matches) |
| TUC3004 | TruValidate with Mobile OTP |
| TUC3004 | TruValidate with Mobile OTP + KBA |

---

## 6. LexisNexis (Business Verification, Alt Credit, Public Records, Compliance)

### 6.1 Business InstantID (JSON)

```
POST /vfps/biid2
```

**Product Code:** LNR2002

**Request Body:**
```json
{
  "user": { ... },
  "BIID20Options": { ... },
  "BIID20SearchBy": {
    "companyName": "string",
    "address": { ... },
    "phone": "string",
    "fein": "string",
    "authorizedRep": {
      "firstName": "string",
      "lastName": "string",
      "address": { ... },
      "dob": "string",
      "ssn": "string",
      "driverLicense": "string",
      "phone": "string",
      "email": "string"
    }
  }
}
```

**Response:** `header` (status, message, queryId, transactionId, exceptions[], disclaimers), `result` (numberValidAuthRepsInput, inputEcho, companyResults with 0-50 risk verification index)

### 6.2 Business InstantID (PDF)

```
POST /vfps/biid2-pdf
```

**Product Code:** LNR2002

### 6.3 Consumer InstantID (Identity Verification)

```
POST /instant-id/{config}
```

**Request Body:**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| firstName | string | Yes | |
| lastName | string | Yes | |
| middleName | string | No | |
| streetAddress | string | No | |
| city | string | No | |
| state | string | No | 2 chars |
| zipCode | string | No | 5 digits |
| ssn | string | No | 4 or 9 digits |
| dateOfBirth | string | No | |
| homePhone | string | No | |
| workPhone | string | No | |
| driverLicenseNumber | string | No | |
| driverLicenseState | string | No | |

### 6.4 Consumer InstantID (PDF)

```
POST /instant-id/pdf/{requestId}
```

### 6.5 RiskView (Alternative Credit Data)

```
POST /riskview/basic/data        # Data only (LNR4001)
POST /riskview/basic             # Data + PDF (LNR4002)
POST /riskview/basic/pdf         # PDF only (LNR4004)
```

**Request Body:** Same consumer fields (firstName, lastName, street1, city, state, zip required).

**Response includes:** `uniqueId`, `inputEcho`, `models[]` (scores), `attributesGroup[]`, `alerts[]`, `report` (address histories, stability metrics)

### 6.6 RiskView Liens & Judgments (PDF)

```
POST /riskview/liens-and-judgements/pdf/{config}
```

**Product Code:** LNR4003

### 6.7 Bankruptcy Search & Report

```
POST /bankruptcys      # Search (LNR4305)
POST /bankruptcyr      # Report retrieve (LNR4306)
```

**Request:** Three objects -- `user`, `searchBy`, `options` (schema types per product)

### 6.8 Liens & Judgments Search & Report

```
POST /ljs              # Search (LNR4302)
POST /ljr              # Report retrieve (LNR4005)
```

### 6.9 Motor Vehicle Search & Report

```
POST /mvs              # Search (LNR4303)
POST /mvr              # Report retrieve (LNR4304)
```

### 6.10 Bridger Insight XG (AML/BSA/OFAC Compliance)

```
POST /xgs/search/{config}
```

**Product Code:** LNR4201

**Request Body:**
```json
{
  "glbPurpose": "enum (null, 0-12)",
  "dlPurpose": "enum (0-6)",
  "searchType": "NMS_PEP_OFAC_SANC | List Screening",
  "input": {
    "blockID": "string",
    "records": [{
      "entity": { ... },
      "name": { ... },
      "address": { ... },
      "phone": { ... },
      "ids": { ... }
    }]
  }
}
```

**Response includes:** `blockID`, `clientReference`, `records.resultRecord[]` with `fraudPoint`, `instantIDBusiness`, `syntheticIdentityIndex`, `stolenIdentityIndex`, `manipulatedIdentityIndex`, `redFlags[]`, `riskIndicators[]`

---

## 7. CIC (Criminal & Eviction Records)

**Pattern:** Asynchronous -- POST to create request, then poll GET to retrieve results. Some counties require manual searches with extended timelines and additional fees.

### 7.1 Criminal Report

**Request:**
```
POST /criminal/new-request        # Product Code: CIC4002
```

**Retrieve:**
```
GET /criminal/get-response/{id}
```

**PDF:**
```
GET /criminal/new-pdf-request/{id}
```

### 7.2 Eviction Report

**Request:**
```
POST /eviction/new-request
```

**Retrieve:**
```
GET /eviction/get-response/{id}
```

**PDF:**
```
GET /eviction/new-pdf-request/{id}
```

### 7.3 Request Body (shared for Criminal & Eviction)

```json
{
  "reference": "string",
  "subjectInfo": {
    "last": "string",
    "first": "string",
    "middle": "string",
    "dob": "string (MM-DD-YYYY)",
    "ssn": "string",
    "houseNumber": "string",
    "streetName": "string",
    "city": "string",
    "state": "string",
    "zip": "string"
  },
  "coverageCheckDisabled": false,
  "propertyZip": "string",
  "responseID": "string"
}
```

> **Date format:** CIC uses `MM-DD-YYYY`, unlike other providers which use `YYYY-MM-DD`

### 7.4 Criminal Response

`orderResponse` (message, reference, responseID), `cicCriminal.candidates[]` with offenses including: caseType, arrestDate, sentenceLength, disposition, convictionDate, court, statute, plea, fines, warrantDate

---

## 8. PitchPoint (Public Records, Property, Foreclosure)

### 8.1 BLJ (Bankruptcies, Liens, Judgments) -- FCRA

```
POST /pp/fcrablj/{config}            # Full report (JSON + PDF) -- PPS4003
POST /pp/fcrablj/data/{config}       # Data only
POST /pp/fcrablj/pdf/{config}        # PDF only
```

### 8.2 BLJ -- GLB

```
POST /pp/glbblj/{config}             # Full report -- PPS4004
POST /pp/glbblj/data/{config}        # Data only
POST /pp/glbblj/pdf/{config}         # PDF only
```

> **FCRA vs GLB:** Choose based on your permissible purpose authorization. FCRA for credit decisions, GLB for other financial purposes.

### 8.3 Foreclosure

```
POST /pp/foreclosure/{config}        # Full report -- PPS4008
POST /pp/foreclosure/data/{config}   # Data only
POST /pp/foreclosure/pdf/{config}    # PDF only
```

### 8.4 Property Reports

```
POST /pp/property/data/{config}      # Data (XML) -- PPS4104
POST /pp/property/pdf/{config}       # PDF -- PPS4105
```

### 8.5 PitchPoint Request Body (shared structure)

```json
{
  "transactionID": "string",
  "correlationID": "string",
  "meta": {
    "customerCode": "string",
    "loanNumber": "string"
  },
  "preferences": [],
  "terms": {
    "person": {
      "firstName": "string",
      "middleName": "string",
      "lastName": "string",
      "ssn": "string",
      "dob": "string",
      "yob": "string",
      "gender": "string",
      "homePhone": "string",
      "residences": [],
      "employers": [],
      "bankAccounts": [{
        "routingNumber": "string",
        "accountNumber": "string"
      }],
      "declarations": {
        "// boolean legal/financial indicators"
      }
    },
    "property": {
      "address": {
        "streetNumber": "string",
        "streetName": "string",
        "city": "string",
        "state": "string",
        "zip": "string"
      },
      "supplementaryId": "string",
      "assessorsParcelNumber": "string",
      "countyFIPSCode": "string",
      "saleDate": "string",
      "saleAmount": "string",
      "propertyUsage": "string",
      "propertyType": "string"
    }
  }
}
```

---

## 9. Data Furnishing (Metro 2)

A separate REST API subsystem for reporting credit history to bureaus using Metro 2 standards.

**Three-step workflow:**

1. **Create Consumer profiles** -- name, address, employer
2. **Add Account details** -- account type, numbers, payment terms
3. **Submit Payment Reports** -- payment history, status, transactions

> Detailed endpoint documentation provided separately by CRS in Postman collection.

---

## 10. System / Retention Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | List users (id, clientName, clientNumber, name, email, roles, enabled) |
| GET | `/users/retention/{id}` | Retrieve retention log (raw request/response, CRS standard format) |
| GET | `/users/retention/{id}/request` | Retrieve retention log details |
| GET | `/users/retention-pdf/{id}` | Retrieve retention PDF |
| GET | `/users/retention-consumer-copy/{id}` | PDF consumer copy of retention data |
| GET | `/sys/health` | System health check |

---

## 11. Key Integration Notes

### Two-Step PDF Pattern

For all credit reports (Equifax, Experian, TransUnion):

1. POST to the JSON credit report endpoint
2. Capture the `RequestID` **response header** (not body)
3. POST to the PDF endpoint using that RequestID

### Config/Option Path Parameters

Most endpoints have `{config}` or `{option}` path parameters. These are **customer-specific values** provided in the CRS Postman collection. They control which product configuration is returned.

### Date Formats

| Provider | Format |
|----------|--------|
| Most providers | `YYYY-MM-DD` (ISO) |
| CIC Criminal/Eviction | `MM-DD-YYYY` |

### SSN Handling

- Generally 4-11 characters
- Supports both last-4 and full-9 digit formats
- Digits only (no dashes)

### Name Suffix Enum

Standardized across providers: `Sr`, `Jr`, `III`, `IV`, `V`, `VI`, `VII`, `VIII`, `IX`, `X`

### State Codes

Always 2-character US state abbreviations.

### Webhooks

None. All interactions are synchronous request/response except CIC (async polling).

### Rate Limits

Not documented. Governed by commercial agreement with CRS.

### Error Handling

- LexisNexis: `header.exceptions[]` with `source`, `code`, `location`, `message`
- CIC: `errorMessage` and `errorCode` in response body
- Others: Standard HTTP status codes (no formal error catalog published)

---

## Product Code Quick Reference

| Code | Provider | Product |
|------|----------|---------|
| EQF1001 | Equifax | Consumer Credit Report |
| PDFEQF1001 | Equifax | Consumer Credit Report PDF |
| EXP1001 | Experian | Consumer Credit Report |
| EXP2002 | Experian | BusinessIQ (Search + Intelliscore) |
| EXP3002 | Experian | Precise ID Standalone |
| EXP3003 | Experian | Precise ID + OTP |
| EXP3004 | Experian | Precise ID + OTP + KBA |
| TUC1001 | TransUnion | Consumer Credit Report PDF |
| TUC3002 | TransUnion | Consumer Credit Report / ID Search / TruValidate |
| TUC3004 | TransUnion | TruValidate + Mobile OTP / KBA |
| LNR2002 | LexisNexis | Business InstantID |
| LNR4001 | LexisNexis | RiskView Data |
| LNR4002 | LexisNexis | RiskView Data + PDF |
| LNR4003 | LexisNexis | RiskView Liens & Judgments PDF |
| LNR4004 | LexisNexis | RiskView PDF Only |
| LNR4005 | LexisNexis | Liens & Judgments Report |
| LNR4201 | LexisNexis | Bridger Insight XG (AML/OFAC) |
| LNR4302 | LexisNexis | Liens & Judgments Search |
| LNR4303 | LexisNexis | Motor Vehicle Search |
| LNR4304 | LexisNexis | Motor Vehicle Report |
| LNR4305 | LexisNexis | Bankruptcy Search |
| LNR4306 | LexisNexis | Bankruptcy Report |
| CIC4002 | CIC | Criminal Report |
| PPS4003 | PitchPoint | BLJ FCRA |
| PPS4004 | PitchPoint | BLJ GLB |
| PPS4008 | PitchPoint | Foreclosure |
| PPS4104 | PitchPoint | Property Data (XML) |
| PPS4105 | PitchPoint | Property PDF |

---

## USDV Capital Relevant Products (Lending Use Cases)

For our commercial real estate lending workflow, the most relevant products are:

| Need | Recommended Product | Code |
|------|-------------------|------|
| **Borrower credit pull** | Tri-merge (all 3 bureaus) or single-bureau pull | EQF1001, EXP1001, TUC3002 |
| **Background check** | CIC Criminal + LexisNexis InstantID | CIC4002 + LNR2002 |
| **Identity verification** | Experian Precise ID or TransUnion TruValidate | EXP3002 or TUC3002 |
| **Business verification** | LexisNexis Business InstantID | LNR2002 |
| **OFAC/AML screening** | Bridger Insight XG | LNR4201 |
| **Property data** | PitchPoint Property Report | PPS4104/PPS4105 |
| **Liens & judgments** | PitchPoint BLJ (FCRA) or LexisNexis | PPS4003 or LNR4302 |
| **Foreclosure check** | PitchPoint Foreclosure | PPS4008 |
| **Alternative credit** | LexisNexis RiskView | LNR4001 |
