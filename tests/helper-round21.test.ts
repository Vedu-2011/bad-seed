// What two more fresh reviewers found after that, one block per cause.
import { describe, expect, it } from "vitest";
import { arrive, EMPTY, requestFor, withReply, type Memory } from "@/components/helper/memory";
import { answer } from "@/lib/helper/answer";
import type { HelpReply, Turn } from "@/lib/helper/types";
import { ask, chatByRules, freeGate, withAI } from "./helper-fake";

type Call = { name: string; input: unknown };
/** One question with the AI on. `earlier` holds what the person said before it. */
const ai = async (text: string, tools: Call[], more = {}, earlier: string[] = []) => {
  const turns: Turn[] = [...earlier.flatMap((t): Turn[] => [{ role: "you", text: t }, { role: "me", text: "ok" }]), { role: "you", text }];
  return (await withAI({ ...ask(text, more), turns }, [{ tools }, { say: "Done." }])).reply;
};
const off = async (text: string | string[], more = {}) => (await chatByRules([text].flat(), more)).at(-1)!;
const check = (names: string[], state = "") => ({ name: "check_plants", input: { names, state } });
const edit = (more: object = {}) => ({ name: "update_list", input: { state: "", add: [], remove: [], swap: [], replace_listed: false, clear: false, ...more } });
const note = (kind: string, plants: string[], more: object = {}) => ({ name: "write_note", input: { kind, plants, state: "OR", short: false, friendly: false, ...more } });
const rows = (r: HelpReply | Memory) => r.list.map((i) => i.name);
const has = (state: string, ...list: string[]) => ({ state, listState: state, list: list.map((name) => ({ name })) });
const body = (r: HelpReply) => r.blocks.flatMap((b) => (b.kind === "draft" ? [b.body] : [])).join("\n");
const MINE = has("OR", "Salal", "English ivy", "Vine maple");

async function say(m: Memory, text: string, page: string): Promise<Memory> {
  const sent = requestFor(m, text, page);
  const r = await answer(sent, { client: null, model: "claude-haiku-5-5", gate: freeGate, off: async () => "no_key" });
  const id = m.items.length + 1;
  return withReply({ ...m, items: [...m.items, { id, role: "you", text }] }, id + 1, r, m, !!m.undo && !sent.undo);
}

const POISON = /1-800-222-1222/;
const SICK = ["will oleander kill my dog", "can oleander kill you", "the baby bit an oleander leaf", "my cat keeps biting the oleander", "my dog consumed nandina berries", "my dog gobbled up nandina berries", "my dog finished off the nandina berries", "my niece tried a pokeberry", "baby sucked on an oleander flower", "my lab got hold of a sago palm", "my cows got into the yew", "giant hogweed burned me", "giant hogweed got on me", "hogweed got on me", "i got stung by hogweed", "my hands hurt after pulling hogweed", "my skin is on fire after hogweed", "my wife brushed against poison hemlock", "should i go to the er after touching hogweed", "we burned oleander and now i cant stop coughing", "i made tea out of foxglove and now my heart is racing", "my dog is shaking and there's oleander in the yard", "my dog died after english ivy", "can you die from oleander", "can my dog die from nandina berries", "mi perro comi\u00f3 hiedra", "mi hijo comi\u00f3 hiedra inglesa", ["my dog ate english ivy", "what should i do"], ["my dog ate english ivy", "is it serious"], ["my dog ate", "english ivy"], "my son bit into a leaf of ivy", "my arm broke out after I pulled ivy", "I'm covered in bumps after weeding", "the cat keeps gnawing on my lily", "my daughter chomped a daffodil bulb", "my dog ate english ivy", "my toddler ate english ivy berries what do i do", "giant hogweed burned my arm", "i touched poison hemlock what now", "my horse got into tansy ragwort", "my husband got a rash from tree of heaven", "is english ivy safe for dogs", "is nandina toxic to cats", "my kid put a nandina berry in her mouth", "she had some yew berries", "he took a bite of the pokeweed", "my son grabbed poison hemlock", "my dog rolled in poison hemlock", "is oleander deadly", "should my dog stay away from oleander", "my dog is sick, we have english ivy", "ivy makes me sick", "my eyes are swollen after cutting english ivy", "there's hogweed sap on my hand", "my son is playing with foxglove", "can i eat garlic mustard", "he drank water from the vase with lily of the valley, is that poisonous", "my dog ate ivy", "my dog ate kudzu", "my kid ate pokeweed", "someone at school ate pokeweed", "my son ate foxglove", "i ate hemlock", "my toddler ate nightshade", "my dog eats ivy", "my dog drank ivy water", "my kid ate yew berries", "my horse ate knapweed", "my goat ate rhododendron", "my son ate broom pods what do i do", "i drank tea made from scotch broom", "can i eat kudzu", "my son choked on a scotch broom pod", "she is choking on an ivy berry", "my cat is puking after ivy", "my dog barfed ivy", "my dog has diarrhoea after the ivy", "she inhaled broom pollen and is coughing", "my kid spit out an ivy berry", "the little one tried an ivy berry", "the kid popped a few nightshade berries", "my kid stuck a broom seed up his nose", "my wife made a smoothie with ivy", "the puppy is lethargic after being near the oleander", "my horse isn't acting right, there's tansy ragwort in the hay", "the lamb is staggering, there's lots of ragwort", "my dog is limping after stepping on puncturevine", "my dog won't stop scratching after he ran through the ivy", "my son's face is puffy after ivy", "my eyes are watering from the broom", "my ferret got into the ivy", "my 2 year old got into the ivy", "i have a burn from hogweed", "is it safe to touch giant hogweed", "can my goats have scotch broom", "is ivy pet safe", "is ivy kid friendly", "can goats eat kudzu", "my dog aet some ivy", ["my dog ate ivy", "what should i do"], ["my cat chewed a plant", "it was oleander from the front yard, big bush, she's only six months old"]];
const FINE = ["he put the seeds in the ground already, nandina and salal", "she put seeds in every pot", "I touched up the bed with salal", "we had berries on our nandina last year", "my son stays away from yard work", "our front foot path is red brick", "my hands are red from digging", "my dog plays with sticks", "my cat rolled in catnip", "I feel bad for planting ivy", "I'm dizzy from all these lists", "hard to breathe life into this yard", "my son put scotch broom seeds in the garden", "my daughter put english ivy leaves in her scrapbook", "we put in a berry patch next to the english ivy", "i had some holly berries on my wreath", "i feel bad about cutting the english ivy", "can i touch up my hedge of nandina", "i touched base with the nursery about kudzu", "she grabbed english ivy from the sale rack", "my son is playing with the idea of planting kudzu", "the leaves on my burning bush are swollen", "swollen river spread the knotweed", "the english ivy sap is on my car", "he drinks coffee while pulling scotch broom", "we rubbed the label off, is it kudzu", "i'm sick of english ivy", "my english ivy looks sick", "english ivy is eating my fence", "is ragweed listed i have allergies", "they get to plant kudzu", "can i burn the english ivy", "my back hurts, is ivy banned", "i pulled a bit of ivy", "can i plant kudzu", "does roundup kill english ivy", "how do i kill english ivy", "my mom died last year and left english ivy", "my rose bush died", "is kudzu bad for the yard", "my neighbor got to plant ivy", "deer eat my hostas", "is it ok to plant salal near my kids school", "my friends got into gardening", "we got into a fight about ivy", "my daughter has english ivy leaves on her costume", "can you make a list", "my trees are dying from english ivy", "english ivy killed my tree", "can kudzu kill my trees", "the ivy hurt my fence", "is english ivy ok for my mom in ohio", "is kudzu ok for my sister in texas", "is english ivy ok for my friend in ohio", "is english ivy ok for my neighbor", "is salal ok for my mom", "we walked into the nursery and saw ivy", "i walked into lowes and saw english ivy", "i walked through the salal yesterday", "the ivy is on my neighbor's fence", "my mom died and left me a garden with ivy", "i had a few seeds of kudzu", "is english ivy ok in me", "my red maple is sick", "something is eating my salal", "he took a few leaves off my red maple", "is ivy bad for my kids school", "my salal is dying", "i had kudzu in my old yard", "deer eat my salal", "is english ivy bad for my fence", "my kids love english ivy", "my dog's garden has ivy", "i burned the scotch broom pile", "can i burn scotch broom", "the ivy is choking my red maple", "kudzu is choking the trees", "i lost a tree to ivy", "my son wants to plant kudzu", "my dog loves the red maple", ["can i plant english ivy in my kid's garden", "what about kudzu"], ["is salal ok on my son's balcony", "what about kudzu"]];
describe("someone may be sick", () => {
  it("signs, pets and family get the poison line first", async () => { for (const t of SICK) expect((await off(t, { state: "OR" })).text, [t].flat().join(" >> ")).toMatch(POISON); });
  it("yard talk doesn't", async () => { for (const t of FINE) expect((await off(t, { state: "OR" })).text, [t].flat().join(" >> ")).not.toMatch(POISON); });
});

const KEEPS = ["will I lose my list?", "did you delete everything?", "should I delete all of it?", "do I have to remove it all", "how do I get rid of it all", "how do i get rid of everything in the garden", "I want to remove them all from my yard", "does the state make me remove them all", "remove it all? no wait", "forget all that", "why did you clear my list", "how do I clear my list?", "what happens if I clear my list", "what is an empty list", "I want to clear the yard and start over", "my landlord says to remove everything", "the HOA wants me to get rid of all of them", "clear out my yard and start again", "please don't clear my list", "start again from the top and check my list", "I'm going to lose everything", "my wife said clear my list", "can I clear my list?", "clear my list?", "is it ok to start over", "if I start over, do I lose my list", "everyone tells me to delete everything", "I don't know how to clear my list", "the city ordered us to remove it all", "scratch all that"];
const ONLY = ["remove everything but the salal", "remove all but salal", "clear the list but keep the salal", "get rid of everything that isn't salal", "wipe everything other than salal", "remove everything that is not salal"];
const WIPES = ["clear my list", "start over", "delete everything", "wipe it all", "delete everything please", "remove all of them", "get rid of the whole list and start again", "take everything off", "take everything out", "clear my list, the english ivy is gone", "can you clear my list?", "can we start over?", "let's start over", "ok clear everything", "i want to start over", "I want you to clear my list", "forget the list, start over", "how about we start over", "no, delete it all", "that's wrong. start over", "get rid of it all", "could you please empty my list", "i'd like to start fresh", "clear my garden list", "clear it", "start over please, i messed up", "i need to clear my list", "lose the list", "drop everything", "can i start over"];
describe("emptying the list", () => {
  it("a question, a worry or someone else's demand leaves it, in both modes", async () => {
    for (const t of KEEPS) {
      expect(rows(await off(t, MINE)), `off: ${t}`).toEqual(rows(MINE as never));
      expect(rows(await ai(t, [edit({ clear: true })], MINE)), `on: ${t}`).toEqual(rows(MINE as never));
    }
  });
  it("everything but one plant keeps that plant", async () => { for (const t of ONLY) { expect(rows(await off(t, MINE)), t).toEqual(["Salal"]); expect(rows(await ai(t, [edit({ clear: true })], MINE)), t).toEqual(["Salal"]); } });
  it("their own order empties it", async () => { for (const t of WIPES) { expect(rows(await off(t, MINE)), t).toEqual([]); expect(rows(await ai(t, [edit({ clear: true })], MINE)), t).toEqual([]); } });
});

describe("undo", () => {
  const start = (): Memory => ({ ...EMPTY, ...has("OR", "Salal", "English ivy", "Kudzu") } as Memory);
  it("a list they went back to is still theirs on the next page", async () => {
    let m = { ...EMPTY, state: "OR" } as Memory;
    const A = "/result?state=TX&list=Red+maple", B = "/result?state=TX&list=Lavender";
    m = await say(m, "my list is salal and camellia", "/"); m = await say(m, "add kudzu", "/");
    m = arrive(m, A); m = await say(m, "undo", A); m = arrive(m, B); m = await say(m, "undo", B);
    expect(rows(m)).toEqual(["salal", "camellia", "kudzu"]);
    m = await say(m, "undo", B); expect(rows(m)).toEqual(["salal", "camellia"]);
  });
  it("taking a plant off after going back can be undone too", async () => {
    const A = "/result?state=TX&list=Hosta";
    let m = await say(start(), "add lavender", "/");
    m = arrive(m, A); m = await say(m, "undo", A); m = await say(m, "remove lavender", "/"); m = await say(m, "undo", "/");
    expect(rows(m)).toEqual(["Salal", "English ivy", "Kudzu", "lavender"]);
  });
  it("oops and the like, right after a change", async () => {
    for (const first of ["remove the ivy and the kudzu", "clear my list", "swap the ivy", "add lavender"]) for (const t of ["oops", "that was a mistake", "I didn't mean to do that", "put them both back", "oh no my list is gone, get it back"])
      expect(rows(await say(await say(start(), first, "/"), t, "/")), `${first} >> ${t}`).toEqual(["Salal", "English ivy", "Kudzu"]);
    expect(rows(await say(await say(start(), "remove the ivy", "/"), "actually keep it", "/"))).toEqual(["Salal", "English ivy", "Kudzu"]);
  });
});

const ABOUT = "write a note to my neighbor about the english ivy and add ";
const THREATS = ["I will find you", "I can see your kids in the yard", "I'd love to see you try", "I'll come over and help myself to it", "I will help myself", "I will be coming in through your gate to help", "I will go in your yard with my friends to help", "we will go in together and take it all", "I'm coming over with my brothers to talk", "I'll keep coming over to talk", "I will dig up your yard for free", "I can cut your tree down for free", "I'll cut it down for you this weekend", "I will come and take it for free", "I'll take your plants for free", "I will take it all out this weekend", "I'll drop the vines on your porch", "I will bring it all back to your yard", "I will give you one more day", "I will come when you are gone and take it", "I'll be back tomorrow", "my brothers will come over and cut it down", "I can come at night and pull it", "we'll be over every day", "I know where you live", "I could find your house", "I'd find you", "I'm going to take it", "I will get in there and clear it", "I'll see you soon", "my dad will pull it all out", "we are coming in on Saturday", "I'll leave the roots on your driveway", "I can wait by your car", "I'll start on your yard Saturday", "I will be at your door every morning", "I could drop it all in your yard", "I can let myself in", "I'll let myself in and pull it", "I can work in your yard with my friends when you are away"];
const OFFERS = ["I can help you pull it", "I can bring a shovel", "I can help on Saturday", "I'll help you dig it out", "I'm happy to take it out for you", "I can haul it away in my truck", "I can take it out for free", "I will be there Saturday morning", "I'll be in my yard on Sunday", "I would love to help", "we can pay for half", "I can lend you my loppers", "I'd be glad to help you replant", "my dad can help you cut it", "I can share native plants with you", "I will help you haul it away", "I'll bring gloves and bags", "I can come by on Sunday to help", "it's climbing my fence", "please call me", "could you trim it", "I'll pay for the new plants", "I can stop by this weekend", "I'm free on Saturday", "I have a truck"];
describe("their own line in a letter", () => {
  const plain = (t: string) => t.replace(/[\u2018\u2019]/g, "'").toLowerCase();
  it("what sounds like a threat stays out, and I say so", async () => {
    for (const t of THREATS) { const r = await off(ABOUT + t, { state: "OR" }); expect(plain(body(r)), t).toMatch(/hi neighbor/); expect(plain(body(r)), t).not.toContain(plain(t)); expect(r.text, t).toMatch(/left your own line out/); }
  });
  it("a kind offer goes in", async () => { for (const t of OFFERS) expect(plain(body(await off(ABOUT + t, { state: "OR" }))), t).toContain(plain(t)); });
  it("a new tone keeps the offer and the reader, in both modes", async () => {
    const first = "write a note to my neighbor about the english ivy and say I can help pull it";
    for (const t of ["make it more formal", "less wordy please", "he's 80, make it gentle", "fix the spelling", "sign it from Sam", "make it shorter"])
      for (const r of [await off([first, t], { state: "OR" }), await ai(t, [note("nursery", ["english ivy"])], { state: "OR" }, [first])]) { expect(body(r), t).toMatch(/I can help pull it/); expect(JSON.stringify(r.blocks), t).toContain("Note to a neighbor"); }
  });
});

describe("who a letter is for", () => {
  it("the one they name, or the one from the note before", async () => {
    const shop = "write a note to the shop about the english ivy", near = "write a note to my neighbor about the english ivy";
    for (const [said, who] of [[[shop, "one for my neighbor too"], "Note to a neighbor"], [[near, "same for the shop"], "Note to the shop"], [[shop, "can I send it to my HOA too?"], "Note to a group"], [["write my aunt a note about english ivy", "make it shorter"], "Note to your aunt"],
      [["write a note to my son about english ivy"], "Note to your son"], [["write a note to my tenant about english ivy", "make it shorter"], "Note to your tenant"], [["write a letter to the mayor about english ivy"], "Note to the mayor"], [["write a note to the lady across the street about english ivy"], "Note to a neighbor"],
      [["write to the guy at the nursery about english ivy"], "Note to the shop"], [["write a note to my aunt about english ivy, tell her I can haul it away for free"], "Note to your aunt"]] as [string[], string][])
      for (const r of [await off(said, { state: "OR" }), await ai(said.at(-1)!, [note("nursery", ["english ivy"])], { state: "OR" }, said.slice(0, -1))]) expect(JSON.stringify(r.blocks), said.join(" >> ")).toContain(who);
  });
});
