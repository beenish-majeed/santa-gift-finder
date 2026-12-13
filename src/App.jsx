import { useEffect, useRef, useState } from "react";
import { filterByBudget, products } from "./products";
import {
  firebaseReady,
  firebaseSetupMessage,
  generateGiftRecommendations,
} from "./firebase";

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

const mockRecommendations = {
  practicalElf: {
    productId: "gift-01",
    reasoning: "A useful gift for calm evenings and shared games.",
  },
  sentimentalElf: {
    productId: "gift-07",
    reasoning: "A thoughtful story can connect with a love of reading.",
  },
  choosyElf: {
    productId: "gift-18",
    reasoning: "A build-it robot brings a little joyful chaos to the table.",
    funnyNote: "It may try to take over the workshop.",
  },
  santa: {
    productId: "gift-07",
    finalDecision: "The story is the best all-around choice for this recipient.",
  },
};

const mockMode =
  import.meta.env.DEV && typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("mock")
    : null;

function scrollToSection(id) {
  const target = document.getElementById(id);
  if (!target) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  target.scrollIntoView({
    behavior: reducedMotion ? "auto" : "smooth",
    block: "start",
  });
}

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
  const [status, setStatus] = useState("idle");
  const [recommendations, setRecommendations] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [lastRecipient, setLastRecipient] = useState(null);
  const [lastEligibleProducts, setLastEligibleProducts] = useState([]);
  const hasScrolledToResults = useRef(false);

  const eligibleProducts =
    submittedBudget === null
      ? products
      : filterByBudget(products, submittedBudget);

  useEffect(() => {
    if (status === "success" && !hasScrolledToResults.current) {
      hasScrolledToResults.current = true;
      scrollToSection("results");
    }
  }, [status]);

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

    const eligible = filterByBudget(products, recipient.budgetUSD);
    setSubmittedBudget(recipient.budgetUSD);
    runRequest(recipient, eligible);
  }

  function errorFor(name) {
    return touched[name] ? errors[name] : "";
  }

  async function runRequest(recipient, eligible) {
    setStatus("loading");
    setRecommendations(null);
    setErrorMessage("");
    setLastRecipient(recipient);
    setLastEligibleProducts(eligible);

    if (mockMode) {
      if (mockMode === "success") {
        setRecommendations(mockRecommendations);
        setStatus("success");
      } else if (mockMode === "error") {
        setErrorMessage("Something unexpected happened. Please try again.");
        setStatus("error");
      } else {
        setStatus(mockMode);
      }
      return;
    }

    if (!eligible.length) {
      setStatus("empty");
      return;
    }

    if (!firebaseReady) {
      setStatus("setup");
      return;
    }

    const result = await generateGiftRecommendations(recipient, eligible);
    if (result.ok) {
      setRecommendations(result.recommendations);
      setStatus("success");
    } else if (result.kind === "noEligible") {
      setStatus("empty");
    } else if (result.kind === "setup") {
      setStatus("setup");
    } else {
      setErrorMessage(result.message);
      setStatus("error");
    }
  }

  function retry() {
    if (lastRecipient) runRequest(lastRecipient, lastEligibleProducts);
  }

  function handleSectionLink(event, id) {
    event.preventDefault();
    scrollToSection(id);
  }

  return (
    <>
      <header>
        <a href="#top" onClick={(event) => handleSectionLink(event, "top")}>
          Santa's Workshop
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#catalogue"
            onClick={(event) => handleSectionLink(event, "catalogue")}
          >
            Catalogue
          </a>
          <a
            href="#find-gift"
            onClick={(event) => handleSectionLink(event, "find-gift")}
          >
            Find a Gift
          </a>
          <a
            href="#santa-decision"
            onClick={(event) => handleSectionLink(event, "santa-decision")}
          >
            Santa's Decision
          </a>
        </nav>
      </header>

      <main id="top">
        <section aria-labelledby="hero-heading">
          <h1 id="hero-heading">A thoughtful gift is waiting.</h1>
          <p>Tell the workshop who you are shopping for and let the elves help.</p>
          <button
            type="button"
            onClick={() => scrollToSection("find-gift")}
          >
            Find My Perfect Gift
          </button>
        </section>

        <section id="find-gift" aria-labelledby="recipient-heading">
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

      <section
        id="results"
        aria-labelledby="results-heading"
        aria-live="polite"
      >
        <span id="santa-decision" aria-hidden="true" />
        <h2 id="results-heading">Gift recommendations</h2>
        {status === "idle" && (
          <p>Complete the form to ask the workshop for its picks.</p>
        )}
        {status === "loading" && (
          <p role="status">Santa is checking his list...</p>
        )}
        {status === "empty" && (
          <p>No gifts fit this budget. Try raising it a little.</p>
        )}
        {status === "setup" && <p>{firebaseSetupMessage}</p>}
        {status === "error" && (
          <div>
            <p>{errorMessage}</p>
            <button type="button" onClick={retry}>Try again</button>
          </div>
        )}
        {status === "success" && recommendations && (
          <Results recommendations={recommendations} />
        )}
      </section>

        <Catalogue submittedBudget={submittedBudget} />
      </main>
    </>
  );
}

function Catalogue({ submittedBudget }) {
  return (
    <section id="catalogue" aria-labelledby="catalogue-heading">
      <h2 id="catalogue-heading">The Workshop Catalogue</h2>
      <p>Twenty gifts, each with a clear price and a little personality.</p>
      <div>
        {products.map((product) => {
          const dimmed =
            submittedBudget !== null &&
            product.priceUSD > submittedBudget;

          return (
            <article
              key={product.id}
              aria-label={`${product.name}, ${product.category}, $${product.priceUSD}`}
              className={dimmed ? "catalogue-card dimmed" : "catalogue-card"}
            >
              {product.image ? (
                <img
                  src={product.image}
                  alt=""
                  loading="lazy"
                  width="640"
                  height="420"
                />
              ) : (
                <div aria-hidden="true">{product.category}</div>
              )}
              <p>{product.category}</p>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <p>${product.priceUSD}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Results({ recommendations }) {
  const productById = new Map(products.map((product) => [product.id, product]));
  const santaProduct = productById.get(recommendations.santa.productId);

  return (
    <div>
      <div>
        <RecommendationCard
          title="Practical Elf"
          decision={recommendations.practicalElf}
          productById={productById}
        />
        <RecommendationCard
          title="Sentimental Elf"
          decision={recommendations.sentimentalElf}
          productById={productById}
        />
        <RecommendationCard
          title="Choosy Elf"
          decision={recommendations.choosyElf}
          productById={productById}
        />
      </div>
      {santaProduct && (
        <section aria-labelledby="santa-heading">
          <h2 id="santa-heading">Santa's Final Decision</h2>
          <h3>{santaProduct.name}</h3>
          <p>${santaProduct.priceUSD}</p>
          <p>{recommendations.santa.finalDecision}</p>
        </section>
      )}
    </div>
  );
}

function RecommendationCard({ title, decision, productById }) {
  const product = productById.get(decision.productId);
  if (!product) return null;

  return (
    <article>
      <h3>{title}</h3>
      <h4>{product.name}</h4>
      <p>${product.priceUSD}</p>
      <p>{decision.reasoning}</p>
      {decision.funnyNote && <p>{decision.funnyNote}</p>}
    </article>
  );
}
