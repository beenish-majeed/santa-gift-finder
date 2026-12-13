import { useState } from "react";
import { filterByBudget, products } from "./products";

export default function App() {
  const [budget, setBudget] = useState("");
  const [submittedBudget, setSubmittedBudget] = useState(null);

  const eligibleProducts =
    submittedBudget === null
      ? products
      : filterByBudget(products, submittedBudget);

  function submit(event) {
    event.preventDefault();
    const value = Number(budget);
    if (Number.isInteger(value) && value >= 5 && value <= 500) {
      setSubmittedBudget(value);
    }
  }

  return (
    <main>
      <h1>Santa's Workshop</h1>
      <form onSubmit={submit}>
        <label htmlFor="budget">Budget in USD</label>
        <input
          id="budget"
          name="budget"
          type="number"
          min="5"
          max="500"
          step="1"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
        />
        <button type="submit">Filter gifts</button>
      </form>

      {submittedBudget !== null && eligibleProducts.length === 0 ? (
        <p>No gifts fit this budget. Try raising it a little.</p>
      ) : (
        <p>{eligibleProducts.length} gifts fit this budget.</p>
      )}
    </main>
  );
}
