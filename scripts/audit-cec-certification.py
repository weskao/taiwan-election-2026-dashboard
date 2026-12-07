#!/usr/bin/env python3
"""Audit the Dec 4, 2026 CEC announcement against an observed snapshot.

Offline, read-only. Requires pdfplumber 0.11.9; no birth dates, candidate names
or PDF pages are exported. The winners list cannot certify reserved-seat rules.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
import unicodedata

ANNOUNCEMENT_SHA256 = '0200a50191f8d473a620b4d0122251b0bd6d7ca826f61df3ef5bb4a2c7e87794'
EXPECTED_COUNCIL = (221, 919)
ROOT = Path(__file__).resolve().parents[1]

def normalize_name(name):
    return re.sub(r'[\s·・‧･．.]+', '', unicodedata.normalize('NFKC', name)).replace('黄', '黃')

def read_council(pdf, county_codes):
    county = district = None
    rows = defaultdict(list)
    last_row = None
    for page in pdf.pages:
        end = 0
        for table in page.find_tables():
            top = table.bbox[1]
            heading = page.crop((0, end, page.width, top)).extract_text() if end < top else ''
            end = table.bbox[3]
            match = re.search(r'([一-龥]{2}[市縣])第\d+屆議員選舉當選人名單',
                              re.sub(r'\s+', '', heading or '').replace('台', '臺'))
            if match:
                county, district = county_codes[match[1]], None
                last_row = None
            if county is None:  # Introductory and mayor tables
                continue
            for index, row in enumerate(table.extract()):
                if len(row) != 6:
                    raise ValueError('Unexpected council table column count')
                zone, name, gender, date, party, votes = map(lambda x: (x or '').strip(), row)
                if name == '姓名':
                    continue
                if zone:
                    match = re.fullmatch(r'第(\d+)選舉區', re.sub(r'\s+', '', zone))
                    if not match:
                        raise ValueError('Unexpected council district label')
                    district = match[1]
                key = f'{county}-{district}'
                if not name or district is None:
                    raise ValueError(f'Incomplete council row in {key}')
                if index == 0 and not any((gender, date, party, votes)):
                    # Two romanized name cells continue on the next PDF page.
                    if last_row is None or last_row[0] != key:
                        raise ValueError(f'Unpaired PDF name continuation in {key}')
                    last_row[1][0] += name
                    continue
                if not re.fullmatch(r'[\d,]+', votes):
                    raise ValueError(f'Missing vote count in {key}')
                result = [name, int(votes.replace(',', ''))]
                rows[key].append(result)
                last_row = (key, result)
    return {key: Counter((normalize_name(name), votes) for name, votes in values)
            for key, values in rows.items()}

def compare_council(announced, snapshot):
    marked = {}
    for key, item in snapshot['council'].items():
        result = item['result']
        if not result['marked']:
            raise ValueError(f'Missing retained winner markings in {key}')
        marked[key] = Counter((normalize_name(p['name']), p['votes'])
                              for p in result['people'] if p['status'] in {'elected', 'reserved'})
    if set(announced) != set(marked):
        raise ValueError('Council district sets differ')
    exact = matched_format = 0
    for key, official in announced.items():
        observed = marked[key]
        exact += (official & observed).total()
        official_only, observed_only = official - observed, observed - official
        if official_only == observed_only:
            continue
        # The only reviewed exception for this fixed snapshot is extra Roman
        # spelling in the PDF, with the same Chinese name/district/vote count.
        if key == '10009-7' and official_only.total() == observed_only.total() == 1:
            (official_name, official_votes), = official_only
            (observed_name, observed_votes), = observed_only
            if (observed_votes == official_votes and len(observed_name) >= 2
                and re.fullmatch(r'[一-龥]+', observed_name)
                and re.fullmatch(re.escape(observed_name) + r'[A-Za-z]+', official_name)):
                matched_format += 1
                continue
        raise ValueError(f'Unreviewed winner-name or vote discrepancy in {key}')
    actual = (len(announced), exact + matched_format)
    if actual != EXPECTED_COUNCIL:
        raise ValueError(f'Unexpected verification coverage: {actual}')
    return dict(districts=actual[0], matched=actual[1], normalizedExact=exact,
                reviewedNameFormatOnly=matched_format, reservedClassificationVerified=False)

def main():
    import pdfplumber
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('announcement_pdf', type=Path)
    parser.add_argument('--snapshot', type=Path, default=ROOT / 'public/data/cec.json')
    args = parser.parse_args()
    if hashlib.sha256(args.announcement_pdf.read_bytes()).hexdigest() != ANNOUNCEMENT_SHA256:
        raise SystemExit('Unexpected CEC document checksum; re-review the source before comparison.')
    geo = json.loads((ROOT / 'public/maps/tw-counties.geojson').read_text())
    codes = {f['properties']['name'].replace('台', '臺'): f['properties']['id'] for f in geo['features']}
    snapshot = json.loads(args.snapshot.read_text())
    with pdfplumber.open(args.announcement_pdf) as pdf:
        result = compare_council(read_council(pdf, codes), snapshot)
    print(json.dumps(result, sort_keys=True))

if __name__ == '__main__':
    main()
