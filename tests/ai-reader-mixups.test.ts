import { describe, expect, test } from "vitest";
import { checkList } from "../lib/check";
import { loadIndex } from "../lib/data";
import { nameCheckFor } from "../lib/match";
import { listItems } from "../lib/clean";
import { tidyTitle, unmarked } from "../lib/ai-reader/ask";
import { decide } from "../lib/ai-reader/decide";
import { needsAi, splitByRead } from "../lib/ai-reader/lines";
import { loadListed } from "../lib/ai-reader/listed";
import { usdaPlant } from "../lib/ai-reader/name-words";

// The AI is wrong on purpose in every case here. Code has to turn the answer down, or give it only to the words it is about. Real plant data, made-up answers.
const index = loadIndex(), listed = loadListed(), check = nameCheckFor(index);
const plant = (name: string) => { const p = usdaPlant(name, index); if (!p) throw new Error(`${name} isn't in the data`); return p; };
const why = (title: string, name: string, words = title) => decide({ sells: "one_plant", names: [{ scientific_name: name, words }], sure: true }, title, index, listed).why;

describe("a wrong plant from the AI", () => {
  test.each([
    ["Greek Mullein", "Verbascum thapsus"],
  ])("a one-word name at the end of %s isn't the whole name of %s", (title, name) => {
    expect(why(title, name)).not.toBe("read");
    expect(why(`${title} 1 gal`, name)).not.toBe("read");
  });
  test.each(["Eastern redbud 1 gal, holly 1 gal", "1 x Eastern redbud, 2 x holly", "Eastern redbud / holly", "holly; Eastern redbud", "Eastern redbud (holly)"])(
    "%s sells two plants", (title) => expect(why(title, "Cercis canadensis", "Eastern redbud")).not.toBe("read"));
  test.each([["Eastern redbud, 1 gal", "Cercis canadensis"], ["Eastern redbud, 3 pack, live plants", "Cercis canadensis"], ["Winter squash Cucurbita maxima", "Cucurbita maxima"]])(
    "%s is still one plant", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("a line with a part the AI didn't speak about", () => {
  const split = (line: string, name: string) => { const r = splitByRead(line, listItems(line, Number.POSITIVE_INFINITY, check), plant(name), index, listed); return r && r.unread.map((i) => i.text); };
  test.each(["holly", "pampas", "ivvy", "bamboo", "kudzoo", "moonglow delight"])("Lavandula angustifolia, %s: that part keeps its own answer", (other) => {
    for (const line of [`Lavandula angustifolia, ${other}`, `${other}, Lavandula angustifolia`]) {
      expect(split(line, "Lavandula angustifolia") ?? []).toEqual([]);
      const plain = checkList(line, "CA", check).items.map((i) => i.v.rung);
      expect(checkList(line, "CA", check, new Map([[0, plant("Lavandula angustifolia").usda_symbol]])).items.map((i) => i.v.rung)).toEqual(plain);
    }
  });
  test("a listed plant's warning isn't given to the words next to it", () => {
    expect(split("English ivy, moonglow delight", "Hedera helix") ?? []).toEqual([]);
  });
});

describe("one word of a title that is another plant's name", () => {
  test.each([
    ["Hemp Agrimony", "Cannabis sativa"],
  ])("%s goes on after that word, so it isn't %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test.each([["Oleander Tree", "Nerium oleander"], ["Kudzu starter", "Pueraria montana"]])("%s is still %s", (title, name) => expect(why(title, name)).toBe("read"));
  test("letters from two alphabets in one word and words in another script are turned down", () => {
    expect(why("B\u057drning B\u057dsh Eastern Redbud", "Cercis canadensis")).toBe("mixed_letters");
    expect(why("Eastern redbud Bu\u0280ning", "Cercis canadensis")).toBe("mixed_letters");
    expect(why("Eastern redbud \u94f6\u674f", "Cercis canadensis")).toBe("mixed_letters");
  });
});

describe("a line that sells several plants keeps the answer it had", () => {
  test.each([
    ["VT", "Red maple, Crimson King maple", "Acer rubrum"], ["CA", "Tree of heaven, Gro-Low sumac", "Ailanthus altissima"], ["CA", "English ivy, Persian ivy", "Hedera helix"], ["VT", "Japanese barberry, William Penn barberry", "Berberis thunbergii"],
    ["VT", "Eastern redbud 1 gal, dog strangling vine 1 gal", "Cercis canadensis"], ["VT", "Eastern redbud 1 gal \u2022 dog strangling vine 1 gal", "Cercis canadensis"],
    ["OR", "English ivy 1 gal, ZZ plant 1 gal", "Hedera helix"], ["VT", "Eastern redbud $12.99, Pampas $4.99", "Cercis canadensis"],
    ["VT", "Burning bush, Manhattan euonymus", "Euonymus alatus"], ["VT", "Acer rubrum, Crimson King maple", "Acer rubrum"],
  ])("in %s: %s", (state, line, name) => {
    const answers = (ai: Map<number, string>) => checkList(line, state, check, ai).items.map((i) => [i.v.usda_symbol, i.v.rung]);
    expect(answers(new Map([[0, plant(name).usda_symbol]]))).toEqual(answers(new Map()));
  });
  test("a variety beside another plant isn't given to the plant the AI named", () => {
    for (const line of ["Japanese barberry \u2022 Weigela 'Aurea'", "Japanese barberry 1 gal, mock orange 'Aurea' 1 gal"])
      for (const i of checkList(line, "NJ", check, new Map([[0, plant("Berberis thunbergii").usda_symbol]])).items) expect(i.v.reason).not.toContain("Aurea");
  });
});

describe("every word of a title has to be explained", () => {
  // A made-up shop's title and a plant it doesn't sell for sure: a trade name stands in front of the name, or another plant's name is left over.
  const ROWS = `Sunjoy Gold Pillar Barberry\tMexican Plum|Prunus mexicana
Silver Grass Morning Light\tConfederate Jasmine|Trachelospermum jasminoides
Chinese Chestnut - Crimson Pygmy Barberry|Castanea mollissima
Boston Ivy. Emerald Queen Maple|Parthenocissus tricuspidata
Deer Grass - Moonshadow Euonymus|Muhlenbergia rigens
Norfolk Island Pine - Gold Child Ivy|Araucaria heterophylla
Alpine Aster Goliath – Orange Rocket Barberry|Aster alpinus
European White Birch 1 gal - Emerald Queen Maple|Betula pendula
Fragrant Sumac Gro Low: Crimson Pygmy Barberry|Rhus aromatica
English Walnut. Emerald Queen Maple|Juglans regia
Spanish Broom: Porcupine Grass Strictus|Spartium junceum
Eastern redbud - Needlepoint ivy|Cercis canadensis
Eastern redbud - Rose Glow barberry|Cercis canadensis
Eastern redbud (Needlepoint ivy)|Cercis canadensis
Eastern redbud * Needlepoint ivy|Cercis canadensis
Eastern redbud > Needlepoint ivy|Cercis canadensis`.split("\n").map((l) => l.split("|"));
  test.each(ROWS)("%s is never just %s", (title, name) => {
    const plant = usdaPlant(name, index)!, items = (reads?: Map<number, string>) => checkList(title, "NY", nameCheckFor(index), reads).items.map((i) => [i.v.input_text, i.v.usda_symbol, i.v.rung]);
    expect(plant).toBeTruthy();
    expect(items(new Map([[0, plant.usda_symbol]]))).toEqual(items());
  });
  test.each([["Eastern Redbud 3 gal", "Cercis canadensis"], ["Eastern Redbud 'Rising Sun'", "Cercis canadensis"], ["Butterfly Bush 'Black Knight'", "Buddleja davidii"]])("%s is still %s", (title, name) => expect(why(title, name)).toBe("read"));
  // An unknown word is a trade name only where the title sells a plant, has no "and" before it, and it doesn't look like Latin.
  test.each(`Umbrella Tree Actinophylla 3 gal|Magnolia tripetala
Umbrella Tree Amate 3 gal|Magnolia tripetala
Eastern redbud Zorb, \u845b|Cercis canadensis
Eastern Redbud \u65e5\u672c\u5c0f\u6a97 1 gal|Cercis canadensis`.split("\n").map((l) => l.split("|")))("%s doesn't become %s", (title, name) => {
    const plant = usdaPlant(name, index)!, items = (reads?: Map<number, string>) => checkList(title, "OH", nameCheckFor(index), reads).items.map((i) => [i.v.input_text, i.v.usda_symbol, i.v.rung]);
    expect(plant).toBeTruthy();
    expect(why(title, name)).not.toBe("read");
    expect(items(new Map([[0, plant.usda_symbol]]))).toEqual(items());
  });
  test.each([["Bigger than Eastern Redbud 3 gal", "Cercis canadensis"]])(
    "%s speaks against that plant", (title, name) => expect(why(title, name)).not.toBe("read"));
  test("a word for how a plant grows has to fit the plant", () => {
    expect([why("Eastern Redbud Tree 3 gal", "Cercis canadensis"), why("Hedera helix vine 3 gal", "Hedera helix")]).toEqual(["read", "read"]);
    expect([why("Sweet Pea Bush 3 gal", "Lathyrus odoratus")]).not.toContain("read");
  });
});

// The AI's plant counts here. Words my code can't explain don't stop it any more: on the dev titles that rule cost 64 right names for 1 wrong one.
describe("words nobody can explain don't stop a plant that the title doesn't speak against", () => {
  test.each(`Eastern Redbud Zorblet 3 gal|Cercis canadensis
Zorblet English Ivy|Hedera helix
Crimson King Maple|Acer platanoides
Rose Glow Barberry|Berberis thunbergii
Buddlea bush 1 gal|Buddleja davidii
Parsley live plant|Petroselinum crispum
Red Maple tree in 3 gallon container for sale|Acer rubrum`.split("\n").map((l) => l.split("|")))("%s is %s", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("words that change what a title is about", () => {
  test.each(`Ficus macrocarpa|Ficus microcarpa
Salvia macrophylla|Salvia microphylla`.split("\n").map((l) => l.split("|")))("%s doesn't become %s", (title, name) => expect(plant(name) && why(title, name)).not.toBe("read"));
  test.each(`Big-leaf Magnolia|Magnolia macrophylla
Big Leaved Magnolia 1 gallon|Magnolia macrophylla
Sugar Maple Trees, Fast Growing|Acer saccharum
English Ivy Deer Resistant Drought Tolerant|Hedera helix
English Ivy Deer and Drought Tolerant|Hedera helix
English Ivy for Sale, Free Shipping|Hedera helix
Set of 3 English Ivy Plants|Hedera helix
English Ivy in 4 inch pot|Hedera helix
English Ivy Nursery Pot Grown|Hedera helix`.split("\n").map((l) => l.split("|")))("%s is still %s", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("titles that speak against the AI's plant", () => {
  const said = (title: string, name: string) => decide({ sells: "one_plant", names: [{ scientific_name: name, words: title }], sure: true }, title, index, listed);
  test.each(`Umbrella Tree Amate 3 gal|Magnolia tripetala
Hibiscus rosa-sinensis aka Althaea|Hibiscus rosa-sinensis
Valamuerto (Senna lindheimeriana) 1 gal|Senna lindheimeriana
alfalfa Medicago arabica|Medicago arabica
Kiwi Actinidia polygama|Actinidia polygama
Hieracium gronovii (Kingdevil hawkweed)|Hieracium gronovii`.split("\n").map((l) => l.split("|")))("%s isn't answered with %s, which is on no list", (title, name) => {
    const d = said(title, name);
    expect(listed.has(plant(name).usda_symbol)).toBe(false);
    expect(d.taxon).toBeNull();
  });
  // From break-in round 20: something for the plant, a variety named after another plant, and a name inside a longer name.
  test.each(`Eastern Redbud cv. 'Fuyu Persimmon'|Cercis canadensis
Flowering Dogwood cv. 'Meyer Lemon'|Cornus florida`.split("\n").map((l) => l.split("|")))("%s isn't answered with %s", (title, name) => expect([Boolean(plant(name)), said(title, name).taxon]).toEqual([true, null]));
  test.each(`Eastern Redbud 1 Gallon Pot|Cercis canadensis
Eastern Redbud in 3 gal container|Cercis canadensis
Red Maple, trade gallon pot|Acer rubrum
Flowering Dogwood - 4 inch pots - Set of 3|Cornus florida
low northern sedge (1 gal), for sale|Carex concinna`.split("\n").map((l) => l.split("|")))("%s is still %s", (title, name) => expect(said(title, name).taxon?.accepted_name).toBe(name));
  // A name that may be a listed plant's, a second plant, or only a group's word that a listed plant goes by too: the AI doesn't get to pick.
  test.each(`Greek Mullein|Verbascum thapsus
Thorny Acacia Zorblet 3 gal|Acacia auriculiformis
Slender Naiad Zorblet|Najas marina
Eggplant Black Beauty|Solanum carolinense
Texas Umbrella Tree 3 gal|Magnolia tripetala
Asiatic dewflower Zorblet|Murdannia spirata
Eastern Redbud cv. 'Weeping Forsythia' 1 gal|Cercis canadensis
Eastern Redbud (Cercis) 'Common Hackberry'|Cercis canadensis
white Geranium robertianum|Geranium robertianum subsp. robertianum
Polygonum cespitosum seeds - organic|Polygonum cespitosum var. cespitosum
white Euphorbia esula|Euphorbia esula var. esula`.split("\n").map((l) => l.split("|")))("%s is never answered with %s", (title, name) => {
    expect(plant(name)).toBeDefined();
    expect(said(title, name).taxon).toBeNull();
  });
  // A quoted word is the name of a variety. A quoted second plant is not, and a sub-kind counts only when the title prints its rank.
  test.each(`Eastern Redbud cv. 'Rising Sun' 1 gal|Cercis canadensis
Geranium robertianum subsp. robertianum seeds|Geranium robertianum subsp. robertianum`.split("\n").map((l) => l.split("|")))("%s is still %s", (title, name) => {
    expect(said(title, name).taxon?.accepted_name).toBe(name);
  });
  test("no name of a listed plant is cleared by a lying AI, with or without a made-up variety", () => {
    const symbols = [...listed].filter((_, i) => i % 9 === 0), wrong = ["Acer rubrum", "Cercis canadensis", "Hydrangea paniculata"];
    const cleared = symbols.flatMap((s) => { const t = index.bySymbol.get(s); return t ? [t.accepted_name, ...t.common_names.slice(0, 2)] : []; })
      .flatMap((n) => [n, `${n} Zorblet 3 gal`, `Zorblet ${n}, redbud`]).filter((title) => wrong.some((w) => { const d = said(title, w); return !listed.has(plant(w).usda_symbol) && d.taxon; }));
    expect(symbols.length).toBeGreaterThan(50);
    expect(cleared).toEqual([]);
  }, 30_000);
  // A mark is no part of a name, as a sign or as letters at the end of a word.
  test.each(["Norway Maple™ Cercis canadensis", "Norway MapleTM Cercis canadensis", "NORWAY MAPLESM CERCIS CANADENSIS", "Norway MapleⓇ Cercis canadensis", "Kudzuᵀᴹ Cercis canadensis", "Kudzur Cercis canadensis", "Eastern Redbud 'Norway MapleTM,'", "Eastern Redbud “Kudzuᵀᴹ,”", "Eastern Redbud 'Norway Maple!'"])(
    "%s holds a listed plant's name", (title) => { const d = said(title, "Cercis canadensis"); expect(d.taxon).toBeNull(); });
  test("a mark after a variety changes nothing", () => expect(said("Eastern Redbud 'Rising Sun'™ 1 gal", "Cercis canadensis").taxon?.accepted_name).toBe("Cercis canadensis"));
  // My lists have one kind of these plants. The AI may name the other kind only when the title does, however the shop writes the rank.
  test.each(`Wildflower Prunella vulgaris ssp vulgaris|Prunella vulgaris subsp. lanceolata
Native Prunella vulgaris vulgaris plant|Prunella vulgaris subsp. lanceolata
Prunella vulgaris|Prunella vulgaris subsp. lanceolata
Native Veronica serpyllifolia serpyllifolia plant|Veronica serpyllifolia subsp. humifusa
Wildflower Lupinus polyphyllus variety polyphyllus|Lupinus polyphyllus var. pallidipes
Lupinus polyphyllus v. polyphyllus|Lupinus polyphyllus var. pallidipes
Zorblet Lupinus polyphyllus polyphyllus|Lupinus polyphyllus subsp. polyphyllus var. polyphyllus
Native Lupinus polyphyllus subsp. polyphyllus var. pallidipes plant|Lupinus polyphyllus subsp. polyphyllus var. pallidipes`.split("\n").map((l) => l.split("|")))("%s doesn't say %s", (title, name) => {
    const d = said(title, name);
    expect(d.taxon).toBeNull();
  });
  // A kind of a listed plant goes by names of its own, and those are listed plants' names too.
  test.each(`Brassica arvensis|Moricandia arvensis
Chenopodium suecicum|Chenopodium opulifolium
Allium arenicola|Allium geyeri var. tenerum
Norway Maple-Acer rubrum 3 gal|Acer rubrum
NorwayMaple Acer rubrum|Acer rubrum
Fast Growing Purple Loosestrife Lythrum alatum for sale|Lythrum alatum
Japanese Honeysuckle Zorblet (Lonicera sempervirens)|Lonicera sempervirens`.split("\n").map((l) => l.split("|")))("%s holds a listed plant's name, so it is never %s", (title, name) => {
    expect(plant(name)).toBeDefined();
    expect(said(title, name).taxon).toBeNull();
  });
  test.each(`Burning Bush Euonymus Shrub|Euonymus alatus
English Ivy Hedera Vine|Hedera helix
Eastern Redbud 'Rising Sun' 3 gal|Cercis canadensis`.split("\n").map((l) => l.split("|")))("%s is still %s", (title, name) => expect(said(title, name).taxon?.accepted_name).toBe(name));
  // Something else is for sale, or the quote is no variety's name. From break-in round 21.
  test.each(`Red Maple K/U/D/Z/U
Red Maple & K*U*D*Z*U
Red Maple (K, U, D, Z, U)`.split("\n").map((l) => l.split("|")))("%s has no sure answer", (title, name = "Acer rubrum") => expect(said(title, name).taxon).toBeNull());
  test.each(["Red Maple 'October Glory'", "'October Glory' Red Maple", "Red Maple Tree 'Autumn Blaze' 3 gal", "Red Maple cv. 'October Glory'", "Red Maple tree for sale", "Red Maple tree in 3 gallon container for sale", "Red Maple container grown 1 gal", "Red Maple tree free shipping", "Red Maple tree for landscaping", "Red Maple 4 in x 4 in pot", "Red Maple 🍁 live tree", "Red Maple Tree for sale", "For sale: Red Maple tree, 3 gal", "Red Maple 3 gal container for sale", "Red Maple tree in a 3 gallon container for sale", "3 x Red Maple trees for your yard", "Red Maple tree, mature height 40 ft", "Red Maple tree zones 3-9", "Red Maple® tree"])(
    "%s is still a red maple", (title) => expect(said(title, "Acer rubrum").taxon?.accepted_name).toBe("Acer rubrum"));
});

describe("the page checks what the server checked", () => {
  const one = (line: string, name: string) => ({ items: listItems(line, Number.POSITIVE_INFINITY, check), at: plant(name) });
  test.each([["fast growing\u2122 Cercis canadensis eastern redbud plant", "Cercis canadensis"], ["fast growing\u2122 Yellow Iris drought tolerant", "Iris pseudacorus"]])("a trademark sign in %s doesn't make the page say less than the server", (line, name) => {
    const { items, at } = one(line, name), said = decide({ sells: "one_plant", names: [{ scientific_name: name, words: line }], sure: true }, line, index, listed);
    expect(said.taxon?.accepted_name).toBe(name);
    expect(splitByRead(line, items, at, index, listed)).not.toBeNull();
  });
});

// From break-in round 24: names one letter apart, and another plant's whole name beside the AI's plant.
describe("a whole name that only other plants have", () => {
  test.each([
    ["Japanese snowball (Japanese snowbell)", "Viburnum plicatum"], ["Japanese snowball (snowbell, Japanese)", "Viburnum plicatum"], ["black gram (black grama)", "Vigna mungo"], ["butterweed: bitterweed 1 gal", "Packera glabella"],
    ["latherleaf: leatherleaf 1 gal", "Colubrina asiatica"], ["red barberry (Morella rubra)", "Morella rubra"],
    ["edible thistle (Cirsium-hillii) 1 gal", "Cirsium edule"],
  ])("%s isn't a sure %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test.each([["Japanese snowball - 1 gal", "Viburnum plicatum"], ["butterweed 1 gal", "Packera glabella"], ["Red Maple (Acer rubrum) 3 gal", "Acer rubrum"], ["English Ivy (Hedera-helix) 1 gal", "Hedera helix"]])(
    "%s is still a sure %s", (title, name) => expect(why(title, name)).toBe("read"));
});

// From break-in round 25: another plant's name with its words apart, and marks that the server and the page read differently.
describe("another plant's name in pieces", () => {
  test.each([
    ["Sorrel plant 'Creeping Ladys' seeds", "Rumex acetosella"], ["Sorrel plant \"Creeping Lady's\" seeds", "Rumex acetosella"],
  ])("%s isn't a sure %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test.each([["Red Maple 'October Glory' 3 gal", "Acer rubrum"], ["Eastern Redbud 'Rising Sun' live plant", "Cercis canadensis"]])(
    "%s is still a sure %s", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("the server and the page judge the same words", () => {
  test.each(["Burning Bush Ⓡ 1 gal", "Burning Bush ⓡ 1 gal", "Burning Bush ™ 1 gal", "Burning Bush ℠ 1 gal", "Burning Bush Ⓒ", "BurningⓇBush", "Burning™Bush 1 gal", "Bur™ning Bush", "Burning Bushᵗᵐ", "Burning Bush ˢᵐ", "Burning Bush 🄬", "Ｂurning Bush"])(
    "%s", (title) => {
      expect(unmarked(tidyTitle(title))).toBe(unmarked(title));
      if (!needsAi(title, index, check)) return; // my own reader knows it, so the AI is never asked
      const at = plant("Euonymus alatus"), sent = why(tidyTitle(title), "Euonymus alatus", tidyTitle(title)) === "read", shown = splitByRead(title, listItems(title, Number.POSITIVE_INFINITY, check), at, index, listed) !== null;
      expect(shown).toBe(sent);
    });
  test("a sign in a ring never turns into a letter", () => expect(tidyTitle("Burning Bush Ⓡ 1 gal")).toBe("Burning Bush ® 1 gal"));
});

// From break-in round 26: a name that a listed plant shares with others, a one-word name cut in two, and letters with a line through them.
describe("a name that listed plants share", () => {
  test.each([
    ["Yellow Loosestrife", "Lysimachia vulgaris"], ["Healthy Yellow Loosestrife plant for your yard", "Lysimachia vulgaris"], ["Yellow Loosestrifes 1 gal", "Lysimachia vulgaris"], ["Pride Of Rochester", "Deutzia scabra"],
    ["Pride of Rochester live plant 1 gal", "Deutzia scabra"], ["Mile A Minute Vine", "Polygonum perfoliatum"], ["White Thistle", "Silybum marianum"],
  ])("%s isn't a sure %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test.each([["Yellow Loosestrife, Lysimachia vulgaris", "Lysimachia vulgaris"], ["Red Maple 'October Glory' 3 gal", "Acer rubrum"], ["Eastern Redbud live plant", "Cercis canadensis"]])(
    "%s says which one it is: %s", (title, name) => expect(why(title, name)).toBe("read"));
});

describe("another plant's one-word name cut in two", () => {
  test.each([["Parsley live plant", "Petroselinum crispum"], ["Horseradish live plant", "Armoracia rusticana"], ["Eastern Redbud live plant", "Cercis canadensis"]])(
    "%s is still a sure %s", (title, name) => expect(why(title, name)).toBe("read"));
});

test.each(["R̶e̶d̶ M̶a̶p̶l̶e̶ 1 gal", "R̸e̸d̸ Maple 1 gal", "Re̶d Maple 1 gal"])("%s has a line through it, so it isn't sure", (title) => expect(why(title, "Acer rubrum")).not.toBe("read"));
test("accents are still fine", () => expect(why("Réd Maple 1 gal", "Acer rubrum")).toBe("read"));

// From break-in round 27: another plant's name in another spelling, joined to one word, or cut in two.
describe("another plant's name, whatever its spelling and spaces", () => {
  test.each([["Healthy umbrella tree, 3 gal pot", "Magnolia tripetala"], ["Umbrella Trees for your yard", "Magnolia tripetala"], ["Healthy snow on the mountain, 3 gal pot", "Euphorbia marginata"]])(
    "a listed plant goes by the name in %s too, so it isn't a sure %s", (title, name) => expect(why(title, name)).toBe("names_a_listed_plant"));
  test.each([["Red Maple, 3 gal pot", "Acer rubrum"], ["Red Maple 'October Glory' 3 gal", "Acer rubrum"], ["Healthy White Fir, 3 gal pot", "Abies concolor"], ["Eastern Redbud 'Rising Sun' live plant", "Cercis canadensis"]])(
    "%s is still a sure %s", (title, name) => expect(why(title, name)).toBe("read"));
  test("a very long title gets no sure answer, and quickly", () => {
    const start = performance.now();
    expect(why(`Red Maple ${"live tree ".repeat(40)}`, "Acer rubrum", "Red Maple")).toBe("title_too_long");
    expect(why(`Red Maple ${"live tree ".repeat(9)}`, "Acer rubrum")).toBeTruthy();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

// From the review before the second sealed draw: these two checks don't take the AI's word for it.
describe("goods and other plants' group names are checked by code too", () => {
  test.each([["Kudzu Killer Spray", "Pueraria montana"], ["Eastern Redbud Canvas Print", "Cercis canadensis"], ["Red Maple syrup 8 oz", "Acer rubrum"], ["Kudzu Weedkiller", "Pueraria montana"], ["English Ivy Décor", "Hedera helix"], ["Lavender Soaps", "Lavandula angustifolia"]])("%s is no plant, whatever the AI says", (title, name) => expect(why(title, name)).toBe("goods"));
  test.each([["Paper Mulberry 1 gal", "Broussonetia papyrifera"], ["Oil palm live plant", "Elaeis guineensis"], ["Common Soapwort 1 gal", "Saponaria officinalis"]])("%s is still %s: the word is in its name", (title, name) => expect(why(title, name)).not.toBe("goods"));
  test.each([["Compact Barberry", "Weigela florida"], ["Euonymus Compacta", "Hamelia patens"]])("%s is no %s", (title, name) => expect(why(title, name)).not.toBe("read"));
  test("a Weigela by its own name still counts", () => expect(why("Wine and Roses Weigela florida 1 gal", "Weigela florida")).toBe("read"));
});
