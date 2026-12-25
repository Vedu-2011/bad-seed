import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { splitList } from "../lib/clean";
import { compactBundle, expandBundle } from "../lib/ext-bundle";
import { buildIndex, extensionNames, indexFor, matchName, nameCheckFor, type NameOnly } from "../lib/match";
import { readPage } from "../lib/pagename";
import { DataBundle } from "../lib/schema";
import { BACK_OK, FRONT_OK } from "../lib/shopnames";
import { shop } from "./shop-names";

// The last step of the title reader (lib/shopnames.ts) on the real data. Every title and variety here is made up; none comes from a scored set.
const bundle = DataBundle.parse(JSON.parse(fs.readFileSync("public-data/live/bundle.json", "utf8")));
const other: NameOnly[] = JSON.parse(fs.readFileSync("public-data/live/names_other.json", "utf8"));
const before = buildIndex(bundle.taxa, other);
const site = buildIndex(bundle.taxa, other, undefined, shop);
const small = expandBundle(JSON.stringify(compactBundle({ ...bundle, ...extensionNames(bundle, other, shop) }, {}))).bundle;
const ext = indexFor(small);

const onSite = (title: string) => matchName(title, site);
const onPage = (title: string) => {
  const page = readPage({ jsonLd: [], ogTitle: title, h1: title }, ext);
  return page ? matchName(page.name, ext) : null;
};

describe("a shop title with a variety in it gets its plant", () => {
  it.each([
    ["Tomato Moonlight Parade F1 Seed", "Solanum lycopersicum"],
    ["Moonlight Parade Tomato Seeds", "Solanum lycopersicum"],
    ["Beet Seeds, Moonlight Parade", "Beta vulgaris"],
    ["Edamame Seeds, Little Lantern", "Glycine max"],
    ["Moonlight Parade Avocado Tree", "Persea americana"],
    ["Watermelon Moonlight Organic Seed", "Citrullus lanatus"],
    ["Tree Tomato Seeds", "Solanum betaceum"], // not the tomato
    ["Narrow Leaf Purple Coneflower", "Echinacea angustifolia"], // not the purple coneflower, E. purpurea
  ])("%s → %s, in the paste box and on a shop page", (title, name) => {
    expect(matchName(title, before).usda_symbol).toBeNull();
    expect(onSite(title).proposed_name).toBe(name);
    expect(onPage(title)?.proposed_name).toBe(name);
  });

  it("says which words it took for the variety", () => {
    const m = onSite("Moonlight Parade Tomato Seeds");
    expect(m.variety_text).toBe("Moonlight Parade seeds");
    expect(m.confidence_note).toContain("I read “Moonlight Parade” as a variety name");
  });
});

describe("a shop page whose own Latin name is another plant", () => {
  const read = (labelled: string | null) => readPage({ jsonLd: [], ogTitle: "Moonlight Parade Tomato Seeds", h1: "Moonlight Parade Tomato Seeds", labelled }, ext)!;
  it("is not read by the title alone", () => {
    expect(read("Physalis philadelphica").disagree).toBe(true);
    expect(read("Solanum lycopersicum").disagree).toBeUndefined();
    expect(read(null).disagree).toBeUndefined();
  });
});

describe("a title that could be another plant, or no plant, stays Can't tell", () => {
  it.each([
    "Moonlight Parade", // no plant named
    "Moonlight Squash Seeds", // four species are sold as squash
    "California Lilac", // the whole genus
    "Egyptian Wheat Seed", // a sorghum
    "Celosia Moonlight Orange Seed", // a colour
    "Celosia Twisted Strawberry", // a flavour
    "Hoya Sweetheart",
    "Purple Moonlight Blue Flag Iris", // a native iris, not the yellow flag iris on the lists
    "Tomato Fertilizer 5 lb",
    "Tomato Cage",
    "Tomato and Basil Seeds",
    "Heirloom Tomato Seed Collection",
    "Hummingbird Nectar Protector, Orange",
    "Cedar Butterfly House, Celery",
    "Biddy-biddy or Bermuda buttercup", // two plants
    "Amaranth Seeds, Moonlight Orange",
    "Tomato Moonlight", // nothing says the rest is a variety
  ])("%s", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  // Found by the review of Dec 23: names that several plants share, other goods, and short Latin names.
  it.each([
    "Bluebonnet Seeds", "Banana Plant", "Snake Plant", "Elephant Ear Bulbs", "Fan Palm Tree", "Flag Iris",
    "Artificial Tomato Plant", "Tomato Plant Support", "Bittersweet Vine (C. scandens)", "Moonlight Parade Tomato Seeds (P. philadelphica)",
  ])("%s, in the paste box and on a shop page", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });
  // Found by the second review: crop words that shops also use for other plants, goods named after a plant, and a second plant after a comma.
  it.each([
    "Cleveland Pear Tree", "Capital Pear Tree", "Bradfrod Pear Tree", "Issai Kiwi Vine", "Kiwi Berry Vine", "Heritage Raspberry Bush", "Raspberry Bush",
    "Corn Plant", "Mass Cane Corn Plant", "Candy Corn Vine", "Popcorn Plant", "Texas Scarlet Quince Shrub", "Autumn Brilliance Serviceberry Tree", "Purple Hull Pea Seeds",
    "Pea Shrub", "Michihili Cabbage Seeds", "Belgian Endive Seeds", "Perpetual Spinach Seeds", "Evergreen Onion Seeds", "Alexandria Strawberry Seeds", "Thomas Walnut Tree",
    "Vietnamese Cilantro Plant", "String Bean Plant", "Dragon's Blood Tree", "Cracker Jack Seeds", "Jack Frost Plant", "Ponderosa Tree Seeds", "Sweetheart Tree", "Mercury Seeds",
    "Bunny Hop Plant", "Blind Date Seeds", "Tromboncino Zucchini Seeds", "Vana Tulsi Basil Seeds", "Peggy Clarke Apricot Tree", "Serpent Cucumber Seeds",
    "Tomato Plant Clips", "Tomato Plant Grow Light", "Avocado Tree Growing Vase", "Potato Plant Grow Bags", "Cotton Seed Meal", "Neem Tree Leaves", "Peach Tree Leaf Curl Fungicide",
    "Apple Tree Swing", "Tomato Seed Packet Tin",
  ])("%s, in the paste box and on a shop page", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });
  // A colour or a place in front of a listed plant's name. The old answer was right, and a looser name must not hide it.
  it.each([
    ["White Pampas Grass", "Cortaderia selloana"], ["Purple Nut Grass", "Cyperus rotundus"], ["Red Natal Grass", "Melinis repens"], ["White Arum Lily", "Zantedeschia aethiopica"],
    ["Pink Baby's Breath", "Gypsophila paniculata"], ["Red Strawberry Guava", "Psidium cattleianum"], ["White Crown Vetch", "Securigera varia"],
    ["Dwarf Japanese Knotweed", "Polygonum cuspidatum"],
  ])("%s is still %s", (title, name) => {
    expect(matchName(title, before).proposed_name).toBe(name);
    expect(onSite(title).proposed_name).toBe(name);
    expect(onPage(title)?.proposed_name).toBe(name);
  });
  // The paste box knows these plants. The extension doesn't, and must not find another plant inside the name.
  it.each([["Shadow Beni Seeds", "Sesamum orientale"], ["Cotton's Milkvetch Seeds", "Gossypium hirsutum"], ["Mountain Sweet Cicely Seeds", "Ceanothus americanus"]])("%s is not %s", (title, not) => {
    expect(onSite(title).proposed_name).not.toBe(not);
    expect(onPage(title)?.proposed_name ?? "").not.toBe(not);
  });
  it("reads a whole everyday name before a variety of a shorter one", () => {
    expect(onSite("Pygmy Date Palm").proposed_name).toBe("Phoenix roebelenii");
    expect(onSite("Coral Honeysuckle Vine").proposed_name).toBe("Lonicera sempervirens"); // was Lonicera japonica, which is on lists
    expect(onPage("Coral Honeysuckle Vine")?.proposed_name).toBe("Lonicera sempervirens");
    // A native, not the listed black bindweed ("wild buckwheat"). The extension doesn't have it, but knows it is another plant.
    expect(matchName("Snow Wild Buckwheat", before).proposed_name).toBe("Polygonum convolvulus");
    expect(onSite("Snow Wild Buckwheat").proposed_name).toBe("Eriogonum niveum");
    expect(onPage("Snow Wild Buckwheat")?.usda_symbol ?? null).toBeNull();
    // GRIN's name for a kind of the listed species, under another spelling: the listed answer stays.
    expect(onSite("Chinese Strawberry Guava").proposed_name).toBe("Psidium cattleianum");
  });

  it("never reads New Zealand spinach as spinach", () => {
    expect(onSite("Spinach Seeds, New Zealand").proposed_name).not.toBe("Spinacia oleracea");
    expect(onPage("Spinach Seeds, New Zealand")?.proposed_name).not.toBe("Spinacia oleracea");
  });
});

describe("a one-word crop name next to a word I don't know", () => {
  it.each([
    // Listed plants that carry a crop's name.
    "Kangkong Spinach Seeds", "Ong Choy Spinach Seeds", "Rau Muong Spinach Seeds", "Hollow Stem Spinach Seeds", "Hollow Heart Spinach Seeds", "Spinach Seeds, Kangkong", "Spinach Seeds - Ong Choy",
    "Spinach 'Kangkong' Seeds", 'Spinach "Water" Seeds', "Soda Apple Seeds", "Apple Seeds - Tropical Soda", "Pokak Eggplant Seeds", "Makhua Phuang Eggplant Seeds", "Eggplant 'Turkey Berry' Seeds",
    "Eggplant Seeds, Pokak", "Floating Pond Lettuce Plants", "Nile Lettuce Plant", "Aquatic Lettuce Plant", "Lettuce Seeds - Water", "Lettuce Seeds, Nile", "Flamingo Celery Plant", "Java Celery Plant", "Osage Apple Tree",
    // Other plants that carry a crop's name.
    "Sylvetta Arugula Seeds", "Rustic Arugula Seeds", "Wasabi Arugula Seeds", "Arugula Seeds, Sylvetta", "Okinawan Spinach Plant", "Surinam Spinach Seeds", "Molokhia Spinach Seeds", "Callaloo Spinach Seeds",
    "Magenta Spinach Seeds", "Black Turmeric Rhizome", "Blue Turmeric Rhizome", "Three Cornered Leek Bulbs", "Few Flowered Leek Bulbs", "Babaco Papaya Plant", "Bambara Peanut Seeds", "Cempedak Jackfruit Seeds",
    "Kwini Mango Tree", "Cucamelon Cucumber Seeds", "Guinea Corn Seeds", "Opium Lettuce Seeds", "Everglades Tomato Seeds", "Devil's Tomato Seeds", "Litchi Tomato Seeds", "Sodom's Apple Plant", "Hican Pecan Tree",
    "Star Cucumber Seeds", "Tomato Seeds, Tulsi",
    // Found by the fourth review. The first three lines are listed plants under a crop's name.
    "Pokak Egg Plant Seeds", "Makhua Phuang Egg Plant Seeds", "Prickly Egg Plant Seeds", "Egg Plant 'Turkey Berry' Seeds", "Egg Plant Seeds, Pokak", "Sundakkai Eggplant Seeds", "Takokak Eggplant Seeds", "Terung Pipit Eggplant Seeds",
    "Aquatic Leaf Lettuce Plant", "Nile Head Lettuce Plant", "Lettuce 'Willow Leaf' Seeds", "Lettuce Seeds - Willowleaf", "Lettuce Seeds - Duck", "Lettuce Seeds - Wall", "Safflower 'Woolly' Seeds", "Safflower Seeds - Woolly", "Distaff Safflower Seeds",
    "Jeweled Safflower Seeds", "Cucumber 'Gooseberry' Seeds", "Okra Seeds - Bastard", "Torpedo Switchgrass", "Guinea Switchgrass", "Johnson Switchgrass", "Japanese Blood Switchgrass", "Buffel Switchgrass", "Switchgrass Seeds, Torpedo",
    "Everglades Cherry Tomato Seeds", "Bambara Pea Nut Seeds", "Cempedak Jack Fruit Seeds", "Tamarillo Tomato Seeds", "Naranjilla Tomato Seeds", "Tomatillo Tomato Seeds", "Galapagos Tomato Seeds", "Hairy Lychee Tree", "Dragon Eye Lychee Tree",
    "Quandong Peach Tree", "Jilo Eggplant Seeds", "Caigua Cucumber Seeds", "Mouse Watermelon Seeds", "Watermelon Berry Plant", "Lettuce Tree Seeds", "Peach Vine Seeds", "Corn Seeds, Shattercane",
    // Not a live plant.
    "Ceramic Pineapple Plant", "Crochet Tomato Plant", "Wooden Apple Tree", "Metal Apple Tree", "Felt Lettuce Seeds", "Corn Seeds Packet Holder", "Silk Boston Fern", "Preserved Boston Fern",
  ])("%s stays Can't tell", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  it.each([["Honeycrisp™ Apple Tree", "Malus pumila"], ["Spinach Seeds", "Spinacia oleracea"], ["Prairie Moonlight Switchgrass", "Panicum virgatum"], ["Lettuce Seeds", "Lactuca sativa"], ["Okra Seeds", "Abelmoschus esculentus"], ["Heavy Metal Switchgrass", "Panicum virgatum"], ["Moonlight Parade Tomatoes Seeds", "Solanum lycopersicum"], ["Moonlight Peaches Tree", "Prunus persica"],
    ["Tomato Moonlight Giant Seed", "Solanum lycopersicum"]])("%s still answers", (title, name) => {
    expect(onSite(title).proposed_name).toBe(name);
    expect(onPage(title)?.proposed_name).toBe(name);
  });
});

describe("the crops that may stand next to a word I don't know", () => {
  it("share their name with no listed plant of another species", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    const grin = new Map(shop.plants.map(([sym, , , names]) => [sym, names]));
    const species = (name: string) => name.replace("×", "").split(" ").slice(0, 2).join(" ");
    const named = bundle.taxa.filter((t) => listed.has(t.usda_symbol)).flatMap((t) => [...t.common_names, ...(grin.get(t.usda_symbol) ?? [])].map((n) => [n, t.accepted_name] as const));
    const shared = named.filter(([n, accepted]) => {
      const last = n.toLowerCase().split(/[\s-]+/).pop()!;
      const crop = onSite(last).proposed_name;
      return (FRONT_OK.test(last) || BACK_OK.test(last)) && !!crop && species(crop) !== species(accepted);
    });
    expect(shared).toEqual([]);
    expect(named.some(([n]) => /eggplant$/i.test(n))).toBe(true); // why eggplant is not one of them
    expect(FRONT_OK.test("eggplant") || BACK_OK.test("eggplant")).toBe(false);
  });
});

describe("a name that only looks like a plant that is on no list", () => {
  // Two sources, two spellings: GRIN writes Psidium cattleyanum and Calamagrostis epigejos, the lists write P. cattleianum and C. epigeios.
  it("never comes from a second spelling of a listed plant's Latin name", () => {
    for (const title of ["Cherry Guava Tree", "Yellow Cherry Guava", "Cattley Guava Tree", "Bush Grass Plug", "Hawaiian Tree Hibiscus", "Tropical Kudzu Seeds"]) {
      expect(onSite(title).proposed_name ?? "", title).not.toMatch(/cattleyanum|epigejos|tiliaceus var\.|Neustanthus/);
      expect(onPage(title)?.proposed_name ?? "", title).not.toMatch(/cattleyanum|epigejos|tiliaceus var\.|Neustanthus/);
    }
  });

  it("holds for every plant in the names file that USDA doesn't have", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    const two = (n: string) => n.toLowerCase().replace(/×/g, "").replace(/\s+/g, " ").trim().split(" ").slice(0, 2).join(" ");
    const known = new Set([...bundle.taxa.filter((t) => listed.has(t.usda_symbol)).flatMap((t) => [t.accepted_name, ...t.synonyms]), ...bundle.entries.flatMap((e) => (e.listed_as ? [e.listed_as] : []))].map(two));
    expect(shop.plants.filter(([sym, name]) => sym.startsWith("GRIN-") && name.includes(" ") && known.has(two(name))).map((p) => p[1])).toEqual([]);
  });

  // A word that describes plus the name of a whole group is not one plant. Shops write these about any plant of the group.
  it.each([
    "Perennial Grass Seed", "Variegated Philodendron", "Lucky Bean Plant", "Variegated Grass", "Sacred Datura Seeds", "Variegated Fig Tree", "Panache Variegated Fig",
    "Common Clover Seed", "Umbrella Palm", "Common Trumpet Vine", "Lemon Guava Tree", "Wild Kale Seeds", "Dwarf Euonymus", "Wild Rose Seeds", "Yellow Raspberry Plant",
    "Common Sage Plant", "Yellow Onion Seeds", "Red Rose Bush", "Purple Magnolia Tree", "Blue Iris Bulbs", "Tree Wisteria", "Purple Tree Wisteria", "Autumn Gold", "Bedding Grass", "Sweet Broom Shrub",
  ])("%s stays Can't tell", (title) => {
    expect(onSite(title).usda_symbol).toBeNull();
    expect(onPage(title)?.usda_symbol ?? null).toBeNull();
  });

  // USDA files GRIN's Cynodon incompletus and Polygonum cuspidatum var. compactum under the listed plant, so the listed answer stays.
  it("keeps the listed plant when USDA counts the name as that plant", () => {
    expect(onSite("Bradley Bermuda Grass").proposed_name).toBe("Cynodon dactylon");
    expect(onSite("Dwarf Japanese Knotweed").proposed_name).toBe("Polygonum cuspidatum");
  });

  // A name that never answers is still a whole name: it is not a variety called "Annual" of the listed white clover.
  it.each([
    ["Annual White Clover", "Trifolium repens"], ["Creeping Velvet Grass", "Holcus lanatus"], ["Tall Yellow Sweet-Clover", "Melilotus officinalis"],
    ["Climbing Umbrella-Plant", "Cyperus involucratus"], ["Climbing Umbrella Plant", "Cyperus involucratus"], ["Late Yellow Daylily", "Hemerocallis lilioasphodelus"],
    ["Prostrate Dallis Grass", "Paspalum dilatatum"], ["Gippsland Blue Gum", "Eucalyptus globulus"],
    ["Spotted Golden Thistle", "Scolymus hispanicus"], ["Rosy Trumpet-Tree", "Cecropia obtusifolia"], ["Tall-White Violet", "Viola renifolia"],
    ["Common White Violet", "Viola renifolia"], ["Wild White Violet", "Viola renifolia"], ["Wild Orange Lily", "Lilium bulbiferum"], ["Tall Bush-Pea", "Lathyrus brachycalyx"],
  ])("%s is never %s", (title, wrong) => {
    for (const t of [title, `${title} Seeds`, `${title} Seed, 1 lb`, `${title} Plant`, `${title} - Live Plant`]) {
      expect(onSite(t).proposed_name ?? "", t).not.toContain(wrong);
      expect(onPage(t)?.proposed_name ?? "", t).not.toContain(wrong);
    }
  });

  // With another plant's Latin name in front it is a second plant, not a variety of the first.
  it.each([
    "Acer rubrum Giant Thatching Grass Seeds", "Quercus alba Common Yellow Daylily", "Quercus alba Western Australian Golden Wattle Tree", "Lavandula angustifolia Wild Foxtail Millet Seeds",
    "Rosa canina Japanese Morning Glory Seeds", "Echinacea purpurea Common Milk Thistle Seeds", "Thymus vulgaris Annual White Clover Seeds", "Acer rubrum - Giant Thatching Grass", "Quercus alba (Common Milk Thistle)",
  ])("%s names two plants, so it stays Can't tell", (title) => {
    for (const m of [onSite(title), onPage(title)]) {
      expect(m?.usda_symbol ?? null).toBeNull();
      expect(m?.candidates?.length ?? 2).toBeGreaterThan(1); // never "that name fits 1 plants"
    }
  });

  // The shop's own Latin name says which plant it is.
  it.each([
    ["Common Milk Thistle (Silybum marianum) Seeds", "Silybum marianum"], ["Silybum marianum - Common Milk Thistle", "Silybum marianum"], ["Silybum marianum Common Milk Thistle Seeds", "Silybum marianum"],
    ["Wild White Clover (Trifolium repens) Seeds", "Trifolium repens"], ["Hybrid Rugosa Rose - Rosa rugosa", "Rosa rugosa"], ["Wild Calla Lily (Zantedeschia aethiopica)", "Zantedeschia aethiopica"],
  ])("%s is %s", (title, plant) => {
    expect(onSite(title).proposed_name).toBe(plant);
    expect(onPage(title)?.proposed_name).toBe(plant);
  });

  // A common name that is one plant and a Latin name that is another: the Latin name must not hide the first, which may be on a list.
  it.each([
    "Canary Date Palm (Phoenix dactylifera)", "Phoenix dactylifera - Canary Date Palm", "Hill's Weeping Fig (Ficus benjamina)", "European Swamp Thistle (Cirsium muticum)", "Swamp Chinese Lantern (Quincula lobata)",
    "Rough Milk Thistle (Silybum marianum)", "Small Hop Clover (Trifolium campestre) Seeds",
  ])("%s gives two different plants, so it stays Can't tell", (title) => {
    for (const m of [onSite(title), onPage(title)]) expect(m?.usda_symbol ?? null).toBeNull();
  });

  // A variety in quotes after such a name doesn't turn it into the plant whose name it holds.
  it.each([
    ["Cypressvine Morning-Glory 'Alba'", /^Ipomoea quamoclit/], ["\"Fresh\" Cypressvine Morning-Glory", /^Ipomoea quamoclit/], ["Arrowleaf Wild Buckwheat 'Alba'", /^Eriogonum compositum/], ["Feathertop Rhodes Grass 'Alba'", /^Chloris virgata/],
    ["Sugarcane Plume Grass 'Alba'", /^Saccharum giganteum/], ["Canary Date Palm 'Compacta'", /^Phoenix canariensis/], ["Common Milk Thistle 'Alba'", null], ["Annual White Clover 'Snowball'", null],
  ])("%s never names the shorter plant", (title, plant) => {
    for (const m of [onSite(title), onPage(title)]) if (m?.usda_symbol) expect(m.proposed_name).toMatch(plant ?? /^no plant$/);
  });

  it("doesn't pick when USDA and GRIN give one name to two water primroses", () => {
    const title = "Creeping Water-Primrose Live Plant";
    expect(onSite(title).candidates).toEqual(expect.arrayContaining(["LUGRH", "LUPE5"]));
    expect(onSite(title).usda_symbol).toBeNull();
    // The extension carries fewer names, so it may show only one of the two. It still leaves the title open.
    expect(onPage(title)?.usda_symbol).toBeNull();
    expect(onPage(title)?.candidates).toContain("LUGRH");
  });

  // USDA's yellow daylily is H. lilioasphodelus and GRIN's "common yellow day-lily" is H. fulva. Different states list them.
  it("doesn't pick between two daylilies", () => {
    for (const t of ["Common Yellow Daylily", "Common Yellow Daylily Seeds"]) for (const read of [onSite, onPage]) expect(read(t)?.usda_symbol ?? null, t).toBeNull();
  });

  it("holds for every name that never answers, with shop words around it", () => {
    const squash = (n: string) => n.toLowerCase().replace(/[^a-z]/g, "");
    const two = (n: string) => n.replace("×", "").split(" ").slice(0, 2).join(" ");
    const quick = { suggest: false }; // "Did you mean …?" is slow over so many titles and never changes an answer
    const owners = new Map<string, Set<string>>();
    const put = (name: string, sym: string) => owners.set(squash(name), (owners.get(squash(name)) ?? new Set()).add(two(site.bySymbol.get(sym)?.accepted_name ?? sym)));
    for (const [sym, , , names] of [...shop.plants, ...other]) for (const n of names) put(n, sym);
    for (const t of bundle.taxa) for (const n of t.common_names) put(n, t.usda_symbol);
    for (const [n, syms] of Object.entries(shop.same ?? {})) for (const sym of syms) put(n, sym);
    const wrong = shop.ask.flatMap((n) => [n, `${n} Seeds`, `${n} Plant`, `${n} Seed, 1 lb`].filter((t) => [matchName(t, site, quick), matchName(readPage({ jsonLd: [], ogTitle: t, h1: t }, ext)?.name ?? "", ext, quick)].some((m) => m?.usda_symbol && !owners.get(squash(n))?.has(two(m.proposed_name)))));
    // USDA PLANTS itself has a plant called "elephant ear plant" and one called "mother-in-law plant".
    expect(wrong).toEqual(["mother-in-law Plant"]);
  }, 60_000);

  it("still knows the fixed names, and a clover under its longer name is never another clover", () => {
    expect(onSite("Weeping Fig Tree").proposed_name).toBe("Ficus benjamina");
    expect(onSite("Lucky Bamboo Plant").proposed_name).toMatch(/^Dracaena/);
    expect(["Trifolium repens", null]).toContain(onSite("Wild White Clover").proposed_name || null);
  });
});

describe("the step only fills gaps", () => {
  it("gives every name of a listed plant the same answer as before, or leaves it open with that plant as a choice", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    const names = [...new Set(bundle.taxa.filter((t) => listed.has(t.usda_symbol)).flatMap((t) => [t.accepted_name, ...t.common_names]))];
    expect(names.length).toBeGreaterThan(1000);
    const changed = names.flatMap((n) => { const was = matchName(n, before).usda_symbol; const now = onSite(n); return was && was !== now.usda_symbol ? [{ n, was, now }] : []; });
    // USDA's GRIN gives these names to another plant too ("morning glory"), so I name the plants and don't pick one.
    expect(changed.filter(({ was, now }) => now.usda_symbol || !now.candidates?.includes(was)).map(({ n }) => n)).toEqual([]);
    // Names of listed plants that a garden plant, a native plant or a close relative also has stay open too ("sweet pea", "goat's rue"). Read by hand on Dec 24.
    expect(changed.length).toBeLessThan(130);
  });

  it("keeps a name that fits more than one plant open", () => {
    const names = [...new Set(bundle.taxa.flatMap((t) => t.common_names))].filter((n) => (matchName(n, before).candidates?.length ?? 0) > 1);
    expect(names.length).toBeGreaterThan(50);
    expect(names.filter((n) => onSite(n).usda_symbol)).toEqual([]);
  });
});

describe("“plant seeds, variety” is one item in the paste box", () => {
  const items = (line: string) => splitList(line, 50, nameCheckFor(site));
  it("joins the variety to its plant", () => {
    expect(items("Beet Seeds, Moonlight Parade")).toHaveLength(1);
  });
  it("still splits two plants", () => {
    expect(items("Tomato Seeds, Okra Seeds")).toHaveLength(2);
    expect(items("Tomato Seeds, English Ivy")).toHaveLength(2);
    expect(items("Lettuce Seeds, Porcelain Vine")).toHaveLength(2);
    expect(items("Beet Seeds, Lamb's Ear")).toHaveLength(2);
    expect(items("Tomato Seeds, Purple Loostrife")).toHaveLength(2); // a misspelled plant is still a plant
    expect(items("Tomato seeds, kudzu, English ivy")).toHaveLength(3);
  });
});

describe("the names file", () => {
  it("says where it comes from and holds no plant without a name", () => {
    expect((shop as unknown as { source: unknown }).source).toBeTruthy();
    expect(shop.plants.length).toBeGreaterThan(10000);
    expect(shop.plants.filter(([sym, name, , names]) => !sym || !name || !names.length)).toEqual([]);
  });
  it("never counts a plant on a list as a food crop", () => {
    const listed = new Set(bundle.entries.map((e) => e.usda_symbol));
    expect(shop.crops.filter((sym) => listed.has(sym))).toEqual([]);
  });
});
