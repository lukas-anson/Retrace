from collections import deque

TREE_LINKS = ("left", "right")
LINKS = (*TREE_LINKS, "next")
MAX_NODES = 100

# One container runs one attempt, so these can be shared by the whole process.
# Keeping the nodes themselves also stops Python from reusing their IDs.
known_nodes = {}
labels = {}


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


NODE_CLASSES = {"TreeNode": TreeNode, "ListNode": ListNode, "Node": Node}


def is_node(value: object) -> bool:
    return type(value).__name__ in NODE_CLASSES


def label(node: object) -> str:
    """Name a node by its value, such as "node 2", or "node 2 #2" if that's taken."""
    if id(node) not in labels:
        base = f"node {getattr(node, 'val', '?')}"
        name = base
        count = 1
        while name in labels.values():
            count += 1
            name = f"{base} #{count}"
        known_nodes[id(node)] = node
        labels[id(node)] = name
    return labels[id(node)]


def read_links(node: object) -> dict[str, object]:
    links = {link: getattr(node, link) for link in LINKS if hasattr(node, link)}
    neighbors = getattr(node, "neighbors", None)
    if isinstance(neighbors, list):
        for index, neighbor in enumerate(neighbors):
            links[f"neighbors[{index}]"] = neighbor
    return links


def describe_nodes() -> dict[str, dict]:
    """Every node seen so far, including ones no variable points to any more."""
    nodes = {}
    waiting = deque(known_nodes.values())
    while waiting and len(nodes) < MAX_NODES:
        node = waiting.popleft()
        name = label(node)
        if name in nodes:
            continue
        links = read_links(node)
        nodes[name] = {
            "value": repr(getattr(node, "val", None)),
            "links": {
                link: label(child) if is_node(child) else None
                for link, child in links.items()
            },
        }
        waiting.extend(child for child in links.values() if is_node(child))
    return nodes
