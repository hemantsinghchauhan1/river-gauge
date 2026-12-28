# IIT Jodhpur | USGS field data for 531 gauges

Snapshot collected 29 December 2026 IST. Source credit goes to the U.S. Geological Survey, Water Data for the Nation. All available dates returned by the API are included. The end of 2025 was an example in the meeting. Use time_utc < 2026-01-01 for that cutoff.

## Start here

Open USGS_dashboard.html in a desktop browser. Select a gauge and compare the full scatter plot with the screened view. The dashboard works offline except for source links. The station selector displays total pairs before filtering.

Open summary.csv for counts, time spans and review totals. In stations/ each CSV has the same columns as pairs.csv, which combines all stations. IDs include the USGS prefix to preserve leading zeros. Dates describe visits and do not imply daily coverage. Read audit.txt for verified totals. All times use the API timestamp. Historical times can be placeholders, so do not infer the exact clock time in the field.

## Matching and screening

1. Read the supplied basin_list.txt as text. Fetch groups of up to 12 gauges with no date restriction, following next-page links. The raw folder contains the original response data and request URLs in compressed JSON. The numeric file suffix is the zero-based offset in the list.
2. Use MeanGageHeight (00065, ft) and Discharge (00060, ft³/s). Count ReferencePrimary separately. It can be a separate instrument reading. Pair only when station, field visit ID and timestamp agree with exactly one numeric value per parameter and expected units. Do not interpolate. Preserve distinct times within one visit. The review table retains unmatched and ambiguous groups with source IDs and values. Its rows count groups, not individual readings.
3. Keep the original values and multiply by 0.3048 for metres and 0.028316846592 for m³/s. H is stage relative to the gauge reference. Q is the visit's reported discharge. Channel flow can represent only part of the cross section. See channels.csv for separate channel observations and the raw files for additional detail. A zero channel_count means no exact channel match.
4. The optional strict_subset flag is a working choice for discussion. It excludes pre-1850 records as a date sanity check. One source record at USGS-02064000 is dated 1710-01-01. This unverified date remains in the full table and summary. The filter requires Approved on both records, nonnegative Q, Fair/Good/Excellent discharge quality and either Mid-section or Acoustic Doppler Current Profiler. It does not screen out ice, backwater or datum changes. The broader table includes provisional, indirect and unspecified methods. Review these before modelling. Method and quality refer to discharge.
5. Before fitting, check rating shifts and datum histories station by station. Keep all rows of a visit in the same split. Discuss repeated measurements with the supervisor. No visit was reduced to an arbitrary first reading.

## Reproduce

Use Python 3.9+ and curl in this directory. No pip packages are needed.

    python3 collect.py
    python3 process.py
    python3 verify.py
    python3 dashboard.py

The downloader skips cached batches. For a new snapshot, copy the scripts and basin_list.txt into a new empty folder before running. Do this also if changing the gauge list. The verifier checks IDs, grouping, counts, conversions, per-station files and channel totals. These checks do not independently validate the hydrology.

## Sources

- https://api.waterdata.usgs.gov/ogcapi/v0/collections/field-measurements
- https://api.waterdata.usgs.gov/ogcapi/v0/collections/channel-measurements
- https://waterdata.usgs.gov/blog/wdfn-field-measurements-update/

## Meeting notes

Use screened.csv as a candidate set. It contains all years passing the stated checks. Start with USGS-04040500 for a large screened sample. Ask whether to retain Fair ratings, whether to stop at 2025 and how to treat multiple readings per visit. The collection does not establish model accuracy. Training and uncertainty estimation come later.

Short explanation for the meeting

“Sir, the Python script retrieves field and channel measurements for the gauges you shared. It matches mean gauge height with discharge using the station, field visit and recorded time. I kept ambiguous groups separate. Could we review the method and quality filters before training?”
