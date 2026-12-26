// Single place for the product name and the swappable brand tokens.
// The logo and colours are being redesigned: change them here (and in assets/) when the final ones land.
// Database tables, storage keys and the Supabase project keep the old `mediship` prefix on purpose,
// so existing demo data and sessions keep working; they are internal and never shown to users.
export const BRAND = {
  name: 'Sortit',
  tagline: 'Find your medicine nearby, fast.',
  // Placeholder tokens (current green and orange). New and shared code reads these.
  primary: '#143825',
  accent: '#E87A3E',
  surface: '#f6f8f5',
  // Text-only wordmark until the logo is ready; replace with an image in Splash and the desktop panel.
  logoText: 'Sortit',
};

// One line used wherever a customer might think Sortit is the seller.
export const ROLE_LINE = 'Sortit only connects you to a licensed pharmacy nearby. The pharmacy checks, sells and bills.';
export const NOT_ADVICE = 'Sortit does not give medical advice. Ask the pharmacist if you are unsure.';
