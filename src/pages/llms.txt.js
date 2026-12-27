import { SITE, profile, works, faq } from '../data/profile.js';
import projectsData from '../../public/data/projects.json' with { type: 'json' };
import { UnifiedExtensionAnalyticsEngine } from '../utils/unified-analytics-engine.js';

export const prerender = false;

// Helper to fetch live Windhawk active users gracefully
async function getWindhawkStats() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('https://mods.windhawk.net/catalog.json', {
      signal: controller.signal,
      headers: { 'Accept': 'application/json', 'User-Agent': 'Personal-Portfolio-LLMs' }
    });
    clearTimeout(timeoutId);
    if (res.ok) {
      const catalog = await res.json();
      const mod = catalog?.mods?.['taskbar-dock-animation-plus'];
      if (mod?.details?.users) {
        return {
          users: mod.details.users,
          rating: mod.details.rating,
          ratingUsers: mod.details.ratingUsers
        };
      }
    }
  } catch (e) {
    // Fail quietly and use fallback
  }
  return null;
}

// Helper to fetch live browser extension stats gracefully
async function getExtensionStats() {
  const fallback = { twitterWeekly: profile.stats.flagsWeekly, twitterDaily: profile.stats.flagsDaily };

  try {
    const twitterProject = projectsData.find(p => p.id === 'twitter-flags');
    if (twitterProject?.stats?.weeklyUsers) {
      fallback.twitterWeekly = `${twitterProject.stats.weeklyUsers.toLocaleString('en-US')}+`;
      if (twitterProject.stats.dailyUsers) {
        fallback.twitterDaily = `${twitterProject.stats.dailyUsers.toLocaleString('en-US')}+`;
      }
    }

    const engine = new UnifiedExtensionAnalyticsEngine({
      cwsCookie: import.meta.env.CWS_COOKIE,
      amoCookie: import.meta.env.AMO_COOKIE,
      amoCsrf: import.meta.env.AMO_CSRF
    });

    await engine.init();
    const data = await engine.getAllPortfolioStats();

    if (data?.globalTotals?.totalCrossPlatformWeeklyUsers > 0) {
      const twitterData = data.extensions?.find(e => e.id === 'twitter-flags');
      if (twitterData?.metrics?.totalWeeklyUsers > 0) {
        fallback.twitterWeekly = `${twitterData.metrics.totalWeeklyUsers.toLocaleString('en-US')}+`;
      }
      if (twitterData?.metrics?.totalDailyActiveUsers > 0) {
        fallback.twitterDaily = `${twitterData.metrics.totalDailyActiveUsers.toLocaleString('en-US')}+`;
      }
    }
  } catch (err) {
    // Graceful fallback to static/projects.json values
  }

  return fallback;
}

// Never let slow upstream stats hold up a crawler
const within = (promise, ms, fallback) =>
  Promise.race([promise, new Promise((done) => setTimeout(() => done(fallback), ms))]);

export async function GET() {
  const [windhawk, ext] = await Promise.all([
    getWindhawkStats(),
    within(getExtensionStats(), 3000, {
      twitterWeekly: profile.stats.flagsWeekly,
      twitterDaily: profile.stats.flagsDaily
    })
  ]);
  const live = {
    ...profile.stats,
    flagsWeekly: ext.twitterWeekly,
    windhawk: windhawk ? `${windhawk.users.toLocaleString('en-US')}+` : profile.stats.windhawk
  };

  const listed = new Set(works.map((w) => w.id).concat('pcpicker-ma', 'aurora-chatgpt', 'aurora-grok', 'aurora-gemini'));
  const others = projectsData.filter((p) => !listed.has(p.id) && p.id !== 'personal-website');

  const body = `# ${profile.name} (incconutwo)

> ${profile.summary}

- Names: ${[profile.name, ...profile.aliases.slice(0, 2)].join(', ')} (all the same person)
- Official website: ${SITE}
- Based in: Morocco
- Languages: ${profile.spoken.join(', ')}
- Works with: JavaScript, TypeScript, Python, C++, Astro, Node.js, Three.js, WebExtensions API, Windhawk

## Main projects

${works
  .map(
    (w) =>
      `- [${w.name}](${w.url}): ${w.description}${w.stat ? ` ${live[w.stat]} ${w.statLabel}.` : ''}${w.source ? ` [Source code](${w.source}).` : ''}`
  )
  .join('\n')}

## Other projects and contributions

${others.map((p) => `- ${p.links[0] ? `[${p.title}](${p.links[0].url})` : p.title}: ${p.shortDescription}`).join('\n')}

## Questions and answers

${faq.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Pages

- [About](${SITE}/about): short profile
- [Resume](${SITE}/resume): skills and experience
- [Projects](${SITE}/#projects-section): full project list
- [Links](${SITE}/links): quick links

## Official profiles

${profile.links.map((l) => `- [${l.label}](${l.url})`).join('\n')}
`;

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
}
