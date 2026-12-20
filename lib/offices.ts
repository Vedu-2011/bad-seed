/**
 * State offices for "Report this listing". An email is used ONLY when its official page was opened and the
 * URL + exact line are saved in docs/OFFICES.md. Every other state: "To" stays blank and the draft links the list's source.
 */
export type Office = { state: string; name: string; page: string; email: string };

export const OFFICES: Record<string, Office> = {
  CA: { state: "CA", name: "California Department of Food and Agriculture, Integrated Pest Control", page: "https://www.cdfa.ca.gov/plant/ipc/", email: "ipcinfo@cdfa.ca.gov" },
  OR: { state: "OR", name: "Oregon Department of Agriculture, Noxious Weed Control Program", page: "https://www.oregon.gov/oda/weeds/pages/default.aspx", email: "info@oda.oregon.gov" },
  WA: { state: "WA", name: "Washington State Noxious Weed Control Board", page: "https://www.nwcb.wa.gov/", email: "noxiousweeds@agr.wa.gov" },
};

export const officeFor = (state: string): Office | null => OFFICES[state] ?? null;
