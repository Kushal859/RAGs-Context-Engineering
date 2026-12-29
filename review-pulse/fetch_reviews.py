# pip install google-play-scraper
import csv, datetime as dt
from google_play_scraper import Sort, reviews

cut = dt.datetime.now() - dt.timedelta(weeks=12)
rows, token = [], None
while len(rows) < 3000:
    batch, token = reviews("com.nextbillion.groww", lang="en", country="in",
                           sort=Sort.NEWEST, count=200, continuation_token=token)
    rows += [(r["at"].date(), r["score"], r["content"]) for r in batch if r["at"] >= cut and r["content"]]
    if not batch or batch[-1]["at"] < cut:
        break
with open("reviews.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["date", "rating", "text"])
    w.writerows(rows)
print(len(rows), "reviews saved; oldest:", rows[-1][0] if rows else None)
