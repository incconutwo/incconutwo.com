// robots.txt and the sitemap used to point crawlers here by mistake
export const prerender = false;
export const GET = () => new Response(null, { status: 301, headers: { Location: '/llms.txt' } });
