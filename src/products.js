export const products = [
  {
    id: "gift-01",
    name: "Wooden Chess Set",
    category: "Games",
    description: "A handsome wooden set for thoughtful games at the kitchen table.",
    priceUSD: 45,
    image: "",
  },
  {
    id: "gift-02",
    name: "Morning Story Mug",
    category: "Home",
    description: "A sturdy ceramic mug for warm drinks and quiet mornings.",
    priceUSD: 18,
    image: "https://images.unsplash.com/photo-1514228742587-6b58f0e8e6d5",
  },
  {
    id: "gift-03",
    name: "Pocket Sketchbook",
    category: "Art",
    description: "A compact sketchbook for ideas, doodles, and daily observations.",
    priceUSD: 14,
    image: "",
  },
  {
    id: "gift-04",
    name: "Cozy Knit Scarf",
    category: "Fashion",
    description: "A soft, warm scarf for chilly walks and everyday outfits.",
    priceUSD: 28,
    image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26",
  },
  {
    id: "gift-05",
    name: "Little Garden Kit",
    category: "Home",
    description: "A beginner kit for growing fresh herbs on a sunny windowsill.",
    priceUSD: 32,
    image: "",
  },
  {
    id: "gift-06",
    name: "Adventure Puzzle",
    category: "Games",
    description: "A colorful 500-piece puzzle for a calm and satisfying afternoon.",
    priceUSD: 24,
    image: "https://images.unsplash.com/photo-1456086272160-b28b0645b729",
  },
  {
    id: "gift-07",
    name: "The Lantern Trail",
    category: "Books",
    description: "An uplifting novel about friendship, courage, and finding home.",
    priceUSD: 16,
    image: "",
  },
  {
    id: "gift-08",
    name: "Portable Bluetooth Speaker",
    category: "Tech",
    description: "A compact speaker for clear music at picnics and kitchen dances.",
    priceUSD: 39,
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1",
  },
  {
    id: "gift-09",
    name: "Tea Discovery Set",
    category: "Kitchen",
    description: "A selection of fragrant teas with an easy reusable infuser.",
    priceUSD: 29,
    image: "",
  },
  {
    id: "gift-10",
    name: "Everyday Fitness Band",
    category: "Wellness",
    description: "A simple band for tracking steps, sleep, and daily movement.",
    priceUSD: 55,
    image: "https://images.unsplash.com/photo-1575311373937-5c4c8a8e4a3d",
  },
  {
    id: "gift-11",
    name: "Travel Comfort Pillow",
    category: "Outdoors",
    description: "A supportive pillow for easier journeys and better naps.",
    priceUSD: 30,
    image: "",
  },
  {
    id: "gift-12",
    name: "Creative Color Kit",
    category: "Art",
    description: "A tidy set of pencils and paints for spontaneous creative breaks.",
    priceUSD: 27,
    image: "https://images.unsplash.com/photo-1547891654-e66ed7ebb968",
  },
  {
    id: "gift-13",
    name: "Family Game Night Box",
    category: "Games",
    description: "A lively strategy game made for shared laughs and friendly rivalry.",
    priceUSD: 34,
    image: "",
  },
  {
    id: "gift-14",
    name: "Mini Desktop Plant",
    category: "Home",
    description: "A cheerful low-maintenance plant for a desk or windowsill.",
    priceUSD: 19,
    image: "https://images.unsplash.com/photo-1485955900006-10f4fb2961c2",
  },
  {
    id: "gift-15",
    name: "Daily Joy Planner",
    category: "Home",
    description: "An undated planner for goals, gratitude, and small daily wins.",
    priceUSD: 20,
    image: "",
  },
  {
    id: "gift-16",
    name: "Pocket Photo Printer",
    category: "Tech",
    description: "A tiny printer that turns favorite phone photos into keepsakes.",
    priceUSD: 79,
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32",
  },
  {
    id: "gift-17",
    name: "Picnic Blanket",
    category: "Outdoors",
    description: "A washable blanket for parks, beaches, and shared outdoor snacks.",
    priceUSD: 40,
    image: "",
  },
  {
    id: "gift-18",
    name: "Build-It Robot",
    category: "Toys",
    description: "A beginner building kit for learning simple motion and problem solving.",
    priceUSD: 48,
    image: "https://images.unsplash.com/photo-1561130232-6d08a91c719c",
  },
  {
    id: "gift-19",
    name: "Soft Sleep Mask",
    category: "Wellness",
    description: "A breathable mask for peaceful naps and darker sleep.",
    priceUSD: 12,
    image: "",
  },
  {
    id: "gift-20",
    name: "Kitchen Experiment Kit",
    category: "Kitchen",
    description: "A hands-on kit for making a fun treat together at home.",
    priceUSD: 35,
    image: "https://images.unsplash.com/photo-1556911220-bff31c812dba",
  },
];

export function filterByBudget(catalogue, budgetUSD) {
  return catalogue.filter((product) => product.priceUSD <= budgetUSD);
}

if (import.meta.env?.DEV) {
  if (products.length !== 20) {
    console.warn("The gift catalogue must contain exactly 20 products.");
  }

  const ids = products.map((product) => product.id);
  if (new Set(ids).size !== ids.length) {
    console.warn("The gift catalogue contains duplicate product IDs.");
  }
}
