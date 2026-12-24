# Source audit: all 85 lists, checked against their sources

Checked Dec 23, 2026 (job 020, lane ck7). I changed no data. Every fix is in [SOURCE-AUDIT-FIXES.md](SOURCE-AUDIT-FIXES.md).
**Update, same day (job 030):** all 14 fixes are in the data now. The numbers below are from before them.

## The result

| What I checked | Result |
|---|---|
| Lists covered | 85 of 85 (6,150 rows, 48 states + DC + the federal list) |
| Links | 100 of 100 load (HTTP 200) |
| Lists with no failed row in the sample | 82 of 85. 3 fail |
| Rows compared with the source | 420 (5 per list; three lists have only 3 or 4 rows) |
| Rows that pass | 408. 17 of them are named by reference (see below) |
| Rows that fail | 3 |
| Rows I can't check | 9 |
| Rows that never reached the app | at least 135, in 43 lists |
| Dates | 48 the same, 33 lists print no date and our data says so, 3 have an older or unrelated date worth a note, 1 needs a fix |

**The sample does not catch missing plants.** It only tests rows we have. So I also compared the import with the app's data:

- **At least 135 rows in 43 lists were read from the source but never reached the app** (48 of them are on law lists). Example: West Virginia's law names 15 plants, and 4 are missing. That is fix 1.
- **Wisconsin also left plants out on purpose.** 61 of its 186 plants are missing. 20 of those were already on the list before 2027, and Japanese barberry is one of them. That is fix 2.

This only finds plants the import read. I didn't count plants the import itself may have missed on the other lists.

**A pass is about the row, not the whole list.** Some lists that pass here still have a fix from the wider look. The last column gives the fix number.

## Rows that fail

All three have the same cause: the list names one subspecies or variety, and our row covers the whole species with no note.

| List | Plant code | What our row prints | Why |
|---|---|---|---|
| 7 CA | PHAU7 | Phragmites australis subsp. altissimus | The list names only Phragmites australis subsp. altissimus. Our row covers every common reed. |
| 60 OH | PHAU7 | Phragmites australis | The list prints Phragmites australis subsp. australis. Our row says the whole species. |
| 67 SC | CIRE3 | Citrus reticulata var. unshu | The list names only Citrus reticulata var. unshu. Our row covers every Citrus reticulata. |

## Rows I can't check

| List | Plant code | What our row prints | Why |
|---|---|---|---|
| 4 AR | SOTE3 | Thistle (Carduus, Cirsium, Onopordum, Silybum, Scolymus, Salsola, and other genera) | The rule names a group, not this plant. Our row's own note says so. |
| 4 AR | ECRI | Thistle (Carduus, Cirsium, Onopordum, Silybum, Scolymus, Salsola, and other genera) | The rule names a group, not this plant. Our row's own note says so. |
| 4 AR | CECA5 | Thistle (Carduus, Cirsium, Onopordum, Silybum, Scolymus, Salsola, and other genera) | The rule names a group, not this plant. Our row's own note says so. |
| 12 DC | LOBE | Bush Honeysuckles (Lonicera spp.) | The rule names a group, not this plant. Our row's own note says so. |
| 42 MT | TAMAR2 | Tamarix spp. | The common name is on the page. No scientific name is printed there. |
| 42 MT | BUUM | Butomus umbellatus | The common name is on the page. No scientific name is printed there. |
| 42 MT | CHJU | Chondrilla juncea | The common name is on the page. No scientific name is printed there. |
| 42 MT | VEDU | Ventenata dubia | The common name is on the page. No scientific name is printed there. |
| 79 WA | CENI2 | Centaurea nigra | The page prints “black” knapweed. No scientific name is printed there. |

## Every list

"Missing" = rows read from the source that have no row in the app (Wisconsin has 58 more, see fix 2).
"Date check": *same* = the source shows the date in our data. *none* = the source prints no list date, and our data says "not printed".
"By reference" = the state's page doesn't print the plant. It takes in the federal list (7 CFR 360.200), and I found the plant there.

| # | State | List | Rows | Missing | Link | Date in our data | Date check | 5-row check | Result | Fix |
|--:|---|---|--:|--:|---|---|---|---|---|---|
| 1 | AK | Alaska 11 AAC 34.020 Prohibited & Restricted Noxious Weeds | 25 |  | [200](https://plants.alaska.gov/invasives/pdf/noxious-weeds.pdf) | not printed | see note: Page history ends “am 10/28/83”. Ours: not printed | 5 pass | pass |  |
| 2 | AK | Alaska Center for Conservation Science Non-Native Plant Species List | 155 | 1 | [200](https://accs.uaa.alaska.edu/invasive-species/non-native-plant-species-list/) | not printed | none | 5 pass | pass | 1 |
| 3 | AL | Alabama Invasive Plant Council 2012 List | 90 |  | [200](https://www.se-eppc.org/alabama/2012-updatedALIPCinvasiveplantlist.pdf) | 2012 | same | 5 pass | pass |  |
| 4 | AR | Arkansas 2 CAR § 50-101(d) Noxious Weeds | 81 |  | [200](https://webftp.blr.arkansas.gov/Home/FTPDocument?path=CAR%2FParts%2F2CARpt50.pdf) | not printed | see note: Page head “Revised: December, 2014”. Ours: not printed | 2 pass, 3 can't check | pass |  |
| 5 | AR | Arkansas 2 CAR § 50-101(f) Prohibited Plants | 5 |  | [200](https://webftp.blr.arkansas.gov/Home/FTPDocument?path=CAR%2FParts%2F2CARpt50.pdf) | not printed | none | 5 pass | pass |  |
| 6 | CA | CDFA CCR 4500 Noxious Weeds | 171 | 4 | [200](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) | 2021-06-22 | same | 5 pass | pass | 1, 3 |
| 7 | CA | CDFA Weed Pest Ratings | 47 | 6 | [200](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf) | 2021-06-22 | same | 4 pass, 1 fail | **FAIL** | 1, 6 |
| 8 | CA | Cal-IPC Inventory and Watch List | 323 | 10 | [200](https://www.cal-ipc.org/paf-csv/) | not printed | none | 5 pass | pass | 1 |
| 9 | CO | Colorado 8 CCR 1206-2 Noxious Weed Lists A, B and C | 82 |  | [200](https://www.sos.state.co.us/CCR/GenerateRulePdf.do?fileName=8+CCR+1206-2&ruleVersionId=11948) | 2025-05-15 | same | 5 pass | pass |  |
| 10 | CT | Connecticut Invasive Plants Council Invasive Plant List | 102 |  | [200](https://cipwg.media.uconn.edu/wp-content/uploads/sites/244/2025/09/CT-Invasive-Plant-List-2025_Scientific-Name-3-pager.pdf) | 2025-10 | same | 5 pass | pass |  |
| 11 | CT | Connecticut Invasive Plants Council Invasive Plant List — Prohibited by Statute | 87 |  | [200](https://cipwg.media.uconn.edu/wp-content/uploads/sites/244/2025/09/CT-Invasive-Plant-List-2025_Scientific-Name-3-pager.pdf) | 2025-10 | same | 5 pass | pass |  |
| 12 | DC | DOEE Invasive Pollinator Plants | 37 |  | [200](https://doee.dc.gov/service/native-and-invasive-pollinator-plants) | not printed | none | 4 pass, 1 can't check | pass |  |
| 13 | DE | Delaware Department of Agriculture Noxious Weeds | 6 |  | [200](https://agriculture.delaware.gov/plant-industries/noxious-weeds/) | not printed | none | 5 pass | pass |  |
| 14 | DE | Delaware Invasive Species Council 2023 Assessment | 107 | 4 | [200](https://delawareinvasives.net/blog1/wp-content/uploads/2024/02/2023-Invasive-Plant-Species-Assessement-Results.pdf) | 2023 | same | 5 pass | pass | 1 |
| 15 | FL | Florida Invasive Species Council Plant List | 173 | 6 | [200](https://www.floridainvasives.org/wp-content/uploads/2026/07/FISC-2026-Plant-List-Cat-I-II_April2026.pdf) | 2026-04 | same | 5 pass | pass | 1 |
| 16 | FL | Florida Rule 5B-57.007(1) Noxious Weed List | 102 |  | [200](https://flrules.org/gateway/readFile.asp?sid=0&tid=23639596&type=1&file=5B-57.007.doc) | 2020-09-28 | same | 5 pass | pass |  |
| 17 | FL | Florida Rule 5B-57.007(2) Prohibited Aquatic Plants | 3 |  | [200](https://flrules.org/gateway/readFile.asp?sid=0&tid=23639596&type=1&file=5B-57.007.doc) | 2020-09-28 | same | 3 pass | pass |  |
| 18 | GA | Georgia Invasive Species Council Plant List | 143 | 2 | [200](https://gainvasivespeciescouncil.org/list/invasive-plants/) | not printed | none | 5 pass | pass | 1 |
| 19 | GA | Georgia Rule 40-12-4-.01 Noxious Weed Seeds | 142 | 2 | [200](https://rules.sos.ga.gov/gac/40-12-4) | not printed | none | 5 pass (4 by reference) | pass | 1 |
| 20 | HI | Hawaii HAR 4-68 Noxious Weeds for Eradication or Control | 78 | 1 | [200](https://dab.hawaii.gov/pi/files/2013/01/AR-68.pdf) | 1992-06-18 | same | 5 pass | pass | 1 |
| 21 | IA | Iowa Code § 317.1A Noxious weeds | 28 |  | [200](https://www.legis.iowa.gov/docs/code/317.1A.pdf) | 2027 | same | 5 pass | pass |  |
| 22 | IA | Iowa DNR Forest Invasive Species Guide | 37 |  | [200](https://www.iowadnr.gov/programs-services/forestry-resources/forest-tree-health/invasive-plants) | not printed | none | 5 pass | pass | 11 |
| 23 | ID | Idaho IDAPA 02.06.09 § 220 Noxious Weed Designations | 71 | 2 | [200](https://files.dfm.idaho.gov/dfm-admin-website/rules/current/02/020609.pdf) | not printed | FIX: Section prints (3-15-22), file prints 7-1-26. Ours: not printed | 5 pass | pass | 1, 13 |
| 24 | IL | 17 Ill. Adm. Code § 1100.30 Official List of Exotic Weeds | 34 |  | [200](https://www.ilga.gov/ftp/JCAR/AdminCode/017/017011000000300R.html) | not printed | none | 5 pass | pass |  |
| 25 | IL | 8 Ill. Adm. Code § 220.60 Noxious Weeds | 8 |  | [200](https://www.ilga.gov/ftp/JCAR/AdminCode/008/008002200000600R.html) | 2002-09-23 | same | 5 pass | pass |  |
| 26 | IN | Indiana Invasive Species Council Official Invasive Plant List | 121 | 4 | [200](https://ag.purdue.edu/department/entm/iisc/invasive-plants.html) | 2020-04-17 | same | 5 pass | pass | 1 |
| 27 | KS | Kansas K.A.R. 4-8-44 Designation of Noxious Weeds | 16 |  | [200](https://sos.ks.gov/publications/Register/Volume-45/Issues/Issue-18/04-30-26-54120.html) | 2026-05-15 | same | 5 pass | pass |  |
| 28 | KY | Kentucky KRS 176.051 and 603 KAR 3:100 Noxious Weeds and Invasive Plants | 12 |  | [200](https://apps.legislature.ky.gov/law/kar/titles/603/003/100/) + 1 more | 2017-06-29, 2022-01-25 | same | 5 pass | pass |  |
| 29 | KY | Kentucky Noxious Weed Seeds | 14 |  | [200](https://www.rs.uky.edu/regulatory/seed/industry/noxious.php) | not printed | none | 5 pass | pass |  |
| 30 | LA | Louisiana LAC 76:VII.1101 Invasive Noxious Aquatic Plants | 32 |  | [200](https://www.doa.la.gov/media/ln5kb5vu/76.docx) | 2009-06 | same | 5 pass | pass |  |
| 31 | LA | Louisiana LAC 7:XIII § 109 Noxious Weeds and Seed Limitations | 34 |  | [200](https://wwwcfprd.doa.louisiana.gov/boardsAndCommissions/RulesAndRegulations/457_Seed%20Regulations.pdf) | 2018-10 | same | 5 pass | pass |  |
| 32 | MD | Maryland Department of Agriculture Noxious Weeds | 8 |  | [200](https://mda.maryland.gov/plants-pests/plant-protection-weed-management/noxious-weed-control) | not printed | none | 5 pass | pass |  |
| 33 | MD | Maryland Invasive Species Council Terrestrial Plants of Concern | 243 | 10 | [200](https://mdinvasives.org/species-of-concern/terrestrial-plants/) | 2024-04-18 | same | 5 pass | pass | 1, 9, 10 |
| 34 | ME | Maine CMR 01-001 Chapter 273 Invasive Plant Do Not Sell List | 62 | 1 | [200](https://www1.maine.gov/DACF/php/horticulture/documents/InvasivePlantListHandoutUpdated2024.pdf) | not printed | none | 5 pass | pass | 1 |
| 35 | MI | Michigan Part 413 Prohibited and Restricted Plant Species | 23 |  | [200](https://www.michigan.gov/invasives/id-report/prohibitedrestricted) | not printed | see note: Page shows an order dated 5-20-2026 about future additions. Ours: not printed | 5 pass | pass |  |
| 36 | MI | Michigan Seed Law Noxious Weeds | 38 | 4 | [200](https://www.michigan.gov/mdard/-/media/Project/Websites/mdard/documents/pesticide-plant-pest/planthealth/michigan_prohibited_and_restricted_weeds.pdf) | not printed | none | 5 pass | pass | 1 |
| 37 | MN | Minnesota Department of Agriculture Noxious Weed List | 62 |  | [200](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf) | 2026-01-30 | same | 5 pass | pass |  |
| 38 | MN | Minnesota Invasive Species Advisory Council Ratings | 311 | 11 | [200](https://www.mninvasives.org/s/Spreadsheet-of-species-ratings.xlsx) | not printed | none | 5 pass | pass | 1, 6, 10 |
| 39 | MO | Missouri Department of Agriculture Noxious Weed List | 12 |  | [200](https://agriculture.mo.gov/plants/pests/noxiousweedlist.php) | not printed | none | 5 pass | pass |  |
| 40 | MO | Missouri Invasive Plant Council Top 25 Statewide Invasive Plants | 26 |  | [200](https://moinvasives.org/wp-content/uploads/2023/04/MO-Top-Overall-Invasives_Flyer_reduced.pdf) | not printed | none | 5 pass | pass |  |
| 41 | MS | Mississippi BPI Rule 136.01 Noxious Weed List | 10 |  | [200](https://agnet.mdac.ms.gov/agManage/uploads/1631.pdf) | 2018-12-28 | same | 5 pass | pass |  |
| 42 | MT | Montana Invasive Species to Watch | 4 |  | [200](https://invasivespecies.mt.gov/Montanas-Invasive-Species-to-Watch_2024.pdf) | not printed | none | 0 pass, 4 can't check | pass | 12 |
| 43 | MT | Montana Noxious Weed List | 38 | 2 | [200](https://agr.mt.gov/_docs/weeds-docs/2019-Montana-Noxious-Weed-List.pdf) | 2019-06-21 | same | 5 pass | pass | 1 |
| 44 | MT | Montana Priority 3 Regulated Plants | 5 |  | [200](https://agr.mt.gov/_docs/weeds-docs/2019-Montana-Noxious-Weed-List.pdf) | 2019-06-21 | same | 5 pass | pass |  |
| 45 | NC | North Carolina Native Plant Society Invasive Plants List | 239 | 4 | [200](https://ncwildflower.org/wp-content/uploads/ncnps-invasive-plant-list-20231107-3.pdf) | 2023-11-07 | same | 5 pass | pass | 1 |
| 46 | NC | North Carolina Plant Industry Noxious Weeds List | 129 |  | [200](https://www.ncagr.gov/plant-industry-noxious-weeds-list) | not printed | none | 5 pass (5 by reference) | pass |  |
| 47 | ND | North Dakota Game and Fish Aquatic Nuisance Species — Plants | 5 |  | [200](https://gf.nd.gov/ans/species) | not printed | none | 5 pass | pass |  |
| 48 | ND | North Dakota Noxious Weed List | 13 | 1 | [200](https://www.ndda.nd.gov/sites/www/files/documents/files/2025%20Noxious%20Weeds%20Book.pdf) | 2025-07 | same | 5 pass | pass | 1 |
| 49 | NE | 25 NAC 10 § 001 Designation and Publication of Noxious Weeds | 11 | 2 | [200](https://nda.nebraska.gov/regulations/plant/NoxiousWeedRegulations.pdf) | 2012-04-26 | same | 5 pass | pass | 1 |
| 50 | NE | Nebraska Invasive Species Council Terrestrial Invasive Plant Species List | 83 | 1 | [200](https://www.unl.edu/ianr/snr/nebraska-cooperative-fish-wildlife-research-unit/invasive-species/sites/unl.edu.ianr.snr.nebraska-cooperative-fish-wildlife-research-unit.invasive-species/files/media/file/20251028_TIPList.pdf) | 2025-10-28 | same | 5 pass | pass | 1 |
| 51 | NH | New Hampshire Agr 3802.01 Prohibited Plant Species | 34 | 1 | [200](https://gc.nh.gov/rules/state_agencies/agr3800.html) | 2017-01-09 | same | 5 pass | pass | 1 |
| 52 | NJ | New Jersey Noxious Weed Seed Regulations | 23 | 1 | [200](https://www.nj.gov/agriculture/divisions/pi/prog/noxious.shtml) | not printed | none | 5 pass | pass | 1 |
| 53 | NJ | New Jersey Prohibited Invasive Plant List | 28 | 2 | [200](https://nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml) | not printed | none: No list date. The law passed January 8, 2026 | 5 pass | pass | 1 |
| 54 | NM | New Mexico Noxious Weed List | 40 | 1 | [200](https://nmdeptag.nmsu.edu/media/pdf/noxious-weed-memo-and-list-june-2020.pdf) | 2020-06 | same | 5 pass | pass | 1 |
| 55 | NM | New Mexico Noxious Weed Watch List | 5 | 1 | [200](https://nmdeptag.nmsu.edu/media/pdf/noxious-weed-memo-and-list-june-2020.pdf) | 2020-06 | same | 5 pass | pass | 1 |
| 56 | NV | Nevada Noxious Weed List by Category | 54 | 1 | [200](https://agri.nv.gov/uploadedFiles/agrinvgov/Content/Plant/Noxious_Weeds/Documents/NVNoxiousWeedList_by%20category_2012.pdf) | 2025-01-02 | same | 5 pass | pass | 1 |
| 57 | NY | 6 NYCRR Part 575 Prohibited and Regulated Invasive Species | 74 | 1 | [200](https://extapps.dec.ny.gov/docs/lands_forests_pdf/islist.pdf) | 2014-09-10 | same | 5 pass | pass | 1 |
| 58 | OH | Ohio Administrative Code 901:5-30-01 Invasive plant species | 63 |  | [200](https://codes.ohio.gov/assets/laws/administrative-code/authenticated/901/5/30/901$5-30-01_20230213.pdf) | 2023-02-13 | same | 5 pass | pass |  |
| 59 | OH | Ohio Administrative Code 901:5-37-01 Prohibited noxious weeds | 30 | 1 | [200](https://codes.ohio.gov/assets/laws/administrative-code/authenticated/901/5/37/901$5-37-01_20250216.pdf) | 2025-02-16 | same | 5 pass | pass | 1 |
| 60 | OH | Ohio Invasive Plants Council Plant Assessment Results | 72 |  | [200](https://www.oipc.info/list-of-assessed-species.html) | not printed | none | 4 pass, 1 fail | **FAIL** | 6 |
| 61 | OK | Oklahoma Noxious Weed Law and Rules | 3 |  | [200](https://ag.ok.gov/wp-content/uploads/2020/11/Oklahoma-Noxious-Weed-Law.pdf) | not printed | none | 3 pass | pass |  |
| 62 | OR | Oregon Noxious Weed Policy and Classification | 135 | 3 | [200](https://www.oregon.gov/oda/Documents/Publications/Weeds/NoxiousWeedPolicyClassification.pdf) | 2026 | same | 5 pass | pass | 1, 5 |
| 63 | PA | PISC Invasive Plant List 2021 | 142 | 3 | [200](https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/plants_land_water/plantindustry/gisc/documents/PISC%20Full%20Plant%20Priority%20List.pdf) | 2021 | same | 5 pass | pass | 1, 6 |
| 64 | PA | Pennsylvania Controlled Plant and Noxious Weed Lists | 161 | 1 | [200](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists) | not printed | none | 5 pass (3 by reference) | pass | 1 |
| 65 | RI | Rhode Island Invasive Species Council Invasive Plants in Rhode Island 2020 | 84 | 1 | [200](https://rinhs.org/wp-content/uploads/2021/10/Invasive-and-Weedy-Plants-in-RI-2020_-FINAL.pdf) | 2020 | same | 5 pass | pass | 1 |
| 66 | SC | South Carolina Invasive Pest Council Invasive Exotic Plant List | 122 | 8 | [200](https://scnps.org/wp-content/uploads/2026/05/2024-SC-Invasive-Plant-List-SCIPC.pdf) | 2024-07 | same | 5 pass | pass | 1 |
| 67 | SC | South Carolina State Plant Pest List — Plants | 99 | 2 | [200](https://www.clemson.edu/public/regulatory/plant-industry/invasive/plant-pest-information/pests-list.html) | not printed | none | 4 pass, 1 fail | **FAIL** | 1, 4, 10 |
| 68 | SD | South Dakota ARSD 41:10:04:01 Aquatic Invasive Species | 6 |  | [200](https://sdlegislature.gov/api/Rules/41:10:04:01) | 2026-12-03 | same | 5 pass | pass |  |
| 69 | SD | South Dakota State Noxious Weed List | 7 |  | [200](https://danr.sd.gov/Conservation/PlantIndustry/WeedPest/WeedandPestInfo/StateNoxious/default.aspx) | not printed | none | 5 pass | pass |  |
| 70 | TN | Tennessee Invasive Plant Council Invasive Plants List | 62 | 2 | [200](https://www.tnipc.org/wp-content/plugins/Plants/DownloadCSV.php) | not printed | none | 5 pass | pass | 1 |
| 71 | TX | Texas 4 TAC § 19.300(a) Invasive plants | 6 |  | [200](https://texasagriculture.gov/Portals/0/images/ACP/Other%20Pests/TDA's%20List%20of%20Noxious%20and%20Invasive%20plants%20%204%20TAC%20%C2%A719.300(a).pdf) | not printed | none | 5 pass | pass | 14 |
| 72 | TX | Texas 4 TAC § 19.300(a) Noxious plants | 26 |  | [200](https://texasagriculture.gov/Portals/0/images/ACP/Other%20Pests/TDA's%20List%20of%20Noxious%20and%20Invasive%20plants%20%204%20TAC%20%C2%A719.300(a).pdf) | not printed | none | 5 pass | pass | 14 |
| 73 | US | 7 CFR § 360.200 — Designation of noxious weeds | 111 |  | [200](https://www.govinfo.gov/content/pkg/CFR-2026-title7-vol5/xhtml/CFR-2026-title7-vol5-part360.html) | 2026-01-01 | same | 5 pass | pass |  |
| 74 | UT | State of Utah Noxious Weed List | 55 |  | [200](https://ag.utah.gov/plant-industry/noxious-weed-control-resources/state-of-utah-noxious-weed-list) | not printed | none | 5 pass | pass |  |
| 75 | VA | Virginia 2VAC5-317-20 Noxious Weeds | 25 | 1 | [200](https://law.lis.virginia.gov/admincode/title2/agency5/chapter317/section20/) | 2024-07-04 | same | 5 pass | pass | 1, 7 |
| 76 | VA | Virginia DCR Invasive Plant Species List | 97 | 5 | [200](https://www.dcr.virginia.gov/natural-heritage/document/nh-invasive-plant-list-2024.pdf) | 2024-09 | same | 5 pass | pass | 1 |
| 77 | VT | Vermont Invasives Gallery of Terrestrial Plants | 51 |  | [200](https://vtinvasives.org/gallery-of-terrestrial-plants) | not printed | none | 5 pass | pass |  |
| 78 | VT | Vermont Regulated Introduced Plant Species Quarantine List | 159 |  | [200](https://agriculture.vermont.gov/sites/agriculture/files/documents/RIPS%20quarantine%20list%20final%20Nov2026.pdf) | 2026-11 | same | 5 pass (5 by reference) | pass |  |
| 79 | WA | Washington Invasive Species Council Priority Species | 32 | 1 | [200](https://invasivespecies.wa.gov/priorityspecies/brazilian-elodea/) + 22 more | not printed | none | 4 pass, 1 can't check | pass | 1, 12 |
| 80 | WA | Washington State Noxious Weed List | 163 | 6 | [200](https://www.nwcb.wa.gov/pdfs/scientific-name-2026.pdf) | 2026 | same | 5 pass | pass | 1 |
| 81 | WI | Wisconsin NR 40 Invasive Plant List | 125 | 3 | [200](https://dnr.wisconsin.gov/sites/default/files/topic/Invasives/NR40plantlist.pdf) | 2027-01-01 | same | 5 pass | pass | 1, 2, 5 |
| 82 | WV | WVDNR Priority Invasive Plants | 215 | 7 | [200](https://wvdnr.gov/wp-content/uploads/2025/04/WV-Priority-Invasive-Plants-List-2025.pdf) | 2025-04 | same | 5 pass | pass | 1 |
| 83 | WV | West Virginia 61 CSR 14A Declaration of Noxious Weeds | 11 | 4 | [200](https://apps.sos.wv.gov/adlaw/csr/readfile.aspx?DocId=56077&Format=WORD&KeyWord=) | 2023-05-01 | same | 5 pass | pass | 1 |
| 84 | WV | West Virginia 61 CSR 14A Federal Noxious Weed List, Appendix A | 110 | 1 | [200](https://apps.sos.wv.gov/adlaw/csr/readfile.aspx?DocId=56077&Format=WORD&KeyWord=) | 2010-11-10 | same | 5 pass | pass | 1, 8 |
| 85 | WY | Wyoming Weed and Pest Council State Designated Weed List | 32 |  | [200](https://wyoweed.org/identify-weeds/) | not printed | none | 5 pass | pass |  |

## How I checked

1. **Links.** I opened every source link once on Dec 23, 2026, at most one request every 2 seconds per site, and followed robots.txt. The files are kept outside git in `_data/cracklehacks/source-audit/raw/`.
2. **Sample.** Seed `20261223`. For each list, Python's `random.Random("20261223|<state>|<list name>")` picks 5 rows from the rows sorted by plant code, printed name and link. The script is `docs/source-audit/sample.py`.
3. **Reading.** I compared each sampled row with the source text: plant name, scientific name, and status words (class, tier, rank or ban words). Where the text came out jumbled, I looked at a picture of the page.
4. **Wider look.** A script searched each source for the printed line of all 6,150 rows. It found 5,569 exactly. Most of the rest are the by-reference rows, line breaks, or letters that PDF text drops. The ones that are real problems are in the fix list.
5. **Missing rows.** `dropped.py` compares the import with the app's data, and `dropped-app.mjs` asks the app about each missing one.
6. **What the app says.** For the doubtful rows I ran the app's own verdict code on the current data.

Not done: the app's tests and build (this job had no app work), and a full plant-by-plant count of each source page (only Wisconsin got one).

A fresh reviewer downloaded the sources again for 10 random rows and agreed with all 10. The reviewer also found the West Virginia gap, which led to the missing-rows check.

Each row's result is in `docs/source-audit/results.json`. To rebuild this page: `python3 -I docs/source-audit/build.py`.
