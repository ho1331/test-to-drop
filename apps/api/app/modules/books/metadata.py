import json
import ipaddress
import re
import socket
from dataclasses import dataclass
from urllib.parse import parse_qsl, urlencode, urljoin, urlparse, urlunparse

import httpx
from bs4 import BeautifulSoup

TRACKING_QUERY_PREFIXES = ("utm_", "gclid", "gbraid", "gad_", "fbclid", "mc_", "yclid")
BROWSER_USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)
METADATA_REQUEST_HEADERS = {
    "user-agent": BROWSER_USER_AGENT,
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "accept-language": "en-US,en;q=0.9,uk;q=0.8",
}


@dataclass(frozen=True)
class BookMetadata:
    title: str | None = None
    author: str | None = None
    image_url: str | None = None
    description: str | None = None
    source_link: str | None = None


class MetadataFetchError(Exception):
    def __init__(self, message: str, *, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


def canonicalize_book_url(url: str) -> str:
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return url.strip()
    filtered = [
        (key, value)
        for key, value in parse_qsl(parsed.query, keep_blank_values=True)
        if not key.lower().startswith(TRACKING_QUERY_PREFIXES)
    ]
    return urlunparse(parsed._replace(query=urlencode(filtered, doseq=True), fragment=""))


def title_from_url_slug(url: str) -> str | None:
    path = urlparse(url).path.strip("/")
    if not path:
        return None
    slug = path.split("/")[-1]
    if not slug or len(slug) < 3 or slug.isdigit():
        return None
    words = [word for word in re.split(r"[-_]+", slug) if word]
    if len(words) < 2:
        return None
    return " ".join(word.capitalize() for word in words)


def fetch_error_message(error: MetadataFetchError) -> str:
    if error.status_code == 429:
        return "This site blocked automated access. We filled the title from the URL — add author and cover manually."
    if error.status_code == 403:
        return "This site denied access to automated readers. Try manual entry or a shorter link."
    if error.status_code == 404:
        return "Page not found. Check the link and try again."
    return "Could not fetch link metadata. Try manual entry or a shorter link."


def _is_public_ip(value: str) -> bool:
    ip = ipaddress.ip_address(value)
    return not (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def is_safe_metadata_url(url: str, resolver=socket.getaddrinfo) -> bool:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        return False
    try:
        return _is_public_ip(parsed.hostname)
    except ValueError:
        try:
            resolved = resolver(parsed.hostname, parsed.port, type=socket.SOCK_STREAM)
        except socket.gaierror:
            return False
        ips = {item[4][0] for item in resolved}
        return bool(ips) and all(_is_public_ip(ip) for ip in ips)


def fetch_metadata_html(
    url: str,
    *,
    client: httpx.Client | None = None,
    timeout_seconds: float = 5.0,
    max_bytes: int = 1_000_000,
    max_redirects: int = 3,
) -> str:
    current_url = canonicalize_book_url(url)
    owns_client = client is None
    client = client or httpx.Client(timeout=timeout_seconds, follow_redirects=False)
    try:
        for _ in range(max_redirects + 1):
            if not is_safe_metadata_url(current_url):
                raise MetadataFetchError("Unsupported metadata URL")
            with client.stream(
                "GET",
                current_url,
                headers=METADATA_REQUEST_HEADERS,
            ) as response:
                if response.is_redirect:
                    location = response.headers.get("Location")
                    if not location:
                        raise MetadataFetchError("Redirect missing location")
                    current_url = urljoin(current_url, location)
                    continue
                if response.status_code >= 400:
                    raise MetadataFetchError(
                        f"Metadata request failed with status {response.status_code}",
                        status_code=response.status_code,
                    )
                content_length = response.headers.get("Content-Length")
                if content_length and int(content_length) > max_bytes:
                    raise MetadataFetchError("Metadata response is too large")
                content = bytearray()
                for chunk in response.iter_bytes():
                    content.extend(chunk)
                    if len(content) > max_bytes:
                        raise MetadataFetchError("Metadata response is too large")
                return bytes(content).decode(response.encoding or "utf-8", errors="ignore")
        raise MetadataFetchError("Too many redirects")
    except MetadataFetchError:
        raise
    except (httpx.HTTPError, ValueError) as exc:
        raise MetadataFetchError("Could not fetch link metadata") from exc
    finally:
        if owns_client:
            client.close()


def _meta(soup: BeautifulSoup, *names: str) -> str | None:
    for name in names:
        tag = soup.find("meta", attrs={"property": name}) or soup.find("meta", attrs={"name": name})
        if tag and tag.get("content"):
            return str(tag["content"]).strip()
    return None


def _json_ld_nodes(soup: BeautifulSoup) -> list[dict]:
    nodes: list[dict] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            data = json.loads(script.string or "{}")
        except json.JSONDecodeError:
            continue
        if isinstance(data, list):
            nodes.extend(item for item in data if isinstance(item, dict))
        elif isinstance(data, dict):
            nodes.append(data)
            graph = data.get("@graph")
            if isinstance(graph, list):
                nodes.extend(item for item in graph if isinstance(item, dict))
    return nodes


def _json_ld_author(soup: BeautifulSoup) -> str | None:
    for node in _json_ld_nodes(soup):
        author = node.get("author")
        if isinstance(author, str):
            return author
        if isinstance(author, dict) and author.get("name"):
            return str(author["name"])
        if isinstance(author, list) and author:
            first = author[0]
            if isinstance(first, dict) and first.get("name"):
                return str(first["name"])
            if isinstance(first, str):
                return first
    return None


def _json_ld_image(soup: BeautifulSoup) -> str | None:
    for node in _json_ld_nodes(soup):
        node_type = str(node.get("@type", "")).lower()
        if node_type and node_type not in {"book", "product", "individualproduct"}:
            continue
        image = node.get("image")
        if isinstance(image, str):
            return image
        if isinstance(image, dict) and image.get("url"):
            return str(image["url"])
        if isinstance(image, list) and image:
            first = image[0]
            if isinstance(first, str):
                return first
            if isinstance(first, dict) and first.get("url"):
                return str(first["url"])
    return None


def _meta_image(soup: BeautifulSoup) -> str | None:
    return _meta(
        soup,
        "og:image:secure_url",
        "og:image",
        "twitter:image",
        "twitter:image:src",
        "image",
    )


def _link_image_src(soup: BeautifulSoup, source_link: str) -> str | None:
    for tag in soup.find_all("link", rel=True):
        rel = " ".join(tag.get("rel", [])).lower()
        if "image_src" in rel and tag.get("href"):
            return urljoin(source_link, str(tag["href"]))
    return None


def _img_attr(tag, *names: str) -> str | None:
    for name in names:
        value = tag.get(name)
        if value:
            if name == "srcset":
                first = str(value).split(",")[0].strip().split(" ")[0]
                return first or None
            return str(value).strip()
    return None


def _image_score(tag, src: str) -> int:
    haystack = " ".join(
        filter(
            None,
            [
                src,
                str(tag.get("class", "")),
                str(tag.get("id", "")),
                str(tag.get("alt", "")),
                str(tag.get("itemprop", "")),
            ],
        )
    ).lower()
    score = 0
    if tag.get("itemprop") == "image":
        score += 8
    if any(token in haystack for token in ("book", "cover", "product", "catalog", "books_img")):
        score += 6
    if any(token in haystack for token in ("logo", "icon", "sprite", "banner", "avatar", "pixel", "tracking", "payment")):
        score -= 8
    try:
        width = int(str(tag.get("width", "0")))
        height = int(str(tag.get("height", "0")))
        if width >= 120 and height >= 120:
            score += 4
        if width > 0 and height > 0 and width < 40 and height < 40:
            score -= 4
    except ValueError:
        pass
    if src.lower().endswith((".svg", ".gif")):
        score -= 3
    return score


def _dom_images(soup: BeautifulSoup, source_link: str) -> str | None:
    best_src: str | None = None
    best_score = -999
    for tag in soup.find_all("img"):
        src = _img_attr(tag, "src", "data-src", "data-lazy-src", "data-original", "data-srcset", "srcset")
        if not src or src.startswith("data:"):
            continue
        absolute = urljoin(source_link, src)
        score = _image_score(tag, absolute)
        if score > best_score:
            best_score = score
            best_src = absolute
    for tag in soup.find_all("source", srcset=True):
        src = _img_attr(tag, "srcset")
        if not src:
            continue
        absolute = urljoin(source_link, src)
        score = _image_score(tag, absolute) + 2
        if score > best_score:
            best_score = score
            best_src = absolute
    return best_src


def _extract_image(soup: BeautifulSoup, source_link: str) -> str | None:
    for candidate in (
        _meta_image(soup),
        _json_ld_image(soup),
        _link_image_src(soup, source_link),
        _dom_images(soup, source_link),
    ):
        if candidate:
            return urljoin(source_link, candidate)
    return None


EDITION_NOISE = {
    "hardback",
    "paperback",
    "edition",
    "minalima",
    "illustrated",
    "box",
    "set",
    "volume",
    "vol",
    "series",
    "special",
    "deluxe",
    "limited",
    "anniversary",
    "hardcover",
}


def open_library_query(title: str) -> str:
    words = re.split(r"\s+", title.strip())
    filtered = [word for word in words if word.lower() not in EDITION_NOISE]
    short = " ".join(filtered[:7]).strip()
    return short or title.strip()


def enrich_from_open_library(title: str) -> BookMetadata | None:
    query = open_library_query(title)
    if len(query) < 3:
        return None
    try:
        with httpx.Client(timeout=5.0, headers=METADATA_REQUEST_HEADERS) as client:
            response = client.get(
                "https://openlibrary.org/search.json",
                params={"q": query, "limit": 1, "fields": "title,author_name,cover_i"},
            )
            response.raise_for_status()
            payload = response.json()
    except httpx.HTTPError:
        return None
    docs = payload.get("docs") or []
    if not docs:
        return None
    doc = docs[0]
    cover_id = doc.get("cover_i")
    image_url = f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg" if cover_id else None
    authors = doc.get("author_name") or []
    return BookMetadata(
        title=doc.get("title") or query,
        author=authors[0] if authors else None,
        image_url=image_url,
        source_link=None,
    )


def merge_metadata(primary: BookMetadata, fallback: BookMetadata | None) -> BookMetadata:
    if fallback is None:
        return primary
    return BookMetadata(
        title=primary.title or fallback.title,
        author=primary.author or fallback.author,
        image_url=primary.image_url or fallback.image_url,
        description=primary.description or fallback.description,
        source_link=primary.source_link or fallback.source_link,
    )


def _heading_title(soup: BeautifulSoup) -> str | None:
    for selector in ("h1", "h2"):
        for tag in soup.find_all(selector):
            text = tag.get_text(" ", strip=True)
            if text and len(text) >= 3:
                return text
    return None


def _label_author(soup: BeautifulSoup) -> str | None:
    patterns = (
        re.compile(r"^\s*автор\s*:\s*(.+)$", re.IGNORECASE),
        re.compile(r"^\s*author\s*:\s*(.+)$", re.IGNORECASE),
    )
    for node in soup.find_all(string=True):
        text = str(node).strip()
        if not text:
            continue
        for pattern in patterns:
            match = pattern.match(text)
            if match:
                return match.group(1).strip()
    return None


def _product_image(soup: BeautifulSoup, source_link: str) -> str | None:
    return _dom_images(soup, source_link)


def extract_book_metadata(html: str, source_link: str) -> BookMetadata:
    soup = BeautifulSoup(html, "html.parser")
    title = (
        _meta(soup, "og:title", "twitter:title")
        or _heading_title(soup)
        or (soup.title.string.strip() if soup.title and soup.title.string else None)
    )
    image = _extract_image(soup, source_link)
    description = _meta(soup, "description", "og:description", "twitter:description")
    author = _meta(soup, "book:author", "author") or _json_ld_author(soup) or _label_author(soup)
    metadata = BookMetadata(title=title, author=author, image_url=image, description=description, source_link=source_link)
    if title and (not metadata.image_url or not metadata.author):
        metadata = merge_metadata(metadata, enrich_from_open_library(title))
    return metadata
