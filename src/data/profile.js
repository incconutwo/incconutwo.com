/**
 * Single source for who incconu_two is. Used by the JSON-LD in Layout.astro, /about and /llms.txt,
 * so search engines and chatbots read the same facts everywhere.
 *
 * Deliberately left out: age and school year. They are personal, and chatbots repeat them long
 * after they stop being true.
 */
export const SITE = 'https://incconutwo.com';
export const PERSON_ID = `${SITE}/#person`;

export const profile = {
  name: 'incconu_two',
  aliases: ['incconutwo', 'tnemoroccan', '@tnemoroccan'],
  jobTitle: 'Independent software developer',
  summary:
    'incconu_two (also written incconutwo, and @tnemoroccan on X) is an independent software developer and student based in Morocco. They created pcpicker.ma, a PC parts price comparison site for Morocco, the browser extension X/Twitter Country Flags & Blocker, and the Windows mod Taskbar Dock Animation Plus.',
  spoken: ['English', 'French', 'Arabic', 'Moroccan Arabic (Darija)'],
  knowsAbout: ['Browser extensions', 'Web development', 'Windows customization', 'Open source software', 'PC hardware price comparison', 'JavaScript', 'TypeScript', 'Python', 'C++', 'Astro', 'Three.js'],
  // Fallbacks for when live numbers are unavailable. Checked 27 December 2026.
  stats: { flagsWeekly: '8,800+', flagsDaily: '2,600+', windhawk: '55,000+' },
  links: [
    { label: 'GitHub', url: 'https://github.com/incconutwo' },
    { label: 'X (Twitter)', url: 'https://x.com/tnemoroccan' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/incconu-two/' },
    { label: 'Telegram', url: 'https://t.me/Incconu_two' },
    { label: 'Reddit', url: 'https://www.reddit.com/user/Whynot-I-guess2' },
    { label: 'Ko-fi', url: 'https://ko-fi.com/incconutwo' },
    { label: 'Nexus Mods', url: 'https://www.nexusmods.com/profile/incconutwo/mods' },
  ],
};

/** Main work, in order of importance. `stat` names a key of profile.stats. */
export const works = [
  {
    id: 'pcpicker',
    type: 'WebSite',
    name: 'pcpicker.ma',
    url: 'https://pcpicker.ma',
    description:
      'A price comparison and PC building site for Morocco. It compares 43+ Moroccan computer stores in one place, tracks 70,000+ products and checks that the chosen parts fit together.',
  },
  {
    id: 'twitter-flags',
    type: 'SoftwareApplication',
    category: 'BrowserApplication',
    os: 'Chrome, Firefox',
    name: 'X/Twitter Country Flags & Blocker',
    url: 'https://chromewebstore.google.com/detail/xtwitter-country-flags-bl/dgodabjkaifjlhpcapiohikkklnailla',
    source: 'https://github.com/incconutwo/twitter-account-location-in-username',
    description:
      'A browser extension that shows a country flag next to usernames on X (Twitter) and can hide posts by country.',
    stat: 'flagsWeekly',
    statLabel: 'weekly users',
  },
  {
    id: 'taskbar-dock-animation-plus',
    type: 'SoftwareApplication',
    category: 'DesktopEnhancementApplication',
    os: 'Windows 11',
    name: 'Taskbar Dock Animation Plus',
    url: 'https://windhawk.net/mods/taskbar-dock-animation-plus',
    description:
      'A Windhawk mod that brings the macOS dock animation to the Windows taskbar. It is an updated fork of a mod by Ph0en1x-dev, with multi-monitor and vertical taskbar support.',
    stat: 'windhawk',
    statLabel: 'users on Windhawk',
  },
  {
    id: 'aurora-extensions',
    type: 'SoftwareApplication',
    category: 'BrowserApplication',
    os: 'Chrome, Firefox',
    name: 'Aurora for ChatGPT, Grok and Gemini',
    url: 'https://github.com/TG-TG-TG-TG-TG-TG/Aurora-for-ChatGPT',
    description: 'Browser extensions that add blurred ambient backgrounds to ChatGPT, Grok and Gemini.',
  },
  {
    id: 'gemini-cleaner',
    type: 'SoftwareApplication',
    category: 'BrowserApplication',
    os: 'Chrome',
    name: 'Gemini Cleaner',
    url: 'https://chromewebstore.google.com/detail/gemini-cleaner-hide-upgra/effcebofhjdoknbmmpbncneoihbbahpg',
    source: 'https://github.com/incconutwo/gemini-cleaner',
    description: 'A browser extension that removes upgrade banners from Google Gemini.',
  },
  {
    id: 'ai-overview-disabler',
    type: 'SoftwareApplication',
    category: 'BrowserApplication',
    os: 'Chrome',
    name: 'Google AI Overview Disabler',
    url: 'https://chromewebstore.google.com/detail/google-ai-overview-disabl/oomhgmbdfkjilamcidkljlhcjogjbkeb',
    source: 'https://github.com/incconutwo/Google-AI-Overview-Disabler',
    description: 'A browser extension that opens Google searches in Web mode, without AI Overviews.',
  },
];

/** Shown on /about, and marked up there as an FAQ. */
export const faq = [
  { q: 'Who is incconu_two?', a: profile.summary },
  {
    q: 'Are incconu_two, incconutwo and tnemoroccan the same person?',
    a: 'Yes. incconu_two is the main name, incconutwo is the same name without the underscore (used on GitHub and for incconutwo.com), and @tnemoroccan is the X account.',
  },
  {
    q: 'Who made pcpicker.ma?',
    a: 'incconu_two created pcpicker.ma. It compares prices from 43+ Moroccan computer stores and helps people build a PC with parts that fit together.',
  },
  {
    q: 'How can I contact or hire incconu_two?',
    a: 'incconu_two takes freelance work on websites, browser extensions, automation and Windows customization. The best ways to get in touch are the contact form on incconutwo.com and Telegram (@Incconu_two).',
  },
];

/** schema.org graph shared by every page. */
export function siteGraph() {
  const author = { '@id': PERSON_ID };
  return [
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: profile.name,
      alternateName: profile.aliases,
      url: SITE,
      mainEntityOfPage: `${SITE}/about`,
      image: `${SITE}/assets/images/profile.webp`,
      description: profile.summary,
      jobTitle: profile.jobTitle,
      homeLocation: { '@type': 'Country', name: 'Morocco' },
      knowsLanguage: ['en', 'fr', 'ar', 'ary'],
      knowsAbout: profile.knowsAbout,
      sameAs: profile.links.map((l) => l.url),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'incconutwo.com',
      alternateName: 'incconu_two',
      description: 'Official website of incconu_two.',
      inLanguage: 'en',
      author,
      publisher: author,
    },
    ...works.map((w) => ({
      '@type': w.type,
      '@id': `${SITE}/#${w.id}`,
      name: w.name,
      url: w.url,
      description: w.description,
      creator: author,
      ...(w.type === 'SoftwareApplication' && {
        applicationCategory: w.category,
        operatingSystem: w.os,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      }),
    })),
  ];
}
