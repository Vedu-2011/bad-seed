/**
 * The everyday words the AI may use around plant names, states and what the tools found. A list of banned words always misses a hint
 * ("go right ahead", "plenty of people grow it"), so this is the other way round: a sentence with a word that is not here, not in the
 * tools' answer and not a plant or a state is not shown. Leave out words that nudge, praise, promise or judge.
 */
const WORDS = `
a able about above across act ad add added address addresses advice advisory after again against agency agencies agriculture ai all alone along already also alternative always am an and another
answer any anyone anything anywhere app application apply are area aren't around as ask asked aspca at attach back ban banned bar based be because become been before behind being below besides
between block board boss both botanist bought box bring broad browser browse build built burn bush but button buy by call came can can't cannot card case catch center certain change chat check choose choice chrome chromebook
city claim class clean clear close code collapse come common compare computer condition confirm consider contact copy correct could couldn't counts county cover cultivar current customer cut date day dated decide delete
department depend describe detail developer did didn't differ different directly distribute do does doesn't done don't door down download draft drop during each edit either else email empty end english
enter even ever every everywhere exact exactly except exempt exemption explain extension extra far federal feed few file fill find finding first fit fix flag follow for found free friend from front full garden gardener general
get give go goes gone got group grow growing grown guess guide had handle has have haven't having he hear held hello help her here hi his history hoa home house how however i i'd i'll i'm i've id idea identify if import in include inside install
instead into invasive is isn't issue it it'll item its itself job just keep kept kind know label landlord landscape last late later latin law leave left let letter like limit line link list listed listing little live load local long look lot made mail
make many map match may maybe me mean meant memory mention menu message might mine minute miss missing mistake mix mode more most move much must my name named native near nearby nearest need neighbor neighborhood neither never new next no nobody none nor
north not note nothing noted noxious now number nursery of off offer office official often old on once one only open option or order original other otherwise our out outside over own owner page paper park part paste patch path pay person phone photo
pick picture place plain plan plant please plus point pond post press print private problem product program prohibit propagate property public pull put question quote ran rather read reader real really reason recheck record refer regular regulate remove
replace reply report request require resemble reset resource rest restrict restricted result return review right road root rule run said sale same save say school scientific screen search season second section see seed seem sell seller send sentence separate serve set several
shape share she ship shop shopping short should shouldn't show shrub side sign similar since site size small so some someone something sometimes soon sorry sort source south space spanish speak species specific spell spelling spot stand start state status stay step still stop
store street subject submit such suggest support sure swap switch tab table tag take talk tap tell than thank that the their them then there these they thing think this those though three through tie time title to today together too tool top topic touch town track
trade transport treat tree tried try turn twice two type unclear under understand unless unlisted until unzip up update upload upon us use usual usually variety verdict version very via view vine visit wait want was wasn't watch we web website weed week welcome well went were weren't west what when where
whether which while who whole whose why wild wildlife will with without won't word work worse would wouldn't write wrong yard year yes yet you your yours yourself zip
answered chosen drawn driven given hidden known left lies meant rewritten seen sent shown sold taken told typed understood unchanged written wrote gave took saw knew
you're they're four five six seven eight nine ten skip skipping avoid worth ready apart flower wildflower leaf grass black red orange yellow gold golden green purple white blue personal personally pass fall phase judge replacement normal according marketplace advise probably exception
that'll that'd who's whoever there'll what'll it'd you'd you'll you've we'd we'll we're we've they'd they'll they've i'm he's she's let's ones ones' haven't hadn't wouldn't
`;
const SET = new Set(WORDS.split(/\s+/).filter(Boolean));

/** The word itself or the same word with an everyday ending. */
export function plainWord(word: string): boolean {
  const w = word.toLowerCase().replace(/^'+|'+$/g, "").replace(/'s$/, "");
  if (w.length < 2 || SET.has(w)) return true;
  if (w.includes("-")) return w.split("-").every(plainWord);
  for (const [end, put] of [["ies", "y"], ["ied", "y"], ["es", ""], ["s", ""], ["ed", ""], ["ed", "e"], ["ing", ""], ["ing", "e"], ["er", ""], ["er", "e"], ["ly", ""]] as const) {
    if (!w.endsWith(end)) continue;
    const base = w.slice(0, -end.length);
    if (base.length > 2 && (SET.has(base + put) || (/(.)\1$/.test(base) && SET.has(base.slice(0, -1))))) return true;
  }
  return false;
}
/** The first word that is neither everyday nor in what the tools found. */
export function strangeWord(line: string, shown: Set<string>): string | null {
  return (line.toLowerCase().match(/[a-z]+(?:['-][a-z]+)*/g) ?? []).find((w) => !plainWord(w) && !shown.has(w) && !w.replace(/'s$/, "").split("-").every((x) => shown.has(x) || plainWord(x))) ?? null;
}
export const wordsOf = (texts: string[]): Set<string> => new Set(texts.join(" ").toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:['-][a-z]+)*/g) ?? []);
