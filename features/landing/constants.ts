import { AUTH_ROUTES } from "@/features/auth/constants";

export const LANDING_BRAND = "pakpush";

export const LANDING_MARK_SRC = "/pakpush-mark-v3.png";

export const LANDING_DESCRIPTION =
  "Create professional product images with AI, prepare engaging social media content, and publish across your social channels — all from one platform.";

export const LANDING_ROUTES = {
  signIn: AUTH_ROUTES.signIn,
  signUp: AUTH_ROUTES.signUp,
} as const;

export const LANDING_SECTION_IDS = {
  features: "features",
  howItWorks: "how-it-works",
  faq: "faq",
} as const;

export const LANDING_NAV_LINKS = [
  { href: `#${LANDING_SECTION_IDS.features}`, label: "Features" },
  { href: `#${LANDING_SECTION_IDS.howItWorks}`, label: "How it works" },
  { href: `#${LANDING_SECTION_IDS.faq}`, label: "FAQ" },
] as const;

export const LANDING_COPY = {
  hero: {
    headline:
      "What if you could create product content and posts to all socials with just one click?",
    description: "Product → Content → Post → socials",
    primaryCta: "Start creating",
    secondaryCta: "See how it works",
  },
  builtFor: {
    line1: "Built",
    line2: "for",
    line3: "e-commerce",
    line4: "businesses",
    ariaLabel: "Built for e-commerce businesses",
  },
  problem: {
    headline:
      "Creating content is hard enough. Publishing it everywhere shouldn't be.",
    description:
      "Pakpush helps businesses create professional product images with AI, prepare their social media product posts, and publish or schedule them across multiple connected channels without the repetitive work of posting one by one.",
    oldWay: {
      label: "Everyone else",
      steps: [
        "Expensive photoshoots with disappointing results",
        "Hours editing product photos with little improvement",
        "Writing captions for every product drop",
        "Posting the same content on each social account separately",
      ],
    },
    withPakpush: {
      label: "With Pakpush",
      steps: [
        "Turn everyday product photos into fast-selling content",
        "Create catalogue and campaign-style content without a photoshoot",
        "Prepare posts with AI-generated content and captions",
        "Publish across all your connected socials in one click",
      ],
    },
  },
  featuresIntro: {
    headline: "Now every product photo can become a post.",
    description:
      "Open a studio, generate the visual you need, prepare the content, and publish — without bouncing between tools.",
  },
  flatLay: {
    eyebrow: "FlatLay Studio",
    headline: "Turn ordinary looking products into fast selling visuals",
    description: "Turn ordinary looking products into fast selling visuals",
  },
  onModel: {
    eyebrow: "On-Model Studio",
    headline: "Place the fit on the model, sell the look",
    description: "Place the fit on the model, sell the look",
  },
  imageReference: {
    eyebrow: "Image Reference Studio",
    headline: "Create product photos inspired by the visuals you love.",
    description:
      "Change the model, product clothes and accessories and keep the scene",
  },
  prepare: {
    eyebrow: "Content preparation",
    headline: "Turn your product images into ready-to-publish posts.",
    description:
      "Choose generated images, write your caption, pick connected channels, and get a post ready for publishing — without leaving Pakpush.",
  },
  howItWorks: {
    headline: "What you create is what you can publish.",
    description:
      "No separate photo vendor, design tool, and scheduler. Pakpush takes you from product upload to a published image post.",
    trust: [
      "Studios for flat lays, on-model, and reference looks",
      "Prepare captions and channel selection in one place",
      "Publish image posts through Buffer",
    ],
    steps: [
      {
        number: "01",
        title: "Add your product",
        body: "Start with an everyday product photo — like a bag from your phone.",
      },
      {
        number: "02",
        title: "Create professional imagery",
        body: "Transform it into a clean, sell-ready flat lay visual.",
      },
      {
        number: "03",
        title: "Prepare your content",
        body: "Add a caption and pick the channels you want to post to.",
      },
      {
        number: "04",
        title: "Publish everywhere",
        body: "One click sends the post across your connected socials.",
      },
    ],
    stage: {
      caption:
        "New drop. Soft structure, everyday carry. Available now in the shop.",
      channels: ["instagram", "facebook", "x", "linkedin"] as const,
      postCta: "Post now",
      postedLabel: "Posted",
    },
  },
  publishing: {
    eyebrow: "Social publishing",
    headline: "Your product content is ready. Now get it out there.",
    description:
      "Pakpush connects to Buffer so you can publish prepared image posts across your connected social accounts — post now, schedule for later, or save a draft.",
    notes: [
      "Connected social channels via Buffer",
      "Post preview with your image and caption",
      "Channel selection per post",
      "Post now, schedule, or save as draft",
    ],
  },
  results: {
    eyebrow: "Results",
    headline: "Product imagery that looks ready to sell.",
    description:
      "A look at real Pakpush outputs across flat lays, on-model catalogue shots, and reference-inspired scenes.",
  },
  finalCta: {
    headline: "Your next product post starts with Pakpush.",
    description:
      "Create better product imagery, prepare your content, and get your products in front of more people.",
    cta: "Start creating",
  },
  footer: {
    blurb:
      "AI-powered product content creation and social publishing for e-commerce businesses.",
  },
} as const;

export const LANDING_FAQ = [
  {
    question: "What is Pakpush?",
    chip: "What is Pakpush?",
    answer:
      "Pakpush is an AI-powered platform for e-commerce sellers to create professional product imagery, prepare social media posts, and publish image posts across connected social channels through Buffer.",
  },
  {
    question: "Who is Pakpush designed for?",
    chip: "Who is it for?",
    answer:
      "Pakpush is built for e-commerce businesses and sellers who need product photos and social posts without running a full photoshoot or juggling separate creation and publishing tools.",
  },
  {
    question: "What types of products can I create images for?",
    chip: "Which products?",
    answer:
      "FlatLay Studio supports a wide range of physical products — including clothing, shoes, bags, jewelry, electronics, cosmetics, homeware, plants, accessories, and more. On-Model and Image Reference are focused on garments styled on people.",
  },
  {
    question: "Do I need professional product photography?",
    chip: "Need a photoshoot?",
    answer:
      "No. Pakpush is designed to start from everyday product photos. FlatLay Studio is especially useful when you want clean, professional product imagery from ordinary uploads.",
  },
  {
    question: "How does AI product image generation work?",
    chip: "How does generation work?",
    answer:
      "You upload product photos (and, for some studios, a model or reference image), choose the studio that fits the job, and Pakpush generates new product imagery based on those inputs. You can then save results to your library and use them in posts.",
  },
  {
    question: "Can I publish directly to social media?",
    chip: "Publish to social?",
    answer:
      "Yes. After you prepare a post, Pakpush publishes image posts through your Buffer-connected social accounts. You can post immediately, schedule a time, or save a draft.",
  },
  {
    question: "How does the Buffer integration work?",
    chip: "Buffer integration?",
    answer:
      "Connect your Buffer account in Pakpush, choose which channels to post to, preview the post, and publish. Pakpush supports Instagram image posts and Stories. Reels and video formats are not supported yet.",
  },
  {
    question: "Can I schedule posts?",
    chip: "Schedule posts?",
    answer:
      "Yes. When preparing a post you can publish immediately, pick a scheduled time, or save the post as a draft to finish later.",
  },
] as const;

export const LANDING_ASSETS = {
  builtFor: {
    top: {
      src: "/landing/built-for-top.jpg",
      alt: "Burgundy workwear jacket product still",
    },
    bottom: {
      src: "/landing/built-for-bottom.jpg",
      alt: "Olive pleated shorts product still",
    },
    model: {
      src: "/landing/built-for-model.jpg",
      alt: "Model wearing the jacket and shorts look",
    },
  },
  howItWorks: {
    product: {
      src: "/apps/showcase/flat-lay-presets/tote-bag.png",
      alt: "Everyday tote bag product photo",
    },
    flatLay: {
      src: "/landing/how-it-works-flat-lay.jpg",
      alt: "Professional flat lay of an olive corduroy tote bag",
    },
  },
  workflow: {
    input: {
      src: "/apps/showcase/flat-lay-1-input.jpg",
      alt: "Everyday jacket product photo",
    },
    generated: {
      src: "/apps/showcase/flat-lay-1-result.jpg",
      alt: "Professional flat lay of the jacket",
    },
    post: {
      src: "/apps/showcase/flat-lay-1-result.jpg",
      alt: "Prepared social post featuring the jacket",
      caption:
        "New drop. Clean lines, everyday wear. Available now in the shop.",
    },
  },
  flatLay: [
    {
      inputSrc: "/apps/showcase/flat-lay-1-input.jpg",
      inputAlt: "Jacket product photo before flat lay",
      resultSrc: "/apps/showcase/flat-lay-1-result.jpg",
      resultAlt: "Flat lay of a burgundy jacket",
      label: "Apparel",
    },
    {
      inputSrc: "/apps/showcase/flat-lay-2-input.png",
      inputAlt: "Plant photo before flat lay",
      resultSrc: "/apps/showcase/flat-lay-2-result.webp",
      resultAlt: "Clean flat lay of a plant",
      label: "Home & plants",
    },
    {
      inputSrc: "/apps/showcase/flat-lay-3-input.jpg",
      inputAlt: "Beanie photo before flat lay",
      resultSrc: "/apps/showcase/flat-lay-3-result.jpg",
      resultAlt: "Clean flat lay of a beanie",
      label: "Accessories",
    },
  ],
  onModel: {
    topSrc: "/landing/on-model-top.jpg",
    topAlt: "Olive cropped shirt product still",
    bottomSrc: "/landing/on-model-bottom.jpg",
    bottomAlt: "Chocolate wide-leg trousers product still",
    frontSrc: "/landing/on-model-after.webp",
    frontAlt: "Model wearing the olive shirt and brown trousers",
    backSrc: "/apps/showcase/on-model-1-back.jpg",
    backAlt: "Model wearing the outfit, back view",
    secondary: {
      garmentSrc: "/apps/showcase/on-model-2-top.webp",
      garmentAlt: "Red flower shirt product still",
      resultSrc: "/apps/showcase/on-model-2-front.png",
      resultAlt: "Model wearing the red flower shirt",
    },
  },
  imageReference: [
    {
      referenceSrc: "/landing/image-reference-ref.jpg",
      referenceAlt: "Reference fashion photo with striped beanie backdrop",
      generatedSrc: "/landing/image-reference-gen.jpg",
      generatedAlt: "Generated look in the same beanie scene",
    },
  ],
  results: [
    {
      src: "/landing/results-1.jpg",
      alt: "Denim short-sleeve top product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-2.jpg",
      alt: "Olive leather shoes product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-3.jpg",
      alt: "Olive canvas cap product photo",
      span: "wide" as const,
    },
    {
      src: "/landing/results-4.jpg",
      alt: "Corduroy hobo bag product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-5.jpg",
      alt: "Black wraparound sunglasses product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-6.jpg",
      alt: "Vitamin C serum bottle product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-7.jpg",
      alt: "Stone pendant necklace product photo",
      span: "wide" as const,
    },
    {
      src: "/landing/results-8.webp",
      alt: "Beige wide-leg trousers product photo",
      span: "tall" as const,
    },
    {
      src: "/landing/results-9.jpg",
      alt: "Olive workwear jacket product photo",
      span: "tall" as const,
    },
  ],
  publishChannels: ["instagram", "facebook", "x", "linkedin"] as const,
} as const;
