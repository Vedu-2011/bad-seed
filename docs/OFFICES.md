# State offices for "Report this listing"

Rule (job 020): the draft's "To" line uses an office address ONLY if its official page was opened and the URL + exact
line are saved here. Every other state gets a blank "To" and a link to the list's own source page. The app never sends.

Opened Dec 20 2026 (Pacific) with curl, user agent "BadSeed/0.1 (student hackathon project; plant list checker)".
Rechecked the same afternoon. Lines are copied from the page text (tags removed).

| State | Office | Page opened | Exact line on the page |
|---|---|---|---|
| CA | California Department of Food and Agriculture, Integrated Pest Control | https://www.cdfa.ca.gov/plant/ipc/ | "Integrated Pest Control 1220 N Street, Room 214, Sacramento, CA 95814 • 916-262-1102 • ipcinfo@cdfa.ca.gov" |
| OR | Oregon Department of Agriculture (Noxious Weed Control Program page) | https://www.oregon.gov/oda/weeds/pages/default.aspx | "Contact Us Phone: 503-986-4550 › Email: info@oda.oregon.gov" (page footer; ODA's general address, not a weeds-only one) |
| WA | Washington State Noxious Weed Control Board | https://www.nwcb.wa.gov/ | "Washington State Noxious Weed Control Board 1111 Washington Street SE Olympia WA 98504 P.O Box 42560 Olympia, WA 98504-2560 noxiousweeds@agr.wa.gov" |

Not used: the WSDA weeds page https://agr.wa.gov/departments/insects-pests-and-weeds/weeds opened (200) but shows no email.

Code: lib/offices.ts. Only CA, OR and WA have an address. Open question for Vedhanth: is the WA weed board (a WSDA board,
@agr.wa.gov) the right "agriculture office" for Washington? It is the state's own noxious weed office.
