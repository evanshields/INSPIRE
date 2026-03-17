# CRS Credit API — Sandbox Test Data

Reference for all CRS products with their correct sandbox test identities and verified results.
Tested: 2026-03-17 against `api-sandbox.stitchcredit.com`

## Credit Reports (Per-Bureau Test Identities)

| Bureau | Name | SSN | DOB | Address | City | State | Zip |
|--------|------|-----|-----|---------|------|-------|-----|
| **Equifax** | ABBXAQH M ZELUWH | 666001613 | 1979-10-06 | 995 XKTTGIHVLP XRDS | San Bernardino | CA | 92577 |
| **Experian** | ANDERSON LAURIE | 666455730 | — | 9817 LOOP BLVD APT G | California City | CA | 935051352 |
| **TransUnion** | ZELNINO XX WINTER | 666125812 | — | 760 W SPROUL RD | Fantasy Island | IL | 60750 |

**Important:** Each bureau requires its own test person. Using the wrong SSN for a bureau will produce errors (e.g., "Deceased File" on Experian).

## Background Verification Test Identities

| Product | Name | SSN | DOB | Address | City | State | Zip |
|---------|------|-----|-----|---------|------|-------|-----|
| **Criminal (CIC)** | Jonathan Consumer | 666-44-3321 | 01-01-1982 | 1803 Norma | Cottonwood | CA | 91502 |
| **Eviction (CIC)** | Harold Chuang | 666-44-3321 | 01-01-1982 | 1803 Norma | Cottonwood | CA | 91502 |
| **OFAC (SDN)** | Shariff Omar Mohammed | — | 1970-08-01 | — | — | — | — |
| **Global Watchlist** | Shariff Omar Mohammed | — | 1970-08-01 | — | — | — | — |
| **Lien/Judgment** | LANE BAIRD Z | 35111044 | — | 235 CHESTNUT ST | Bristol | RI | 02809 |
| **Bankruptcy** | Peter Hill | 482800058 | — | 7545 W SWEETWATER AVE | Peoria | AZ | 95381 |
| **Motor Vehicle** | ONEIDA THOMAS Z | 050110265 | — | — | — | — | — |

## PitchPoint Test Identities

| Product | Test Data |
|---------|-----------|
| **BLJ (FCRA)** | Kelly Russell, SSN: 000111000 |
| **Foreclosure** | Laura Juarez, SSN: 555110697, DOB: 02/13/1971 |
| **Property** | 19 Brisa Del Lago, Rancho Santa Margarita, CA 92688 |

## Verified Test Results (2026-03-17)

| # | Product | Endpoint | Status | Result |
|---|---------|----------|--------|--------|
| 1 | Equifax Credit | `/equifax/credit-report/efx-prequal-fico9` | **Pass** | FICO 9: 679 |
| 2 | Experian Credit | `/experian/credit-profile/credit-report/basic/exp-prequal-fico9` | **Pass** | FICO 9: 644, 17 tradelines |
| 3 | TransUnion Credit | `/transunion/credit-report/basic/tu-prequal-fico9` | **Pass** | Regular hit |
| 4 | Criminal | `/criminal/new-request` | **Pass** | 2 candidates (sex offender + felony) |
| 5 | Eviction | `/eviction/new-request` | **Pass** | 3 eviction records |
| 6 | OFAC (SDN only) | `/gwls/ofac` | **Pass** | 1 SDN match, score 1.0 |
| 7 | Global Watchlist | `/gwls` | **Pass** | 14 records across UN, UK, EU, OFAC |
| 8 | Lien/Judgment Search | `/ljs` | **Pass** | 0 records (clean response) |
| 9 | Bankruptcy Search | `/bankruptcys` | **Pass** | 1 record (Boyle Truly Press Service) |
| 10 | Bankruptcy Report | `/bankruptcyr` | **Pass** | Full Ch.7 filing detail |
| 11 | PitchPoint BLJ | `/pp/fcrablj` | **Pass** | XML + PDF attachments |
| 12 | PitchPoint Foreclosure | `/pp/foreclosure` | **Pass** | XML report + PDF |
| 13 | PitchPoint Property | `/pp/property` | **Pass** | XML report + 58KB PDF |
| 14 | Motor Vehicle Search | `/mvs` | **Not enabled** | CRS102: product not configured on sandbox |

## OFAC Additional Parameters

The OFAC-only endpoint (`/gwls/ofac`) requires: `name.full`, `dob`, `threshold`, `returnCount`, `startingRecord`, `birthYearRadius`.

The full Global Watchlist (`/gwls`) additionally requires: `glbPurpose`, `dlpurpose`, `watchListStr: "ALL"`, `searchType: "B"`, and optional `country`.

## Notes

- Sandbox URL: `https://api-sandbox.stitchcredit.com/api` (the `/api` base path is required)
- All sandbox SSNs use the `666-xx-xxxx` range (except PitchPoint which uses `000` and `555` prefixes)
- Postman collection: `usdv-capital-inc-20260316-CRS-Sandbox (1).json` in this directory
- Motor Vehicle product needs CRS support to enable on the sandbox account
- Bankruptcy Report requires a `businessId` from a prior Bankruptcy Search result
- Lien/Judgment Report (`/ljr`) requires a `uniqueId` from a prior Search result
