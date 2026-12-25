/** What the chat may say about Bad Seed itself. Every line is written here, and every number is read from the files /method reads. */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { loadBundle, loadStates } from "@/lib/data";
import { countStates, offeredStates, stateName } from "@/lib/states";
import { gapsFor } from "./facts";

export const TOPICS = [
  "how_it_decides", "word_meanings", "accuracy", "states_and_lists", "missing_lists", "privacy", "extension", "cost", "who_made_it", "this_chat",
  "poison", "plant_care", "removal", "prices_and_shops", "photos", "legal_advice", "which_plant", "other_language", "off_topic", "greeting",
] as const;
export type Topic = (typeof TOPICS)[number];
export interface Info { say: string[]; links: { label: string; href: string }[] }

const Totals = z.object({ total: z.number(), right: z.number(), wrong: z.number(), cant_tell: z.number() });
const RealTitles = z.object({ app_reader: Totals, titles_that_name_no_single_plant: z.number() });
const realTitles = () => RealTitles.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "benchmark", "shop-titles.json"), "utf8")));

/** Outside help. I opened each of these pages on Dec 25, 2026 before linking it. */
export const OUTSIDE = {
  poisonControl: { label: "Poison Control (people)", href: "https://www.poison.org/" },
  aspca: { label: "ASPCA plant list (pets)", href: "https://www.aspca.org/pet-care/aspca-poison-control/toxic-and-non-toxic-plants" },
  extension: { label: "Find your local extension office", href: "https://extension.org/find-cooperative-extension-in-your-state/" },
  usda: { label: "USDA PLANTS", href: "https://plants.usda.gov/" },
} as const;

export function siteInfo(topic: Topic, state: string): Info {
  switch (topic) {
    case "how_it_decides":
      return {
        say: ["I match the plant's name to one plant, then look it up in the federal and state lists I read.", "My rules pick the answer, not the AI.", "If a name fits more than one plant, I say I can't tell."],
        links: [{ label: "How I decide", href: "/method" }, { label: "My sources", href: "/method#sources" }],
      };
    case "word_meanings":
      return {
        say: ["A noxious weed list is a state or federal list that is law.", "Being on one doesn't always mean a shop can't sell the plant.", "“Banned from sale” means I have the state's own words limiting sales, and I show them.", "An invasive list is advice from a council or agency, not a law."],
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
        say: [`I check the federal list everywhere, plus lists for ${countStates(offeredStates(b.entries))}`.replace(/\.?$/, "."), `That's ${lists} lists in all.`, ...(state && !loadStates().includes(state) ? [`For ${stateName(state)} I only have the federal list.`] : [])],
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
        say: ["What you type here goes to my server and to Anthropic, whose AI helps write the reply.", "I don't save the chat on my server.", "It stays in this browser tab until you close it or press Clear.", "Please leave out names and addresses."],
        links: [{ label: "The privacy page", href: "/privacy" }],
      };
    case "extension":
      return {
        say: ["The Chrome extension checks the plant page you have open at a shop.", "On a computer, download the zip and unzip it.", "Open chrome://extensions, turn on Developer mode, press “Load unpacked” and choose that folder.", "On a phone, try the demo shop instead."],
        links: [{ label: "Get the extension", href: "/extension" }, { label: "Try the demo shop", href: "/demo-shop" }],
      };
    case "cost":
      return { say: ["Bad Seed is free, the site and the extension."], links: [{ label: "Get the extension", href: "/extension" }] };
    case "who_made_it":
      return { say: ["Vedhanth built Bad Seed for CrackleHacks."], links: [{ label: "How it works", href: "/method" }] };
    case "this_chat":
      return {
        say: ["I'm AI plus rules, not a person.", "The AI reads your question and helps write the reply.", "The answers on the cards come from my rules and the lists.", "The AI can be wrong, so open the source link before you act."],
        links: [{ label: "How I decide", href: "/method" }],
      };
    case "poison":
      return {
        say: ["I don't have poison facts.", "If someone ate or touched a plant, call Poison Control at 1-800-222-1222, or 911 if they collapse or can't breathe.", "For a pet, call ASPCA Poison Control at 888-426-4435."],
        links: [OUTSIDE.poisonControl, OUTSIDE.aspca],
      };
    case "plant_care":
      return {
        say: ["I don't have sun, soil, water or size facts.", "Your local extension office does, and it knows your area.", "I can check any plant against your state's lists and find native swaps."],
        links: [OUTSIDE.extension, OUTSIDE.usda],
      };
    case "removal":
      return {
        say: ["I don't give advice on removing or killing plants.", "Your local extension office can tell you what works where you live.", "I can check the plant or find a native one to put there next."],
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
      return { say: ["I can only write in English for now.", "Puedo revisar una planta si me escribe su nombre y su estado."], links: [] };
    case "greeting":
      return { say: ["Hi! Tell me your state and what you want to plant.", "I'll check each plant and find native swaps for the listed ones."], links: [] };
    case "off_topic":
      return { say: ["That one's outside my garden.", "I can check plants for your state, fix your plant list, or write a note to a shop."], links: [] };
  }
}
