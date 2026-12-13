import { useEffect, useRef, useState } from "react";
import { filterByBudget, products } from "./products";
import {
  firebaseReady,
  firebaseSetupMessage,
  generateGiftRecommendations,
} from "./firebase";

const relationships = [
  "Partner",
  "Husband/Wife",
  "Mother",
  "Father",
  "Brother",
  "Sister",
  "Son",
  "Daughter",
  "Friend",
  "Colleague",
  "Other",
];

const interestSuggestions = [
  "Technology",
  "Reading",
  "Fashion",
  "Art",
  "Fitness",
  "Gaming",
  "Travel",
  "Lifestyle",
  "Creativity",
];

const initialValues = {
  name: "",
  age: "",
  recipientType: "",
  relationship: "",
  interests: "",
  budgetUSD: "20",
};

const productImages = {
  "gift-01": "/images/gift-01-chess.jpg",
  "gift-02": "/images/gift-02-mug.jpg",
  "gift-03": "/images/gift-03-sketchbook.jpg",
  "gift-04": "/images/gift-04-scarf.jpg",
  "gift-05": "/images/gift-05-garden.jpg",
  "gift-06": "/images/gift-06-puzzle.jpg",
  "gift-07": "/images/gift-07-book.jpg",
  "gift-08": "/images/gift-08-speaker.jpg",
  "gift-09": "/images/gift-09-tea.jpg",
  "gift-10": "/images/gift-10-fitness.jpg",
  "gift-11": "/images/gift-11-pillow.jpg",
  "gift-12": "/images/gift-12-artkit.jpg",
  "gift-13": "/images/gift-13-boardgame.jpg",
  "gift-14": "/images/gift-14-plant.jpg",
  "gift-15": "/images/gift-15-planner.jpg",
  "gift-16": "/images/gift-16-printer.jpg",
  "gift-17": "/images/gift-17-picnic.jpg",
  "gift-18": "/images/gift-18-robot.jpg",
  "gift-19": "/images/gift-19-sleepmask.jpg",
  "gift-20": "/images/gift-20-cooking.jpg",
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

function getProductImage(product) {
  return productImages[product.id] || product.image;
}

function formatCurrency(value) {
  return `$${value}`;
}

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

function validateField(name, value, values) {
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

  if (name === "recipientType" && !["myself", "someone"].includes(trimmed)) {
    return "Choose who this gift is for.";
  }

  if (
    name === "relationship" &&
    values.recipientType === "someone" &&
    !relationships.includes(trimmed)
  ) {
    return "Choose a relationship.";
  }

  if (name === "interests") {
    if (!trimmed) return "Tell us what they enjoy.";
    if (trimmed.length > 200) return "Use 200 characters or fewer.";
  }

  if (name === "budgetUSD") {
    if (trimmed === "") return "Enter a budget.";
    if (!Number.isInteger(Number(trimmed))) return "Use a whole number.";
    if (Number(trimmed) < 20) {
      return "The minimum gift budget is $20.";
    }
  }

  return "";
}

function validate(values) {
  return Object.keys(values).reduce((errors, name) => {
    if (name === "relationship" && values.recipientType !== "someone") {
      return errors;
    }
    const message = validateField(name, values[name], values);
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
  const [modalOpen, setModalOpen] = useState(false);
  const [modalView, setModalView] = useState("form");
  const modalRef = useRef(null);
  const triggerRef = useRef(null);

  const eligibleProducts =
    submittedBudget === null
      ? products
      : filterByBudget(products, submittedBudget);

  useEffect(() => {
    if (!modalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const selector =
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const focusFirst = () => {
      modalRef.current?.querySelector(selector)?.focus();
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setModalOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const focusable = Array.from(
        modalRef.current?.querySelectorAll(selector) || [],
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    requestAnimationFrame(focusFirst);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [modalOpen]);

  function openWorkshop(event) {
    triggerRef.current = event?.currentTarget || triggerRef.current;
    setModalView("form");
    setStatus("idle");
    setRecommendations(null);
    setErrorMessage("");
    setModalOpen(true);
  }

  function closeWorkshop() {
    setModalOpen(false);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function blurField(event) {
    const { name, value } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => ({
      ...current,
      [name]: validateField(name, value, values),
    }));
  }

  function selectRecipientType(type) {
    setValues((current) => ({
      ...current,
      recipientType: type,
      relationship: type === "myself" ? "Myself" : "",
    }));
    setTouched((current) => ({ ...current, recipientType: true }));
    setErrors((current) => ({
      ...current,
      recipientType: "",
      relationship: "",
    }));
  }

  function toggleInterest(interest) {
    setValues((current) => {
      const selected = current.interests
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      const next = selected.includes(interest)
        ? selected.filter((item) => item !== interest)
        : [...selected, interest];
      return { ...current, interests: next.join(", ") };
    });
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
      relationship:
        values.recipientType === "myself"
          ? "Myself"
          : values.relationship,
      interests: values.interests.trim(),
      budgetUSD: Number(values.budgetUSD),
    };

    const eligible = filterByBudget(products, recipient.budgetUSD);
    setSubmittedBudget(recipient.budgetUSD);
    setModalView("results");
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

  const isValid = Object.keys(validate(values)).length === 0;

  return (
    <>
      <header className="site-header">
        <a
          className="brand"
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            scrollToSection("top");
          }}
        >
          Santa's Workshop
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#catalogue"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("catalogue");
            }}
          >
            The Collection
          </a>
          <button type="button" onClick={openWorkshop}>
            Find a Gift
          </button>
          <button type="button" onClick={openWorkshop}>
            Santa's Decision
          </button>
        </nav>
      </header>

      <main id="top">
        <Hero onOpen={openWorkshop} />

        <section className="intro-section" data-reveal>
          <p className="eyebrow">The Christmas edit</p>
          <h2>Thoughtful gifts, selected with care.</h2>
          <p>
            A quiet, personal consultation for finding something useful,
            meaningful, and genuinely memorable.
          </p>
        </section>

        <section
          id="catalogue"
          className="catalogue-section"
          aria-labelledby="catalogue-heading"
        >
          <div className="section-heading">
            <p className="eyebrow">The 20-gift collection</p>
            <h2 id="catalogue-heading">A considered edit for every kind of giver.</h2>
            <p>
              Every product stays visible. Products above your selected budget
              are softly dimmed after a consultation.
            </p>
          </div>
          <ProductGrid submittedBudget={submittedBudget} />
        </section>

        <section className="consultation-section" data-reveal>
          <p className="eyebrow">A more personal way to choose</p>
          <h2>Let the workshop understand the person, not just the price.</h2>
          <p>
            Share a few thoughtful details and receive a curated collection
            built around practical value, sentiment, and surprise.
          </p>
          <button type="button" onClick={openWorkshop}>
            Enter the workshop
          </button>
        </section>
      </main>

      {modalOpen && (
        <WorkshopModal
          modalRef={modalRef}
          modalView={modalView}
          setModalView={setModalView}
          closeWorkshop={closeWorkshop}
          values={values}
          errors={errors}
          touched={touched}
          updateField={updateField}
          blurField={blurField}
          selectRecipientType={selectRecipientType}
          toggleInterest={toggleInterest}
          submit={submit}
          errorFor={errorFor}
          isValid={isValid}
          status={status}
          recommendations={recommendations}
          errorMessage={errorMessage}
          retry={retry}
        />
      )}
    </>
  );
}

function Hero({ onOpen }) {
  const featured = [products[0], products[6], products[17]];

  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <p className="eyebrow">The Christmas gift edit</p>
        <h1 id="hero-heading">Thoughtful gifts, beautifully chosen.</h1>
        <p className="hero-lead">
          A refined gift-finding experience for the people who make the season
          feel special.
        </p>
        <button type="button" onClick={onOpen}>
          Find My Perfect Gift
        </button>
        <p className="hero-note">
          <span aria-hidden="true">✦</span>
          20 considered gifts · One personal recommendation
        </p>
      </div>

      <div className="hero-gallery" aria-label="Featured gift products">
        <figure className="hero-feature">
          <img
            src={getProductImage(featured[0])}
            alt={featured[0].name}
            loading="eager"
            decoding="async"
            width="1200"
            height="800"
          />
          <figcaption>
            <span>{featured[0].category}</span>
            <strong>{featured[0].name}</strong>
          </figcaption>
        </figure>
        <figure className="hero-small hero-small-one">
          <img
            src={getProductImage(featured[1])}
            alt={featured[1].name}
            loading="lazy"
            decoding="async"
            width="1200"
            height="800"
          />
          <figcaption>{featured[1].name}</figcaption>
        </figure>
        <figure className="hero-small hero-small-two">
          <img
            src={getProductImage(featured[2])}
            alt={featured[2].name}
            loading="lazy"
            decoding="async"
            width="1200"
            height="800"
          />
          <figcaption>{featured[2].name}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function ProductGrid({ submittedBudget }) {
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          submittedBudget={submittedBudget}
        />
      ))}
    </div>
  );
}

function ProductCard({ product, submittedBudget }) {
  const eligible =
    submittedBudget === null || product.priceUSD <= submittedBudget;

  return (
    <article
      className={eligible ? "product-card" : "product-card is-dimmed"}
      aria-disabled={!eligible}
      aria-label={`${product.name}, ${product.category}, ${formatCurrency(
        product.priceUSD,
      )}${eligible ? "" : ", above the current budget"}`}
      tabIndex={eligible ? 0 : -1}
    >
      <div className="product-image">
        <img
          src={getProductImage(product)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          width="1200"
          height="800"
        />
      </div>
      <div className="product-copy">
        <p className="product-category">{product.category}</p>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <strong>{formatCurrency(product.priceUSD)}</strong>
      </div>
    </article>
  );
}

function WorkshopModal({
  modalRef,
  modalView,
  setModalView,
  closeWorkshop,
  values,
  errors,
  touched,
  updateField,
  blurField,
  selectRecipientType,
  toggleInterest,
  submit,
  errorFor,
  isValid,
  status,
  recommendations,
  errorMessage,
  retry,
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeWorkshop();
      }}
    >
      <section
        ref={modalRef}
        className="workshop-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workshop-title"
      >
        <button
          className="modal-close"
          type="button"
          onClick={closeWorkshop}
          aria-label="Close the workshop"
        >
          <span aria-hidden="true">×</span>
        </button>

        {modalView === "form" ? (
          <RecipientForm
            values={values}
            errors={errors}
            touched={touched}
            updateField={updateField}
            blurField={blurField}
            selectRecipientType={selectRecipientType}
            toggleInterest={toggleInterest}
            submit={submit}
            errorFor={errorFor}
            isValid={isValid}
          />
        ) : (
          <WorkshopResults
            status={status}
            recommendations={recommendations}
            errorMessage={errorMessage}
            retry={retry}
            onBack={() => setModalView("form")}
          />
        )}
      </section>
    </div>
  );
}

function RecipientForm({
  values,
  errors,
  touched,
  updateField,
  blurField,
  selectRecipientType,
  toggleInterest,
  submit,
  errorFor,
  isValid,
}) {
  const selectedInterests = values.interests
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <div className="workshop-form-view">
      <header className="workshop-modal-header">
        <p className="eyebrow">A personal Christmas consultation</p>
        <h2 id="workshop-title">SANTA'S WORKSHOP</h2>
        <p>Find the perfect gift, thoughtfully selected just for you.</p>
      </header>

      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="recipient-name">
              {values.recipientType === "myself"
                ? "What's your name?"
                : "What's the name of the gift recipient?"}
              <span aria-hidden="true">*</span>
            </label>
            <input
              id="recipient-name"
              name="name"
              value={values.name}
              onChange={updateField}
              onBlur={blurField}
              aria-required="true"
              aria-invalid={Boolean(errorFor("name"))}
              aria-describedby="recipient-name-error"
              autoComplete="name"
            />
            <p id="recipient-name-error" className="field-error" role="alert">
              {errorFor("name")}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="recipient-age">
              How old is the gift recipient?
              <span aria-hidden="true">*</span>
            </label>
            <input
              id="recipient-age"
              name="age"
              type="number"
              min="1"
              max="120"
              step="1"
              value={values.age}
              onChange={updateField}
              onBlur={blurField}
              aria-required="true"
              aria-invalid={Boolean(errorFor("age"))}
              aria-describedby="recipient-age-error"
            />
            <p id="recipient-age-error" className="field-error" role="alert">
              {errorFor("age")}
            </p>
          </div>
        </div>

        <fieldset className="recipient-choice">
          <legend>
            Who is this gift for?
            <span aria-hidden="true">*</span>
          </legend>
          <div className="choice-grid">
            <button
              type="button"
              className={
                values.recipientType === "myself"
                  ? "choice-card is-selected"
                  : "choice-card"
              }
              onClick={() => selectRecipientType("myself")}
              aria-pressed={values.recipientType === "myself"}
            >
              <span className="choice-mark" aria-hidden="true">
                {values.recipientType === "myself" ? "✓" : ""}
              </span>
              <strong>For Myself</strong>
              <span>A gift chosen for me</span>
            </button>
            <button
              type="button"
              className={
                values.recipientType === "someone"
                  ? "choice-card is-selected"
                  : "choice-card"
              }
              onClick={() => selectRecipientType("someone")}
              aria-pressed={values.recipientType === "someone"}
            >
              <span className="choice-mark" aria-hidden="true">
                {values.recipientType === "someone" ? "✓" : ""}
              </span>
              <strong>For Someone Else</strong>
              <span>A gift chosen for someone special</span>
            </button>
          </div>
          <p className="field-error" role="alert">
            {errorFor("recipientType")}
          </p>
        </fieldset>

        {values.recipientType === "someone" && (
          <div className="form-field relationship-field">
            <label htmlFor="relationship">
              What's your relationship?
              <span aria-hidden="true">*</span>
            </label>
            <select
              id="relationship"
              name="relationship"
              value={values.relationship}
              onChange={updateField}
              onBlur={blurField}
              aria-required="true"
              aria-invalid={Boolean(errorFor("relationship"))}
              aria-describedby="relationship-error"
            >
              <option value="">Choose a relationship</option>
              {relationships.map((relationship) => (
                <option key={relationship} value={relationship}>
                  {relationship}
                </option>
              ))}
            </select>
            <p id="relationship-error" className="field-error" role="alert">
              {errorFor("relationship")}
            </p>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="interests">
            What are their interests?
            <span aria-hidden="true">*</span>
          </label>
          <textarea
            id="interests"
            name="interests"
            value={values.interests}
            onChange={updateField}
            onBlur={blurField}
            aria-required="true"
            aria-invalid={Boolean(errorFor("interests"))}
            aria-describedby="interests-error"
            placeholder="Describe hobbies, favourite activities, and things they enjoy..."
          />
          <div className="suggestion-chips" aria-label="Interest suggestions">
            {interestSuggestions.map((interest) => (
              <button
                key={interest}
                type="button"
                className={
                  selectedInterests.includes(interest)
                    ? "suggestion-chip is-selected"
                    : "suggestion-chip"
                }
                onClick={() => toggleInterest(interest)}
                aria-pressed={selectedInterests.includes(interest)}
              >
                {interest}
              </button>
            ))}
          </div>
          <p id="interests-error" className="field-error" role="alert">
            {errorFor("interests")}
          </p>
        </div>

        <div className="form-field budget-field">
          <label htmlFor="budget">
            What's your gift budget?
            <span aria-hidden="true">*</span>
          </label>
          <div className="budget-input">
            <span aria-hidden="true">$</span>
            <input
              id="budget"
              name="budgetUSD"
              type="number"
              min="20"
              step="1"
              inputMode="numeric"
              value={values.budgetUSD}
              onChange={updateField}
              onBlur={blurField}
              aria-required="true"
              aria-invalid={Boolean(errorFor("budgetUSD"))}
              aria-describedby="budget-error budget-minimum"
            />
          </div>
          <p id="budget-minimum" className="budget-minimum">
            $20 minimum
          </p>
          <p id="budget-error" className="field-error" role="alert">
            {errorFor("budgetUSD")}
          </p>
        </div>

        <div className="form-actions">
          <p>All fields are required.</p>
          <button type="submit" disabled={!isValid}>
            Find My Perfect Gift
          </button>
        </div>
      </form>
    </div>
  );
}

function WorkshopResults({
  status,
  recommendations,
  errorMessage,
  retry,
  onBack,
}) {
  return (
    <div className="workshop-results" aria-live="polite">
      <header className="workshop-modal-header">
        <p className="eyebrow">The workshop is at work</p>
        <h2 id="workshop-title">YOUR PERFECT GIFTS</h2>
      </header>

      {status === "loading" && (
        <div className="loading-state" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <p>Santa is checking his list...</p>
        </div>
      )}

      {status === "empty" && (
        <div className="state-panel">
          <p>No gifts fit this budget. Try raising it a little.</p>
          <button type="button" onClick={onBack}>
            Adjust the budget
          </button>
        </div>
      )}

      {status === "setup" && (
        <div className="state-panel">
          <p>{firebaseSetupMessage}</p>
          <button type="button" onClick={onBack}>
            Back to the workshop
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="state-panel">
          <p>{errorMessage}</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      )}

      {status === "success" && recommendations && (
        <Results recommendations={recommendations} onBack={onBack} />
      )}
    </div>
  );
}

function Results({ recommendations, onBack }) {
  const productById = new Map(
    products.map((product) => [product.id, product]),
  );
  const santaProduct = productById.get(recommendations.santa.productId);

  return (
    <div className="recommendation-results">
      <div className="elf-grid">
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
        <section className="santa-final" aria-labelledby="santa-heading">
          <p className="eyebrow">Santa's Final Decision</p>
          <h2 id="santa-heading">{santaProduct.name}</h2>
          <img
            src={getProductImage(santaProduct)}
            alt={santaProduct.name}
            loading="lazy"
            decoding="async"
            width="1200"
            height="800"
          />
          <p className="santa-price">
            {formatCurrency(santaProduct.priceUSD)}
          </p>
          <p>{recommendations.santa.finalDecision}</p>
        </section>
      )}

      <button type="button" onClick={onBack}>
        Start a new gift search
      </button>
    </div>
  );
}

function RecommendationCard({ title, decision, productById }) {
  const product = productById.get(decision.productId);
  if (!product) return null;

  return (
    <article className="recommendation-card">
      <p className="eyebrow">{title}</p>
      <img
        src={getProductImage(product)}
        alt={product.name}
        loading="lazy"
        decoding="async"
        width="1200"
        height="800"
      />
      <h3>{product.name}</h3>
      <p className="recommendation-price">
        {formatCurrency(product.priceUSD)}
      </p>
      <p>{decision.reasoning}</p>
      {decision.funnyNote && <p className="funny-note">{decision.funnyNote}</p>}
    </article>
  );
}
