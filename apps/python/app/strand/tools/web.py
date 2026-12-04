import httpx
import trafilatura
from ddgs import DDGS
from strands import tool

_FETCH_TIMEOUT = 8.0
_MAX_EXTRACT_CHARS = 1500


def _fetch_extract(url: str) -> str | None:
    try:
        resp = httpx.get(url, timeout=_FETCH_TIMEOUT, follow_redirects=True)
        resp.raise_for_status()
    except httpx.HTTPError:
        return None
    return trafilatura.extract(resp.text)


def search_web(query: str, max_results: int = 3) -> list[dict]:
    try:
        hits = DDGS().text(query, max_results=max_results)
    except Exception:
        return []

    results = []
    for hit in hits:
        url = hit.get("href") or hit.get("url")
        if not url:
            continue
        extract = _fetch_extract(url) or hit.get("body") or hit.get("description") or ""
        results.append(
            {
                "title": hit.get("title") or url,
                "url": url,
                "extract": extract[:_MAX_EXTRACT_CHARS].strip(),
            }
        )
    return results


@tool
def web_search(query: str) -> str:
    """Recherche web (DuckDuckGo) renvoyant des extraits sourcés. À n'utiliser que si l'information
    n'est pas déjà couverte hors ligne."""
    results = search_web(query)
    if not results:
        return (
            "Aucun résultat exploitable (pas de connexion ou rien trouvé). "
            "En cas d'urgence, appuie-toi sur les gestes de base et appelle les secours."
        )
    blocks = [
        f"[{r['title']}]({r['url']})\n{r['extract'] or '(contenu non extrait)'}" for r in results
    ]
    return "\n\n".join(blocks)
