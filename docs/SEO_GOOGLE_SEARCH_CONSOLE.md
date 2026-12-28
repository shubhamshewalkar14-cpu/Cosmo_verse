# Google Search Console: CosmoVerse staging

This guide applies after the SEO branch has been approved and deployed to the existing staging project. Do not connect a Git repository or enable automatic deployments as part of this procedure.

## Verify ownership

1. Open Google Search Console and choose **Add property → URL prefix**.
2. Enter `https://cosmoverse-v32-staging.vercel.app/` (including HTTPS).
3. Choose the **HTML tag** verification method and confirm the displayed content is `KLGQRXbUzjJGCwugjYtXOPA35CkOvH4VrFlf8bSyfow`.
4. In a new browser tab, open `view-source:https://cosmoverse-v32-staging.vercel.app/` and verify that the exact `google-site-verification` meta tag appears inside `<head>` in the raw HTML response.
5. Return to Search Console and select **Verify**. Keep the tag in the tracked `index.html`; removing it in a later deployment can invalidate verification.

## Submit the sitemap

1. In the verified URL-prefix property, open **Indexing → Sitemaps**.
2. Submit `sitemap.xml` and confirm it appears as successfully fetched/processed.
3. Check `https://cosmoverse-v32-staging.vercel.app/robots.txt` and `https://cosmoverse-v32-staging.vercel.app/sitemap.xml` directly if Search Console reports a fetch error.

The sitemap lists public application routes and the Earth Map URL. Settings and the prompt-only assistant route are intentionally excluded. Do not add query variations that represent the same canonical page.

## Request indexing

1. Use **URL Inspection** for the homepage and a small number of important public routes such as `/solar-system`, `/planets`, and `/planets?body=earth&mode=map`.
2. Select **Test live URL** and confirm the page can be crawled and rendered.
3. If eligible, choose **Request indexing** once for each important URL. Use the sitemap for the remaining public routes.
4. Recheck the Sitemaps and Page indexing reports later for fetch, canonical, or exclusion issues.

CosmoVerse is a client-rendered React application. Google may need to render JavaScript before seeing route-specific page metadata. The initial HTML contains the ownership tag and landing-page metadata; social crawlers that do not render JavaScript may use the landing-page preview on module URLs. Google can take days or weeks to crawl and may choose not to index a URL. Sitemap submission and indexing requests do not guarantee search placement or ranking. The current sitemap, canonical and social URLs intentionally use the Vercel staging hostname; update them if the approved public hostname ever changes.
