import inspect
from collections import deque
from collections.abc import Callable

LINKS = ("left", "right")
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


def is_node(value: object) -> bool:
    return type(value).__name__ == "TreeNode"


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


def describe_nodes() -> dict[str, dict]:
    """Every node seen so far, including ones no variable points to any more."""
    nodes = {}
    waiting = deque(known_nodes.values())
    while waiting and len(nodes) < MAX_NODES:
        node = waiting.popleft()
        name = label(node)
        if name in nodes:
            continue
        links = {link: getattr(node, link, None) for link in LINKS}
        children = [child for child in links.values() if is_node(child)]
        nodes[name] = {
            "value": repr(getattr(node, "val", None)),
            "links": {
                link: label(child) if is_node(child) else None
                for link, child in links.items()
            },
        }
        waiting.extend(children)
    return nodes


def build_tree(values: list, node_class: type) -> object | None:
    """Build a tree from LeetCode's level-order list, where None is a missing child."""
    if not values or values[0] is None:
        return None
    root = node_class(values[0])
    parents = deque([root])
    remaining = iter(values[1:])
    while parents:
        parent = parents.popleft()
        for link in LINKS:
            value = next(remaining, None)
            if value is not None:
                child = node_class(value)
                setattr(parent, link, child)
                parents.append(child)
    return root


def find_node(root: object | None, value: object) -> object | None:
    if root is None or root.val == value:
        return root
    return find_node(root.left, value) or find_node(root.right, value)


def convert_arguments(function: Callable, arguments: list, node_class: type) -> list:
    """Turn the arguments a function declares as tree nodes into real ones."""
    converted = []
    root = None
    parameters = inspect.signature(function).parameters.values()
    for parameter, argument in zip(parameters, arguments, strict=False):
        if "TreeNode" in str(parameter.annotation):
            if isinstance(argument, list):
                argument = build_tree(argument, node_class)
                root = root or argument
            elif argument is not None:
                # Some problems name a node in the tree by its value, such as p = 5.
                argument = find_node(root, argument)
        converted.append(argument)
    return converted + arguments[len(converted) :]


def list_values(root: object) -> list:
    """Write a tree back as a level-order list."""
    if not is_node(root):
        raise TypeError(f"{type(root).__name__} can't be shown as output")
    values = []
    waiting = deque([root])
    while waiting:
        node = waiting.popleft()
        values.append(node.val if node else None)
        if node:
            waiting.extend([node.left, node.right])
    while values[-1] is None:
        values.pop()
    return values
