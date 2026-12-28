# Bad Seed

Bad Seed is a Chrome extension and web app that tells you, right on the shop page, if a plant is banned or on an invasive list in your state.

**Live site:** https://bad-seed.vercel.app

Made by Vedhanth Mellamputi for CrackleHacks 2026.

## Try it
- **No install:** open the [made-up demo shop](https://bad-seed.vercel.app/demo-shop) and click a plant. Say yes when the card asks if it named the right plant, then change the state.
- **Paste a list:** press "Check my own list" on the [home page](https://bad-seed.vercel.app), put in up to 50 plant names and pick your state. It asks about each plant before it answers.
- **Get the extension:** [download and install steps](https://bad-seed.vercel.app/extension).
- **See how it decides:** [/method](https://bad-seed.vercel.app/method).

## What it does
- Asks "Is this the plant?" before it answers, because the name reader guessed wrong too often. It asks even when the title prints a scientific name. Only a plant you pick, or a name you type in the box on the card, gets an answer right away. [How I tested that](https://bad-seed.vercel.app/method#accuracy).
- Checks a plant name against 85 state and federal lists (48 states, Washington, D.C. and the federal noxious weed list).
- Says what kind of list it is. "Banned from sale" appears only when I can quote the state's rule or its official page about it. A council list is called advice, not a law, and a plant that is only on California's watch list is called that, not invasive. For 77 plants on Indiana's list, the page also cites a state rule, so that list's line says "a state rule may apply".
- Shows the list, its link, the date it prints (or “no date printed”) and the day I read it on every flagged answer.
- Says "Can't tell" when it sees that a name could mean more than one plant.
- Suggests native swaps, and drafts a report that you send yourself.

Arizona and Massachusetts get the federal list only, because I couldn't read their current official lists. My lists aren't complete, so the app can still miss a listed plant: 41 plants join Wisconsin's list on January 1, 2027, and they aren't in the app yet.
Some lists only cover weed seeds in seed sold for planting, so those never count against a plant.
A clean result is not a guarantee, and none of this is legal advice.

## Run it
Use Node 22 or newer.

```bash
npm install
npm run ext:build   # builds the extension and the demo shop's copy of it (needs the zip command)
npm run dev         # http://localhost:3050
```

Checks: `npm run typecheck`, `npm test`, `npm run build`.

To load the extension from source, run `npm run ext:build`, open `chrome://extensions`, turn on Developer mode, click
"Load unpacked" and choose `extension/dist`.

## Where things are
- `app/`: the website
- `extension/`: the Chrome extension (Manifest V3)
- `lib/`: the name matcher, the verdict rules and the wording, shared by the site and the extension
- `public-data/live/`: the plant and list data the app uses
- `data/state-lists.json`: lists for six states and Washington, D.C. added on Dec 23, copied line by line from the official lists (loaded by `scripts/add-state-lists.mjs`)
- `scripts/benchmark/`: the name-reading test, with [how to rerun it](scripts/benchmark/README.md)
- `tests/`: automated tests

## Sources
- Plant names, synonyms and native ranges: [USDA PLANTS Database](https://plants.usda.gov)
- Which common names more than one plant has: [GRIN Taxonomy](https://npgsweb.ars-grin.gov/gringlobal/taxon/abouttaxonomy), USDA Agricultural Research Service (public domain, downloaded Nov 23, 2026)
- Advice from experts, and what I did with it: [docs/FEEDBACK.md](docs/FEEDBACK.md)
- The 85 lists, one line each. The date I use for each list is in `public-data/live/bundle.json`.

<details>
<summary>All 85 lists</summary>

- Federal: [7 CFR § 360.200 — Designation of noxious weeds](https://www.govinfo.gov/content/pkg/CFR-2026-title7-vol5/xhtml/CFR-2026-title7-vol5-part360.html)
- Alabama: [Alabama Invasive Plant Council 2012 List](https://www.se-eppc.org/alabama/2012-updatedALIPCinvasiveplantlist.pdf)
- Alaska: [Alaska 11 AAC 34.020 Prohibited & Restricted Noxious Weeds](https://plants.alaska.gov/invasives/pdf/noxious-weeds.pdf)
- Alaska: [Alaska Center for Conservation Science Non-Native Plant Species List](https://accs.uaa.alaska.edu/invasive-species/non-native-plant-species-list/)
- Arkansas: [Arkansas 2 CAR § 50-101(d) Noxious Weeds](https://webftp.blr.arkansas.gov/Home/FTPDocument?path=CAR%2FParts%2F2CARpt50.pdf)
- Arkansas: [Arkansas 2 CAR § 50-101(f) Prohibited Plants](https://webftp.blr.arkansas.gov/Home/FTPDocument?path=CAR%2FParts%2F2CARpt50.pdf)
- California: [CDFA CCR 4500 Noxious Weeds](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf)
- California: [CDFA Weed Pest Ratings](https://www.cdfa.ca.gov/plant/ipc/encycloweedia/pdf/CaliforniaNoxiousWeeds.pdf)
- California: [Cal-IPC Inventory and Watch List](https://www.cal-ipc.org/paf-csv/), by the [California Invasive Plant Council](https://www.cal-ipc.org/plants/inventory/). Its ratings and assessment answers on the plant pages come from the same file.
- Colorado: [Colorado 8 CCR 1206-2 Noxious Weed Lists A, B and C](https://www.sos.state.co.us/CCR/GenerateRulePdf.do?fileName=8+CCR+1206-2&ruleVersionId=11948)
- Connecticut: [Connecticut Invasive Plants Council Invasive Plant List](https://cipwg.media.uconn.edu/wp-content/uploads/sites/244/2025/09/CT-Invasive-Plant-List-2025_Scientific-Name-3-pager.pdf)
- Connecticut: [Connecticut Invasive Plants Council Invasive Plant List — Prohibited by Statute](https://cipwg.media.uconn.edu/wp-content/uploads/sites/244/2025/09/CT-Invasive-Plant-List-2025_Scientific-Name-3-pager.pdf)
- Delaware: [Delaware Department of Agriculture Noxious Weeds](https://agriculture.delaware.gov/plant-industries/noxious-weeds/)
- Delaware: [Delaware Invasive Species Council 2023 Assessment](https://delawareinvasives.net/blog1/wp-content/uploads/2024/02/2023-Invasive-Plant-Species-Assessement-Results.pdf)
- Washington, D.C.: [DOEE Invasive Pollinator Plants](https://doee.dc.gov/service/native-and-invasive-pollinator-plants)
- Florida: [Florida Invasive Species Council Plant List](https://www.floridainvasives.org/wp-content/uploads/2026/07/FISC-2026-Plant-List-Cat-I-II_April2026.pdf)
- Florida: [Florida Rule 5B-57.007(1) Noxious Weed List](https://flrules.org/gateway/readFile.asp?sid=0&tid=23639596&type=1&file=5B-57.007.doc)
- Florida: [Florida Rule 5B-57.007(2) Prohibited Aquatic Plants](https://flrules.org/gateway/readFile.asp?sid=0&tid=23639596&type=1&file=5B-57.007.doc)
- Georgia: [Georgia Invasive Species Council Plant List](https://gainvasivespeciescouncil.org/list/invasive-plants/)
- Georgia: [Georgia Rule 40-12-4-.01 Noxious Weed Seeds](https://rules.sos.ga.gov/gac/40-12-4)
- Hawaii: [Hawaii HAR 4-68 Noxious Weeds for Eradication or Control](https://dab.hawaii.gov/pi/files/2013/01/AR-68.pdf)
- Idaho: [Idaho IDAPA 02.06.09 § 220 Noxious Weed Designations](https://files.dfm.idaho.gov/dfm-admin-website/rules/current/02/020609.pdf)
- Illinois: [17 Ill. Adm. Code § 1100.30 Official List of Exotic Weeds](https://www.ilga.gov/ftp/JCAR/AdminCode/017/017011000000300R.html)
- Illinois: [8 Ill. Adm. Code § 220.60 Noxious Weeds](https://www.ilga.gov/ftp/JCAR/AdminCode/008/008002200000600R.html)
- Indiana: [Indiana Invasive Species Council Official Invasive Plant List](https://ag.purdue.edu/department/entm/iisc/invasive-plants.html)
- Iowa: [Iowa Code § 317.1A Noxious weeds](https://www.legis.iowa.gov/docs/code/317.1A.pdf)
- Iowa: [Iowa DNR Forest Invasive Species Guide](https://www.iowadnr.gov/programs-services/forestry-resources/forest-tree-health/invasive-plants)
- Kansas: [Kansas K.A.R. 4-8-44 Designation of Noxious Weeds](https://sos.ks.gov/publications/Register/Volume-45/Issues/Issue-18/04-30-26-54120.html)
- Kentucky: [Kentucky Noxious Weed Seeds](https://www.rs.uky.edu/regulatory/seed/industry/noxious.php)
- Kentucky: [Kentucky KRS 176.051 and 603 KAR 3:100 Noxious Weeds and Invasive Plants](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=46641)
- Louisiana: [Louisiana LAC 7:XIII § 109 Noxious Weeds and Seed Limitations](https://wwwcfprd.doa.louisiana.gov/boardsAndCommissions/RulesAndRegulations/457_Seed%20Regulations.pdf)
- Louisiana: [Louisiana LAC 76:VII.1101 Invasive Noxious Aquatic Plants](https://www.doa.la.gov/media/ln5kb5vu/76.docx)
- Maine: [Maine CMR 01-001 Chapter 273 Invasive Plant Do Not Sell List](https://www1.maine.gov/DACF/php/horticulture/documents/InvasivePlantListHandoutUpdated2024.pdf)
- Maryland: [Maryland Department of Agriculture Noxious Weeds](https://mda.maryland.gov/plants-pests/plant-protection-weed-management/noxious-weed-control)
- Maryland: [Maryland Invasive Species Council Terrestrial Plants of Concern](https://mdinvasives.org/species-of-concern/terrestrial-plants/)
- Michigan: [Michigan Part 413 Prohibited and Restricted Plant Species](https://www.michigan.gov/invasives/id-report/prohibitedrestricted)
- Michigan: [Michigan Seed Law Noxious Weeds](https://www.michigan.gov/mdard/-/media/Project/Websites/mdard/documents/pesticide-plant-pest/planthealth/michigan_prohibited_and_restricted_weeds.pdf)
- Minnesota: [Minnesota Department of Agriculture Noxious Weed List](https://www.lrl.mn.gov/docs/2026/mandated/260239.pdf)
- Minnesota: [Minnesota Invasive Species Advisory Council Ratings](https://www.mninvasives.org/s/Spreadsheet-of-species-ratings.xlsx)
- Mississippi: [Mississippi BPI Rule 136.01 Noxious Weed List](https://agnet.mdac.ms.gov/agManage/uploads/1631.pdf)
- Missouri: [Missouri Department of Agriculture Noxious Weed List](https://agriculture.mo.gov/plants/pests/noxiousweedlist.php)
- Missouri: [Missouri Invasive Plant Council Top 25 Statewide Invasive Plants](https://moinvasives.org/wp-content/uploads/2023/04/MO-Top-Overall-Invasives_Flyer_reduced.pdf)
- Montana: [Montana Invasive Species to Watch](https://invasivespecies.mt.gov/Montanas-Invasive-Species-to-Watch_2024.pdf)
- Montana: [Montana Noxious Weed List](https://agr.mt.gov/_docs/weeds-docs/2019-Montana-Noxious-Weed-List.pdf)
- Montana: [Montana Priority 3 Regulated Plants](https://agr.mt.gov/_docs/weeds-docs/2019-Montana-Noxious-Weed-List.pdf)
- Nebraska: [25 NAC 10 § 001 Designation and Publication of Noxious Weeds](https://nda.nebraska.gov/regulations/plant/NoxiousWeedRegulations.pdf)
- Nebraska: [Nebraska Invasive Species Council Terrestrial Invasive Plant Species List](https://www.unl.edu/ianr/snr/nebraska-cooperative-fish-wildlife-research-unit/invasive-species/sites/unl.edu.ianr.snr.nebraska-cooperative-fish-wildlife-research-unit.invasive-species/files/media/file/20251028_TIPList.pdf)
- Nevada: [Nevada Noxious Weed List by Category](https://agri.nv.gov/uploadedFiles/agrinvgov/Content/Plant/Noxious_Weeds/Documents/NVNoxiousWeedList_by%20category_2012.pdf)
- New Hampshire: [New Hampshire Agr 3802.01 Prohibited Plant Species](https://gc.nh.gov/rules/state_agencies/agr3800.html)
- New Jersey: [New Jersey Noxious Weed Seed Regulations](https://www.nj.gov/agriculture/divisions/pi/prog/noxious.shtml)
- New Jersey: [New Jersey Prohibited Invasive Plant List](https://nj.gov/agriculture/divisions/pi/prog/InvasivePlants.shtml)
- New Mexico: [New Mexico Noxious Weed List](https://nmdeptag.nmsu.edu/media/pdf/noxious-weed-memo-and-list-june-2020.pdf)
- New Mexico: [New Mexico Noxious Weed Watch List](https://nmdeptag.nmsu.edu/media/pdf/noxious-weed-memo-and-list-june-2020.pdf)
- New York: [6 NYCRR Part 575 Prohibited and Regulated Invasive Species](https://extapps.dec.ny.gov/docs/lands_forests_pdf/islist.pdf)
- North Carolina: [North Carolina Native Plant Society Invasive Plants List](https://ncwildflower.org/wp-content/uploads/ncnps-invasive-plant-list-20231107-3.pdf)
- North Carolina: [North Carolina Plant Industry Noxious Weeds List](https://www.ncagr.gov/plant-industry-noxious-weeds-list)
- North Dakota: [North Dakota Game and Fish Aquatic Nuisance Species — Plants](https://gf.nd.gov/ans/species)
- North Dakota: [North Dakota Noxious Weed List](https://www.ndda.nd.gov/sites/www/files/documents/files/2025%20Noxious%20Weeds%20Book.pdf)
- Ohio: [Ohio Administrative Code 901:5-30-01 Invasive plant species](https://codes.ohio.gov/assets/laws/administrative-code/authenticated/901/5/30/901$5-30-01_20230213.pdf)
- Ohio: [Ohio Administrative Code 901:5-37-01 Prohibited noxious weeds](https://codes.ohio.gov/assets/laws/administrative-code/authenticated/901/5/37/901$5-37-01_20250216.pdf)
- Ohio: [Ohio Invasive Plants Council Plant Assessment Results](https://www.oipc.info/list-of-assessed-species.html)
- Oklahoma: [Oklahoma Noxious Weed Law and Rules](https://ag.ok.gov/wp-content/uploads/2020/11/Oklahoma-Noxious-Weed-Law.pdf)
- Oregon: [Oregon Noxious Weed Policy and Classification](https://www.oregon.gov/oda/Documents/Publications/Weeds/NoxiousWeedPolicyClassification.pdf)
- Pennsylvania: [PISC Invasive Plant List 2021](https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/plants_land_water/plantindustry/gisc/documents/PISC%20Full%20Plant%20Priority%20List.pdf)
- Pennsylvania: [Pennsylvania Controlled Plant and Noxious Weed Lists](https://www.pa.gov/agencies/pda/plants-land-water/plant-industry/noxious-weeds-and-controlled-plants/controlled-plant-noxious-weed-lists)
- Rhode Island: [Rhode Island Invasive Species Council Invasive Plants in Rhode Island 2020](https://rinhs.org/wp-content/uploads/2021/10/Invasive-and-Weedy-Plants-in-RI-2020_-FINAL.pdf)
- South Carolina: [South Carolina Invasive Pest Council Invasive Exotic Plant List](https://scnps.org/wp-content/uploads/2026/05/2024-SC-Invasive-Plant-List-SCIPC.pdf)
- South Carolina: [South Carolina State Plant Pest List — Plants](https://www.clemson.edu/public/regulatory/plant-industry/invasive/plant-pest-information/pests-list.html)
- South Dakota: [South Dakota ARSD 41:10:04:01 Aquatic Invasive Species](https://sdlegislature.gov/api/Rules/41:10:04:01)
- South Dakota: [South Dakota State Noxious Weed List](https://danr.sd.gov/Conservation/PlantIndustry/WeedPest/WeedandPestInfo/StateNoxious/default.aspx)
- Tennessee: [Tennessee Invasive Plant Council Invasive Plants List](https://www.tnipc.org/wp-content/plugins/Plants/DownloadCSV.php)
- Texas: [Texas 4 TAC § 19.300(a) Invasive plants](https://texasagriculture.gov/Portals/0/images/ACP/Other%20Pests/TDA's%20List%20of%20Noxious%20and%20Invasive%20plants%20%204%20TAC%20%C2%A719.300%28a%29.pdf)
- Texas: [Texas 4 TAC § 19.300(a) Noxious plants](https://texasagriculture.gov/Portals/0/images/ACP/Other%20Pests/TDA's%20List%20of%20Noxious%20and%20Invasive%20plants%20%204%20TAC%20%C2%A719.300%28a%29.pdf)
- Utah: [State of Utah Noxious Weed List](https://ag.utah.gov/plant-industry/noxious-weed-control-resources/state-of-utah-noxious-weed-list)
- Vermont: [Vermont Invasives Gallery of Terrestrial Plants](https://vtinvasives.org/gallery-of-terrestrial-plants)
- Vermont: [Vermont Regulated Introduced Plant Species Quarantine List](https://agriculture.vermont.gov/sites/agriculture/files/documents/RIPS%20quarantine%20list%20final%20Nov2026.pdf)
- Virginia: [Virginia 2VAC5-317-20 Noxious Weeds](https://law.lis.virginia.gov/admincode/title2/agency5/chapter317/section20/)
- Virginia: [Virginia DCR Invasive Plant Species List](https://www.dcr.virginia.gov/natural-heritage/document/nh-invasive-plant-list-2024.pdf)
- Washington: [Washington Invasive Species Council Priority Species](https://invasivespecies.wa.gov/priorityspecies/knapweeds/) (and 22 more pages on the same source)
- Washington: [Washington State Noxious Weed List](https://www.nwcb.wa.gov/pdfs/scientific-name-2026.pdf)
- West Virginia: [WVDNR Priority Invasive Plants](https://wvdnr.gov/wp-content/uploads/2025/04/WV-Priority-Invasive-Plants-List-2025.pdf)
- West Virginia: [West Virginia 61 CSR 14A Declaration of Noxious Weeds](https://apps.sos.wv.gov/adlaw/csr/readfile.aspx?DocId=56077&Format=WORD&KeyWord=)
- West Virginia: [West Virginia 61 CSR 14A Federal Noxious Weed List, Appendix A](https://apps.sos.wv.gov/adlaw/csr/readfile.aspx?DocId=56077&Format=WORD&KeyWord=)
- Wisconsin: [Wisconsin NR 40 Invasive Plant List](https://dnr.wisconsin.gov/sites/default/files/topic/Invasives/NR40plantlist.pdf), the state's invasive species rule ([Wis. Admin. Code ch. NR 40](https://docs.legis.wisconsin.gov/code/admin_code/nr/001/40))
- Wyoming: [Wyoming Weed and Pest Council State Designated Weed List](https://wyoweed.org/identify-weeds/)

</details>

## Built with
TypeScript, Next.js 16, React 19, Zod, GSAP, Lenis, three.js, esbuild, Vitest, a Manifest V3 Chrome extension, Python for the data and audit scripts, and Vercel.

**How AI helped:** I designed the app, chose the rules and checked the results. Claude Code wrote most of the code from my plans.
OpenAI Codex wrote some of the data scripts and tests and reviewed changes. No AI runs in the app or the extension: plain code makes every match and every verdict.

## License
The code is under the [MIT License](LICENSE). The listing data in `data/research/` is under [CC BY 4.0](data/research/LICENSE-DATA.md).
Not mine: the fonts Anton, Bricolage Grotesque and Hanken Grotesk (SIL Open Font License, texts in `public/design/fonts/`), the old plant pictures (public
domain, sources in `docs/DESIGN.md`), plant names from the USDA PLANTS database and GRIN Taxonomy, and the words of the official lists.
