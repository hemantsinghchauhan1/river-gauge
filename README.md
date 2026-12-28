# River Gauge

Explore 257,472 matched USGS gauge height and discharge records from 531 stations. The December 2026 snapshot includes provisional observations. Screening is exploratory.

Open index.html directly in a browser or run `python3 -m http.server 8000 --bind 127.0.0.1` here and visit http://127.0.0.1:8000. Search by station number, toggle the filters and tap a point for its date and values. Station downloads always include all matched records.

The site runs locally with no external libraries. Keep the repository private unless the project is cleared for publication.

## Reproduction

See [methods](METHODS.md) and [audit](audit.txt). The raw USGS responses and individual station files are included. Run `python3 process.py` to regenerate the large aggregate CSVs, then `python3 verify.py` and `python3 build.py` to refresh the plotted data. Update the snapshot totals and date in index.html if changing the dataset. The original standalone dashboard is also included.

## Reading table and Excel downloads

All dates, Single date and Date range apply to both charts and the table. Dates are inclusive UTC dates. Short history presets are measured backwards from the latest matching observation. The calendar option adds blank dates to the table and selection export. Blank means no matched observation or filtered out, never a zero flow estimate. Multiple observations on the same day remain distinct.

Use the row button for one reading, Excel selection for every filtered row across pages, or Excel full station for all matched readings at the selected site. Original station CSVs preserve source identifiers and native units. The browser builds workbooks locally with ExcelJS 4.4.0 (MIT license in vendor/).
