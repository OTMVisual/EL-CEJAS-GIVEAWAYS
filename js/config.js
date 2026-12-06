/* Brand & app settings — edit these to reuse the tool for another business. */
window.APP_CONFIG = {
  brand: {
    name: "El Cejas",                 // shown in the header (script font)
    tagline: "Meat Market",
    logo: "assets/logo.jpg",          // square image works best
    instagram: "elcejasmeatmarket"     // default username for the follower list / host account
  },
  graphVersion: "v21.0",                            // Instagram / Facebook Graph API version
  appSorteosBase: "https://app-sorteos.com/api/v2", // AppSorteos API (key sent in the X-API-KEY header)
  defaultLanguage: "auto",            // "auto" (follows the browser), "en" or "es"
  maxPostPages: 40                    // how many pages of posts to search when finding a post by link
};
