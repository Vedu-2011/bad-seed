export default function Method() {
  return (
    <>
      <h1>How it works</h1>
      <p>I match each plant name to one plant in a name list. My code decides the match and the verdict. AI never decides. If a name does not match exactly one plant, I say "Can't tell".</p>
      <h2>Words I use</h2>
      <p>"Illegal" only for federal or state noxious weed lists, which are law. Invasive plant lists from councils are advice, so I say "on the invasive list".</p>
      <h2 id="sources">Sources</h2>
      <p>Federal noxious weed list (7 CFR 360.200) and the California, Oregon and Washington lists, read from each state's own page. Every verdict links its source row. Plant keys are placeholders until the USDA name list is loaded.</p>
      <h2>Limits</h2>
      <p>Only California, Oregon and Washington so far. Lists change. This is not legal advice. Validator score: not measured yet.</p>
    </>
  );
}
