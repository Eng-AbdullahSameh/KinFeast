export const chefs = {
  badge: "Meet the chefs",

  title: "Discover the people behind the recipes.",

  description:
    "Explore the chefs shaping KinFeast, discover their cooking stories, and follow the creators whose recipes you want to see more of.",

  search: {
    label: "Search chefs",
    placeholder: "Search chefs by name...",
  },

  loading: "Loading chefs...",

  results: {
    chef: "chef",
    chefs: "chefs",
    badge: "KinFeast creators",
  },

  card: {
    defaultBio:
      "A passionate KinFeast chef sharing recipes with the community.",
    recipes: "Recipes",
    followers: "Followers",
    yourProfile: "Your chef profile",
  },

  follow: {
    follow: "Follow chef",
    following: "Following",
    loading: "Updating...",
    signIn: "Sign in to follow",
    error: "Unable to update the follow status.",
  },

  pagination: {
    previous: "Previous",
    next: "Next",
  },

  empty: {
    title: "No chefs found",
    description:
      "Try another name or clear your search to discover more KinFeast chefs.",
  },

  error: {
    title: "We couldn't load the chefs",
    description: "Something went wrong while loading the chefs.",
    retry: "Try again",
  },

  details: {
    back: "Back to all chefs",
    loading: "Loading chef profile...",
    joined: "Joined KinFeast",
    recipes: "Published recipes",
    followers: "Followers",
    follow: "Follow chef",
    following: "Following",
    followLoading: "Updating...",
    signInToFollow: "Sign in to follow",
    ownProfile: "This is your profile",
    noRecipes: "No published recipes yet",
    noRecipesDescription:
      "This chef hasn't published any recipes yet. Check back soon!",
    viewRecipe: "View recipe",
    cookingTime: "min",
    defaultBio:
      "A passionate KinFeast chef sharing recipes with the community.",
    notFoundTitle: "Chef not found",
    notFoundDescription:
      "This chef profile may have been removed or the link may be incorrect.",
    errorTitle: "Couldn't load this chef",
    errorDescription: "Something went wrong while loading this profile.",
    retry: "Try again",
    difficulty: "Difficulty",
    cuisine: "Cuisine",
    category: "Category",
    unknownCuisine: "Various cuisines",
    errorFollow: "Unable to update the follow status.",
    chefTitle: "KinFeast Chef",
    availableForWork: "Available for work",
    experience: "Experience",
    years: "years",
    philosophy: "Cooking Philosophy",
    certifications: "Certifications",
    achievements: "Achievements",
    connect: "Connect",
    email: "Email",
    website: "Website",
    instagram: "Instagram",
    skipToContent: "Skip to chef profile content",
    shareProfile: "Share profile",
    shareProfileText: "Discover this chef and their recipes on KinFeast.",
    linkCopied: "Profile link copied!",
    shareUnavailable: "Unable to share this link in your browser.",
    specialties: "Specialties",
    signature: "Signature recipe",
    featuredEyebrow: "A taste of their craft",
    signatureRecipes: "Signature recipes",
    signatureDescription:
      "Explore a selection of recipes from this chef's kitchen.",
    credentialsEyebrow: "Beyond the kitchen",
    credentials: "Experience & recognition",
    connectEyebrow: "Stay connected",
    connectDescription:
      "Find this chef online or get in touch using the links below.",
    archiveEyebrow: "Explore every recipe",
    recipeArchive: "The recipe archive",
    archiveDescription:
      "Browse the recipes shared by this chef with the KinFeast community.",
    recipeCountLabel: "recipes",
    communityCtaEyebrow: "Made for food lovers",
    communityCtaTitle: "Discover your next favorite recipe.",
    communityCtaDescription:
      "Explore more talented chefs and find inspiration for your next meal on KinFeast.",
    exploreChefs: "Explore all chefs",
    contactForm: {
      eyebrow: "Send a message",
      title: "Message this chef",
      description:
        "Your message reaches the chef by email. Your address stays off the page, and the chef can reply to you directly.",
      nameLabel: "Your name",
      namePlaceholder: "Your name",
      emailLabel: "Your email",
      emailPlaceholder: "you@example.com",
      messageLabel: "Message",
      messagePlaceholder: "Tell the chef what's on your mind...",
      submit: "Send message",
      sending: "Sending...",
      privacyNote:
        "Your email is shared with this chef so they can reply. It is never shown on the site.",
      successTitle: "Message sent",
      successDescription:
        "The chef has your message and can reply to your email directly.",
      sendAnother: "Send another message",
      rateLimited:
        "You have sent several messages already. Please try again a little later.",
      unavailable: "This chef can't receive messages right now.",
      error:
        "We couldn't send your message right now. Please try again in a moment.",
      validation: {
        name: "Please enter your name.",
        emailRequired: "Please enter your email address.",
        emailInvalid: "Please enter a valid email address.",
        message: "Please write your message.",
      },
    },
    notFoundPage: {
      badge: "Missing from our kitchen",
      title: "This chef",
      highlight: "isn't on our roster.",
      description:
        "We couldn't find the chef profile you were looking for. The profile may have been removed, or the link might be incorrect. Discover other talented chefs in the KinFeast community.",
      chefsAction: "Discover Chefs",
      homeAction: "Back to Home",
    },
  },
} as const;
