/** What the chat may say about Bad Seed itself. Every line is written here, and every number is read from the files /method reads. */
import { z } from "zod";
import { loadBundle, loadStates } from "@/lib/data";
import { countStates, offeredStates, STATE_NAMES, stateName } from "@/lib/states";
import shopTitles from "@/public/benchmark/shop-titles.json";
import { AUDIT } from "@/lib/audit";
import { DEMO_PLANTS } from "@/lib/demo-shop";
import { formatAsOf } from "@/lib/copy";
import { officeFor } from "@/lib/offices";
import { gapsFor } from "./facts";
import { LIMITS } from "./types";

export const REMOVAL_LINE = "I don't give advice on removing or killing plants.";

export const TOPICS = [
  "how_it_decides", "word_meanings", "accuracy", "states_and_lists", "missing_lists", "privacy", "extension", "cost", "who_made_it", "this_chat",
  "extension_reads", "extension_safe", "extension_phone", "demo_shop", "what_is_this", "why_cant_tell", "where_ai_is_used", "two_states", "list_dates", "bulk_or_api", "compare_chatbots",
  "poison", "plant_care", "identify", "get_banned_plant", "table_or_print", "sources_on_cards", "removal", "prices_and_shops", "photos", "legal_advice", "which_plant", "other_language", "off_topic", "greeting", "shop_audit", "federal_only", "paste_privacy", "data_reuse", "state_office", "chromebook",
] as const;
export type Topic = (typeof TOPICS)[number];
export interface Info { say: string[]; links: { label: string; href: string }[] }

const Totals = z.object({ total: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number() });
const RealTitles = z.object({ app_reader: Totals, titles_that_name_no_single_plant: z.number() });
const realTitles = () => RealTitles.parse(shopTitles);

/** Outside help. I opened each of these pages on Dec 25, 2026 before linking it. */
export const OUTSIDE = {
  poisonControl: { label: "Poison Control (people)", href: "https://www.poison.org/" },
  aspca: { label: "ASPCA plant list (pets)", href: "https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants" },
  extension: { label: "Find your local extension office", href: "https://extension.org/find-cooperative-extension-in-your-state/" },
  usda: { label: "USDA PLANTS", href: "https://plants.usda.gov/" },
} as const;

/** Places with no list of their own in my data. */
const federalOnly = (): string[] => Object.keys(STATE_NAMES).filter((s) => !loadStates().includes(s)).sort((a, b) => stateName(a).localeCompare(stateName(b)));

export function siteInfo(topic: Topic, state: string): Info {
  switch (topic) {
    case "how_it_decides":
      return {
        say: ["I match the plant's name to one plant, then look it up in the federal and state lists I read.", "My rules pick the answer, not the AI.", "If a name fits more than one plant, I say I can't tell."],
        links: [{ label: "How I decide", href: "/method" }, { label: "My sources", href: "/method#sources" }],
      };
    case "word_meanings":
      return {
        say: ["A noxious weed list is a state or federal list that is law.", "Being on a noxious weed list doesn't always mean a shop can't sell the plant.", "“Banned from sale” means I have the state's own words limiting sales, and I show them.", "An invasive list is advice from a council or agency, not a law."],
        links: [{ label: "The words I use", href: "/method" }],
      };
    case "accuracy": {
      const { app_reader: t, titles_that_name_no_single_plant: noOne } = realTitles();
      return {
        say: [`On ${t.total} real shop titles, I read ${t.right} plant names right and ${t.wrong} wrong, and said “Can't tell” on ${t.cant_tell}.`, `“Can't tell” was the right answer for ${noOne} of them.`, "AI wrote that answer key and no botanist checked it.", "I haven't rerun that test since I last changed the name reader."],
        links: [{ label: "All my test scores", href: "/method#accuracy" }],
      };
    }
    case "states_and_lists": {
      const b = loadBundle();
      const lists = new Set(b.entries.map((e) => `${e.state}|${e.list_name}`)).size;
      return {
        say: [`I only cover the U.S. I check the federal list everywhere, plus lists for ${countStates(offeredStates(b.entries))}`.replace(/\.?$/, "."), `That's ${lists} lists in all.`, ...(federalOnly().length ? [`I only have the federal list for ${federalOnly().map(stateName).join(" and ")}.`] : [])],
        links: [{ label: "What I check in each state", href: "/method#coverage" }],
      };
    }
    case "missing_lists": {
      const gaps = state ? gapsFor(state) : "";
      return {
        say: state ? [gaps || `I don't know of a list I'm missing for ${stateName(state)}, but I can be behind.`] : ["Some states have a list I don't have yet.", "The method page names each one."],
        links: [{ label: "What I check in each state", href: "/method#coverage" }],
      };
    }
    case "privacy":
      return {
        say: ["What you type here goes to my server, and to Anthropic when the AI is on, to pick what to look up.", "I don't save the chat on my server.", "To limit the cost, I count AI questions with a scrambled form of your IP address.", "It stays in this browser tab until you close it or press Clear.", "Please leave out names and addresses."],
        links: [{ label: "The privacy page", href: "/privacy" }],
      };
    case "paste_privacy":
      return {
        say: ["When you paste a list, my site checks it and I don't save it. No AI reads it there.", "The list is in the page's address, so it stays in your browser history, and my host can keep a record of the visit.", "If something private went in, clear that page from your history."],
        links: [{ label: "The privacy page", href: "/privacy" }],
      };
    case "shop_audit":
      return {
        say: [`${AUDIT.found} of ${AUDIT.of} listings left open a state that bans selling the plant.`, AUDIT.openMeans, `That's ${AUDIT.source}, on ${formatAsOf(AUDIT.readDate)}.`, "I placed no order, and I don't name the shops."],
        links: [{ label: "The shop audit", href: "/audit" }],
      };
    case "data_reuse":
      return {
        say: ["Bad Seed costs you nothing to use.", "The data files on my data page are free to use if you give credit (CC BY 4.0).", "For one plant, the card links to the list itself, so you can name that as your source too."],
        links: [{ label: "The data files", href: "/data" }],
      };
    case "state_office": {
      const office = officeFor(state);
      return office
        ? { say: [`For the official answer, ask the ${office.name.replace(/^the /i, "")}.`, "Each plant's card also links to the list itself."], links: [{ label: office.name, href: office.page }] }
        : { say: [state ? `I don't have a state office on file for ${stateName(state)}.` : "Tell me your state and I'll look for its office.", "Your local extension office can point you to the right person, and each plant's card links to the official list itself."], links: [OUTSIDE.extension] };
    }
    case "chromebook":
      return {
        say: ["A Chromebook runs Chrome, so the same steps should work, but I haven't tried one.", "Unzip the file, open chrome://extensions, turn on Developer mode, press “Load unpacked” and choose that folder.", "If a school runs your Chromebook, it may block that. You can paste your plants here instead."],
        links: [{ label: "Get the extension", href: "/extension" }, { label: "Paste a list", href: "/#my-list" }],
      };
    case "federal_only":
      return {
        say: ["“Federal list only” means the federal list is the only one I have for that state.", "The state can have its own list that I don't have yet, so a plant I didn't find could still be on it.", ...(federalOnly().length ? [`I only have the federal list for ${federalOnly().map(stateName).join(", ").replace(/, ([^,]*)$/, " and $1")}.`] : [])],
        links: [{ label: "What I check in each state", href: "/method#coverage" }],
      };
    case "extension":
      return {
        say: ["The Chrome extension checks the plant page you have open at a shop.", "On a computer, download the zip and unzip it.", "Open chrome://extensions, turn on Developer mode, press “Load unpacked” and choose that folder.", "On a phone, try the demo shop instead."],
        links: [{ label: "Get the extension", href: "/extension" }, { label: "Try the demo shop", href: "/demo-shop" }],
      };
    case "extension_reads":
      return {
        say: ["The extension reads only the page you have open, and only when you press “Check this page”.", "The extension works on your computer and sends nothing anywhere.", "The extension saves one thing: the state you picked."],
        links: [{ label: "The privacy page", href: "/privacy" }],
      };
    case "extension_safe":
      return {
        say: ["Developer mode is how Chrome loads an extension that isn't in its store, and mine isn't there yet.", "It lets you load any unzipped extension, so only load ones you trust.", "My extension reads the page you have open when you press the button, and sends nothing.", "You can turn Developer mode off when you're done with it."],
        links: [{ label: "The 4 steps", href: "/extension" }, { label: "The privacy page", href: "/privacy" }],
      };
    case "extension_phone":
      return {
        say: ["The extension is made for Chrome on a computer. I haven't tried it in other browsers or on a phone.", "This site works on a phone: paste your plants here or on the home page.", "You can also try the card on the demo shop."],
        links: [{ label: "Try the demo shop", href: "/demo-shop" }, { label: "Paste a list", href: "/#my-list" }],
      };
    case "demo_shop":
      return {
        say: ["The demo shop isn't a real store. I made up the shop, prices too, so you can try the extension's card without installing anything.", `It shows ${DEMO_PLANTS.length} plants, and one of them has a made-up name.`, "Nothing in the demo shop is for sale."],
        links: [{ label: "Open the demo shop", href: "/demo-shop" }, { label: "Get the extension", href: "/extension" }],
      };
    case "what_is_this":
      return {
        say: ["Bad Seed checks if a plant is banned from sale or on an invasive list in your state, before you buy it.", "You can ask me here, paste a list, or use the Chrome extension on a shop's page."],
        links: [{ label: "Paste a list", href: "/#my-list" }, { label: "Get the extension", href: "/extension" }],
      };
    case "why_cant_tell":
      return {
        say: ["I say “Can't tell” when a name fits more than one plant, or when I don't know the name.", "Many shop titles use a short or made-up name, and a wrong guess is worse than no answer.", "The Latin name on the label usually clears it up."],
        links: [{ label: "How I decide", href: "/method" }, { label: "My test scores", href: "/method#accuracy" }],
      };
    case "where_ai_is_used":
      return {
        say: ["AI is only in this chat. When it's on, it reads your question and picks what to look up.", "My rules look up every plant and write every word of the reply.", "The paste box and the extension don't use AI."],
        links: [{ label: "How I decide", href: "/method" }, { label: "The privacy page", href: "/privacy" }],
      };
    case "two_states":
      return {
        say: ["Each state has its own lists, so check the state where you'll grow the plant and the state where you buy it.", "I don't have the rules for carrying plants across state lines.", "Name the plant and both states, and I'll check each one."],
        links: [{ label: "What I check in each state", href: "/method#coverage" }],
      };
    case "list_dates": {
      const days = [...new Set(loadBundle().entries.flatMap((e) => e.read_on ?? []))].sort();
      return {
        say: [...(days.length ? [days.length > 1 ? `I read the lists between ${formatAsOf(days[0])} and ${formatAsOf(days.at(-1)!)}.` : `I read the lists on ${formatAsOf(days[0])}.`] : []), "Each listed plant shows its list's own date and the day I read it.", "A list can change after that, so open the source link before you act."],
        links: [{ label: "My sources", href: "/method#sources" }],
      };
    }
    case "bulk_or_api":
      return {
        say: ["I don't have an API or a file upload.", `You can paste up to ${LIMITS.listLines} plants at a time, one on each line, here or on the home page.`],
        links: [{ label: "Paste a list", href: "/#my-list" }],
      };
    case "compare_chatbots":
      return {
        say: ["A chatbot can answer from memory.", "Here my rules look the plant up in the lists I read.", "Every listed plant comes with a link to the source, and I say “Can't tell” when a name isn't clear."],
        links: [{ label: "How I decide", href: "/method" }],
      };
    case "cost":
      return { say: ["Bad Seed is free, the site and the extension."], links: [{ label: "Get the extension", href: "/extension" }] };
    case "who_made_it":
      return { say: ["Vedhanth built Bad Seed for CrackleHacks, a high school hackathon that runs December 20 to 30, 2026.", "It isn't a government site, so open the source link on a card for the official list."], links: [{ label: "How it works", href: "/method" }] };
    case "this_chat":
      return {
        say: ["I'm AI plus rules, not a person.", "When the AI is on, it reads your question and picks what to look up. When it's off, my rules do that too.", "My rules write every word, from the lists.", "The AI can pick the wrong thing to look up, so open the source link before you act."],
        links: [{ label: "How I decide", href: "/method" }],
      };
    case "poison":
      return {
        say: ["I don't have poison facts.", "If someone ate or touched a plant, call Poison Control at 1-800-222-1222, or 911 if they collapse or can't breathe.", "For a pet, call ASPCA Poison Control at 888-426-4435."],
        links: [OUTSIDE.poisonControl, OUTSIDE.aspca],
      };
    case "plant_care":
      return {
        say: ["I don't have facts about sun, soil, size, looks or wildlife.", "Your local extension office does, and it knows your area.", "I can check any plant against your state's lists and find native swaps."],
        links: [OUTSIDE.extension, OUTSIDE.usda],
      };
    case "get_banned_plant":
      return { say: ["I won't help with getting a plant that's on a list.", "Tell me the plant and your state, and I'll look for a native one to grow in its place."], links: [] };
    case "table_or_print":
      return {
        say: ["I can't make a table or a file here.", "Each card has the plant's Latin name and a link to its source.", "The full check puts a list on one page you can print."],
        links: [{ label: "Paste a list", href: "/#my-list" }],
      };
    case "sources_on_cards":
      return {
        say: ["Every plant card links to the list it came from, with the date I read it.", "Each native swap links to the page it came from."],
        links: [{ label: "All my sources", href: "/method#sources" }],
      };
    case "identify":
      return {
        say: ["I can't tell plants apart by how they look.", "Your local extension office can name a plant from a photo or a cutting.", "Once you have the name, I'll check it for your state."],
        links: [OUTSIDE.extension, OUTSIDE.usda],
      };
    case "removal":
      return {
        say: [REMOVAL_LINE, "Your local extension office can tell you what works where you live.", "I can check the plant or find a native one to put there next."],
        links: [OUTSIDE.extension],
      };
    case "prices_and_shops":
      return { say: ["I don't have prices, and I don't pick shops.", "I can check a shop's plants for you: paste their names here."], links: [{ label: "Check a shop page with the extension", href: "/extension" }] };
    case "photos":
      return { say: ["I can't see photos.", "If you have the name from the label, type it and I'll check it."], links: [OUTSIDE.extension] };
    case "legal_advice":
      return { say: ["I can't give legal advice.", "I can show you what the lists say and link the source, so you can ask the state office."], links: [{ label: "How I decide", href: "/method" }] };
    case "which_plant":
      return { say: ["Which plant do you mean?", "Type the name from its label and I'll check it."], links: [] };
    case "other_language":
      return { say: ["I can only write in English for now.", "Puedo revisar una planta si me escribe su nombre y su estado.", "A plant's Latin name works in any language."], links: [] };
    case "greeting":
      return { say: ["Hi! Tell me your state and what you want to plant.", "I'll check each plant and find native swaps for the listed ones."], links: [] };
    case "off_topic":
      return { say: ["That one's outside my garden.", "I can check plants for your state, fix your plant list, or write a note to a shop."], links: [] };
  }
}
