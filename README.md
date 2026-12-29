# Groww Review Pulse + Fee Explainer
Independent student prototype, not affiliated with Groww.

## Run
1. `pip install google-play-scraper`, then `python fetch_reviews.py` (creates reviews.csv).
2. `python -m http.server 8000`, open http://localhost:8000, upload the CSV, click Analyse.

## Actions setup
1. Create a Google Doc; copy its ID from the URL.
2. At script.google.com, paste apps_script.gs. Set Script Properties TOKEN (long random string), DOC_ID, EMAIL.
3. Deploy > New deployment > Web app; Execute as: Me; Access: Anyone. Authorise it.
4. Paste the web app URL and token into the page. Never commit the token.

## Where approval happens
Step 3 on the page. The button stays disabled until the checkbox is ticked and the pulse is within 250 words; editing an output clears approval. Nothing is written before the click, and the email is only drafted.
This is an approval-gated webhook tool call, not an MCP protocol server.

## Fee issue identified
Exit load. TODO: add the mention count shown after Analyse. If it is 0 or not the leading fee, say so here.

## Limits
Keyword rules by default (themes can overlap); optional Gemini clustering. Fee explainer text is fixed and was drafted from public sources.

## Sources
- https://amfiindia.com/investor-corner/knowledge-center/nav-sale-repurchase-price.html
- https://amfiindia.com/investor-corner/knowledge-center/net-asset-value.html
- https://www.miraeassetmf.co.in/knowledge-center/exit-load-in-mutual-funds
- https://groww.in/blog/what-is-exit-load
- https://play.google.com/store/apps/details?id=com.nextbillion.groww
