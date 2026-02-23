#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, asdict
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
OUT_ROOT = PROJECT_ROOT / 'assets' / 'eg-local' / 'source-crawl'
REPORT_PATH = PROJECT_ROOT / 'assets' / 'eg-source-crawl-report.json'
URL_MAP_PATH = PROJECT_ROOT / 'assets' / 'eg-source-url-map.json'
PAGES = [
    'https://www.engineeringgood.org/',
    'https://www.engineeringgood.org/about-us/',
    'https://www.engineeringgood.org/assistive-technology/',
    'https://www.engineeringgood.org/digital-inclusion/',
    'https://www.engineeringgood.org/contact/',
    'https://www.engineeringgood.org/category/stories/',
]
UA = (
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) '
    'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
)
CTX = ssl._create_unverified_context()
UPLOAD_RE = re.compile(r'https://www\.engineeringgood\.org/wp-content/uploads[^"\' )>]+')


@dataclass
class AssetResult:
    url: str
    file: str | None
    status: str
    http_code: int | None
    source_page: str | None
    note: str | None


def log(msg: str) -> None:
    print(msg, flush=True)


def fetch(url: str, timeout: int = 30) -> bytes:
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:  # noqa: S310
        return resp.read()


def fetch_with_status(url: str, timeout: int = 30):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    return urllib.request.urlopen(req, timeout=timeout, context=CTX)  # noqa: S310


def parse_assets_from_html(html: str) -> set[str]:
    return set(UPLOAD_RE.findall(html))


def local_path_for_asset(url: str) -> Path:
    parsed = urllib.parse.urlparse(url)
    rel = parsed.path.lstrip('/')
    target = OUT_ROOT / rel
    return target


def dedupe_if_needed(path_obj: Path) -> Path:
    if not path_obj.exists():
        return path_obj
    stem = path_obj.stem
    suffix = path_obj.suffix
    i = 1
    while True:
        candidate = path_obj.with_name(f'{stem}-{i}{suffix}')
        if not candidate.exists():
            return candidate
        i += 1


def main() -> int:
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    page_asset_sources: dict[str, list[str]] = {}
    asset_to_page: dict[str, str] = {}

    # Crawl source pages and extract asset URLs
    for page_url in PAGES:
        log(f'[page] {page_url}')
        try:
            data = fetch(page_url, timeout=35)
            html = data.decode('utf-8', errors='ignore')
            assets = sorted(parse_assets_from_html(html))
            page_asset_sources[page_url] = assets
            for a in assets:
                asset_to_page.setdefault(a, page_url)
            log(f'  -> found {len(assets)} asset URLs')
        except urllib.error.HTTPError as e:
            log(f'  -> HTTP {e.code}')
            page_asset_sources[page_url] = []
        except Exception as e:  # noqa: BLE001
            log(f'  -> error: {e}')
            page_asset_sources[page_url] = []
        time.sleep(0.15)

    all_assets = sorted(asset_to_page.keys())
    log(f'\nUnique assets discovered: {len(all_assets)}')

    results: list[AssetResult] = []
    url_map: dict[str, str] = {}

    for idx, asset_url in enumerate(all_assets, 1):
        src_page = asset_to_page.get(asset_url)
        target = local_path_for_asset(asset_url)
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and target.stat().st_size > 0:
            rel = target.relative_to(PROJECT_ROOT).as_posix()
            results.append(AssetResult(asset_url, rel, 'exists', 200, src_page, None))
            url_map[asset_url] = rel
            log(f'[{idx}/{len(all_assets)}] exists {rel}')
            continue

        log(f'[{idx}/{len(all_assets)}] download {asset_url}')
        try:
            with fetch_with_status(asset_url, timeout=35) as resp:
                code = getattr(resp, 'status', None) or resp.getcode()
                data = resp.read()
                if code != 200:
                    results.append(AssetResult(asset_url, None, 'failed', int(code), src_page, f'status {code}'))
                    log(f'  -> failed HTTP {code}')
                    continue
                if not data:
                    results.append(AssetResult(asset_url, None, 'failed', int(code), src_page, 'empty response'))
                    log('  -> failed empty response')
                    continue
                final_target = target if not target.exists() else dedupe_if_needed(target)
                final_target.write_bytes(data)
                rel = final_target.relative_to(PROJECT_ROOT).as_posix()
                results.append(AssetResult(asset_url, rel, 'downloaded', int(code), src_page, None))
                url_map[asset_url] = rel
                log(f'  -> saved {rel}')
        except urllib.error.HTTPError as e:
            results.append(AssetResult(asset_url, None, 'failed', int(e.code), src_page, str(e)))
            log(f'  -> HTTP {e.code}')
        except Exception as e:  # noqa: BLE001
            results.append(AssetResult(asset_url, None, 'failed', None, src_page, str(e)))
            log(f'  -> error: {e}')
        time.sleep(0.08)

    REPORT_PATH.write_text(json.dumps([asdict(r) for r in results], indent=2) + '\n', encoding='utf-8')
    URL_MAP_PATH.write_text(json.dumps(url_map, indent=2) + '\n', encoding='utf-8')

    downloaded = sum(1 for r in results if r.status in {'downloaded', 'exists'})
    failed = len(results) - downloaded
    log(f'\nDone. Assets ok: {downloaded}, failed: {failed}')
    log(f'Report: {REPORT_PATH}')
    log(f'URL map: {URL_MAP_PATH}')

    return 0 if downloaded else 2


if __name__ == '__main__':
    raise SystemExit(main())
