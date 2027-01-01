import re

METHOD = re.compile(r"\bdef\s+([A-Za-z]\w*)\s*\(\s*self\b")
WORD = re.compile(r"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+")


def find_title(code: str) -> str:
    """Name an attempt after its first public method: isValidBST becomes Is Valid BST."""
    method = METHOD.search(code)
    words = WORD.findall(method.group(1)) if method else []
    return " ".join(word[0].upper() + word[1:] for word in words) or "Untitled attempt"
