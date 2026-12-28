# Expert feedback for Bad Seed

Who told me what, whether I may quote them, and what I changed. The repo is public, so this file only holds what each
person allowed. Source notes: docs/experts/EXPERTS.md. The site shows the same thing at /method#experts.
Nobody here endorses Bad Seed.

## Dr. Cynthia Huebner, Research Botanist, USDA Forest Service (Northern Research Station)
- Date: email Mon Dec 21 2026 (asked Dec 20).
- Quote permission: YES, name + title, in context (Forest Service communications approved it Tue Dec 22 2026).
- What she said: after a tree of heaven is removed, its effect on the soil fades. How fast depends on rain, soil type
  and soil microbes, and more research is needed. Quoted on the site: "The wood from the tree(s) could be mulched and
  moved to a spot where the compounds can be allowed to leach out and then used as mulch for the planting area."
- Her study: https://doi.org/10.1017/inp.2025.10034 (Invasive Plant Science and Management, 2025).
- What changed: a tree of heaven result now has a planting note under its native swaps (take the dead wood off the
  spot, let chipped wood leach somewhere else before using it as mulch, timing still being studied), with her quote
  and study link, on the site and in the extension.
- To do: send her the Devpost link after submitting (she asked).

## A plant-invasion researcher at a university (role only)
- Date: email Tue Dec 22 2026.
- Quote permission: NOT ASKED. Never named or quoted; paraphrase by role only.
- What they said (my summary): a cultivar should be less likely to spread than its parent, so it must not revert or
  cross with it; it should be easy to tell apart, and a look-alike is a red flag; most cultivars their program has released are
  fully sterile (usually triploid) and easy to tell apart.
- What changed: the cultivar rule. A named variety (one the app knows, or one in quotes) gets its plant's verdict unless an official assessment shows it is
  sterile AND easy to tell apart, and that exception only counts in the assessing state and never against a law list.
  The nandina cultivars I checked (Dec 22 2026) don't pass, so they get their plant's answer.

## Justin M. Valliere, PhD, Assistant Professor of Cooperative Extension, Invasive Weed & Restoration Ecology, University of California, Davis
- Date: emails Sat Dec 26 and Mon Dec 28 2026.
- Quote permission: YES (Sun Dec 27 2026): "Of course, please feel free to use whatever quotes you like."
- On Dec 28 he tried the live app and checked a few species. His words: "I think you did a very nice job. It seems to work as intended. I checked a few species."
- What he said about California's noxious weed lists: "these lists are primarily intended for regulatory purposes and do not
  include many of the species that are invasive in natural areas."
- On garden plants: "A species that is planted in thousands of gardens has many more opportunities to escape and become invasive."
- My summary of the rest: for California, the Cal-IPC Inventory is the better source (he is on Cal-IPC's board). He also listed traits that make a plant risky
  (such as lots of seed, or broken pieces that grow) and questions to ask about plants that nurseries sell.
- What I checked: Bad Seed already read the Cal-IPC Inventory. All 225 plants it rates High, Moderate or Limited are in the
  California answer, and a test now fails if one goes missing (`tests/calipc.test.ts`). Typing five of the names the way
  Cal-IPC prints them gave "Can't tell". They work now.
- What changed: the plant page of each of the 225 now shows Cal-IPC's rating, what its assessment found about those traits,
  and what it marked unknown. 150 of them are on no California or federal law list. 139 of those say "Invasive in wild areas, not
  a sales ban in California." The other 11 don't, because the state agriculture department rates them itself.
- What changed on Dec 27: a not-listed answer now says that not listed doesn't mean safe, and shows his seven questions about
  plants sold in nurseries, on the site and in the extension.
- Not built: the app doesn't answer those questions, such as how widely a plant is sold or whether it survives without
  watering. I don't have that data, so the shopper asks.

- Next, not in the app yet: he said many listed species aren't nursery plants, and the "Hort" column of the Cal-IPC inventory marks
  the ones that are.

## Dr. Samuel Chan, invasive species specialist, Oregon State University Sea Grant
- Date: email Sun Dec 20 2026.
- Quote permission: YES (Sun Dec 20 2026).
- What Dr. Chan said: lists "are only fully effective as part of a layered biosecurity defense"; hitchhikers in pots and
  soil need pathway thinking (HACCP).
- What changed: every clean result says a list check is not a guarantee; /method links HACCP and California's ISCC list.

## Prof. Nicholas Tippery, University of Wisconsin-Whitewater
- Date: email, December 2026.
- Quote permission: YES.
- What Prof. Tippery said: knotweed species and hybrids are hard to tell apart without DNA, all are invasive in North
  America, and lumping all three together "would be a good solution".
- What changed: nothing in the app yet, and /method says so. To build: one knotweed group plus a hybrid note.

## Dr. Bethany Bradley, invasion ecologist, University of Massachusetts Amherst
- Date: email Mon Dec 21 2026.
- Quote permission: YES (Mon Dec 21 2026).
- What Dr. Bradley said: include plants regulated in neighboring states; use a state-by-state regulated plant database
  (RISCC); a native plant site for the Northeast. Quoted on the site: "We need more projects like this to help people learn
  about invasive species".
- What changed: the Northeast native plant site is linked on /method. The neighbor-state check is not in the app yet, and
  /method says so.

## A weed scientist at a university (role only)
- Date: tried the live app Mon Dec 28 2026.
- Quote permission: NOT ASKED. Never named or quoted; paraphrase by role only.
- What they did: tried three species, and all three worked.
- What they caught (my summary): ch. NR 40 is Wisconsin's invasive species rule, not a noxious weed list. The noxious weed law is
  Wis. Stat. 66.0407. They also said information for one state was hard to reach, because the site reads California first.
- What changed: every answer that comes from that list now says "Wisconsin's invasive species rule", on the site and in the
  extension. Tests check the answers, the report note, /method and /data for it.
- Next, not in the app yet: an easier way to pick your state, and a look at the landscape alternatives at woodyinvasives.org.

## An invasive-plant scientist (role only)
- Date: tried the live app Mon Dec 28 2026.
- Quote permission: NOT ASKED. Never named or quoted; paraphrase by role only.
- What they did: tried six plants (stiltgrass, Japanese barberry, oriental bittersweet, tree of heaven, Japanese knotweed and garlic
  mustard). The app found all six. Tree of heaven and knotweed got native swaps. Garlic mustard came back on a watch list, with no
  swap. The other three came back as not on a California list, with the nursery questions.
- What changed: nothing in the app yet. Next: a swap for garlic mustard.
