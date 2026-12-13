import { useState } from "react";
import { filterByBudget, products } from "./products";

const relationships = [
  "Parent",
  "Partner",
  "Child",
  "Sibling",
  "Friend",
  "Colleague",
  "Other",
];

const initialValues = {
  name: "",
  age: "",
  relationship: "",
  interests: "",
  budgetUSD: "",
};

function validateField(name, value) {
  const trimmed = typeof value === "string" ? value.trim() : value;

  if (name === "name") {
    if (!trimmed) return "Enter the recipient's name.";
    if (trimmed.length > 40) return "Use 40 characters or fewer.";
  }

  if (name === "age") {
    if (trimmed === "") return "Enter an age.";
    if (!Number.isInteger(Number(trimmed))) return "Use a whole number.";
    if (Number(trimmed) < 1 || Number(trimmed) > 120) {
      return "Age must be between 1 and 120.";
    }
  }

  if (name === "relationship" && !relationships.includes(trimmed)) {
    return "Choose a relationship.";
  }

  if (name === "interests") {
    if (!trimmed) return "Tell us what they enjoy.";
    if (trimmed.length > 200) return "Use 200 characters or fewer.";
  }

  if (name === "budgetUSD") {
    if (trimmed === "") return "Enter a budget.";
    if (!Number.isInteger(Number(trimmed))) return "Use a whole number.";
    if (Number(trimmed) < 5 || Number(trimmed) > 500) {
      return "Budget must be between $5 and $500.";
    }
  }

  return "";
}

function validate(values) {
  return Object.keys(values).reduce((errors, name) => {
    const message = validateField(name, values[name]);
    if (message) errors[name] = message;
    return errors;
  }, {});
}

export default function App() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submittedBudget, setSubmittedBudget] = useState(null);

  const eligibleProducts =
    submittedBudget === null
      ? products
      : filterByBudget(products, submittedBudget);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function blurField(event) {
    const { name, value } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => ({
      ...current,
      [name]: validateField(name, value),
    }));
  }

  function submit(event) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    setTouched(
      Object.keys(values).reduce((current, name) => {
        current[name] = true;
        return current;
      }, {}),
    );

    if (Object.keys(nextErrors).length) return;

    const recipient = {
      name: values.name.trim(),
      age: Number(values.age),
      relationship: values.relationship,
      interests: values.interests.trim(),
      budgetUSD: Number(values.budgetUSD),
    };

    setSubmittedBudget(recipient.budgetUSD);
    if (import.meta.env.DEV) console.log("Validated recipient", recipient);
  }

  function errorFor(name) {
    return touched[name] ? errors[name] : "";
  }

  return (
    <main>
      <section aria-labelledby="recipient-heading">
        <h1 id="recipient-heading">Santa's Workshop</h1>
        <p>Tell us about the person you are shopping for.</p>

        <form onSubmit={submit} noValidate>
          <label htmlFor="name">Recipient's name</label>
          <input
            id="name"
            name="name"
            value={values.name}
            onChange={updateField}
            onBlur={blurField}
            aria-describedby="name-error"
            aria-invalid={Boolean(errorFor("name"))}
          />
          <p id="name-error" role="alert">{errorFor("name")}</p>

          <label htmlFor="age">Age</label>
          <input
            id="age"
            name="age"
            type="number"
            min="1"
            max="120"
            step="1"
            value={values.age}
            onChange={updateField}
            onBlur={blurField}
            aria-describedby="age-error"
            aria-invalid={Boolean(errorFor("age"))}
          />
          <p id="age-error" role="alert">{errorFor("age")}</p>

          <label htmlFor="relationship">Relationship</label>
          <select
            id="relationship"
            name="relationship"
            value={values.relationship}
            onChange={updateField}
            onBlur={blurField}
            aria-describedby="relationship-error"
            aria-invalid={Boolean(errorFor("relationship"))}
          >
            <option value="">Choose one</option>
            {relationships.map((relationship) => (
              <option key={relationship} value={relationship}>
                {relationship}
              </option>
            ))}
          </select>
          <p id="relationship-error" role="alert">
            {errorFor("relationship")}
          </p>

          <label htmlFor="interests">Interests</label>
          <textarea
            id="interests"
            name="interests"
            value={values.interests}
            onChange={updateField}
            onBlur={blurField}
            aria-describedby="interests-error"
            aria-invalid={Boolean(errorFor("interests"))}
          />
          <p id="interests-error" role="alert">{errorFor("interests")}</p>

          <label htmlFor="budgetUSD">Budget in USD</label>
          <input
            id="budgetUSD"
            name="budgetUSD"
            type="number"
            min="5"
            max="500"
            step="1"
            value={values.budgetUSD}
            onChange={updateField}
            onBlur={blurField}
            aria-describedby="budgetUSD-error"
            aria-invalid={Boolean(errorFor("budgetUSD"))}
          />
          <p id="budgetUSD-error" role="alert">{errorFor("budgetUSD")}</p>

          <button type="submit">Find My Perfect Gift</button>
        </form>

        {submittedBudget !== null && eligibleProducts.length === 0 ? (
          <p>No gifts fit this budget. Try raising it a little.</p>
        ) : submittedBudget !== null ? (
          <p>{eligibleProducts.length} gifts fit this budget.</p>
        ) : null}
      </section>
    </main>
  );
}
