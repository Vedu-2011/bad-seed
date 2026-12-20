import { STATES } from "@/lib/data";

const SAMPLE_LIST = "Burning bush\nButterfly bush 3 Gal.\nCalifornia poppy\nScotch broom";

export default function Home() {
  return (
    <>
      <h1>Is that plant banned where you live?</h1>
      <p className="lead">Paste your plant list. I check each plant against your state's noxious and invasive lists and show the source.</p>
      <form action="/result" method="get">
        <div className="row">
          <label htmlFor="state">Your state</label>
          <select id="state" name="state" defaultValue="CA" required>
            {Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <label htmlFor="list" className="note">One plant per line. One line or fifty both work. Sizes and prices are ignored.</label>
        <textarea id="list" name="list" defaultValue={SAMPLE_LIST} required />
        <div className="row"><button type="submit">Check my plants</button></div>
      </form>
      <p className="note">I check names against official lists. I don't look at photos.</p>
    </>
  );
}
