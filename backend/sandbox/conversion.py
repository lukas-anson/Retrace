"""Turn LeetCode's plain lists into the nodes a function expects, and back again."""

import inspect
import re
from collections import deque
from collections.abc import Callable

from nodes import TREE_LINKS, is_node

NodeClasses = dict[str, type]


def build_tree(values: list, node_class: type) -> object | None:
    """Build a tree from a level-order list, where None is a missing child."""
    if not values or values[0] is None:
        return None
    root = node_class(values[0])
    parents = deque([root])
    remaining = iter(values[1:])
    while parents:
        parent = parents.popleft()
        for link in TREE_LINKS:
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


def build_linked_list(values: list, node_class: type) -> object | None:
    head = None
    for value in reversed(values):
        node = node_class(value)
        node.next = head
        head = node
    return head


def build_graph(adjacency: list[list[int]], node_class: type) -> object | None:
    """Build a graph where row 0 lists the neighbors of node 1, and so on."""
    nodes = [node_class(value) for value in range(1, len(adjacency) + 1)]
    for node, neighbors in zip(nodes, adjacency, strict=True):
        node.neighbors = [nodes[value - 1] for value in neighbors]
    return nodes[0] if nodes else None


def add_cycle(head: object | None, position: int) -> None:
    """Link the tail back to a position. Problems give it as an extra input, or -1."""
    if head is None or position < 0:
        return
    target = tail = head
    for _ in range(position):
        target = target.next
    while tail.next:
        tail = tail.next
    tail.next = target


def convert_arguments(
    function: Callable, arguments: list, classes: NodeClasses
) -> list:
    """Turn the arguments a function declares as nodes into real ones."""
    converted = []
    root = None
    parameters = list(inspect.signature(function).parameters.values())
    for parameter, argument in zip(parameters, arguments, strict=False):
        annotation = str(parameter.annotation)
        if "TreeNode" in annotation:
            if isinstance(argument, list):
                argument = build_tree(argument, classes["TreeNode"])
                root = root or argument
            elif argument is not None:
                # Some problems name a node in the tree by its value, such as p = 5.
                argument = find_node(root, argument)
        elif "ListNode" in annotation and isinstance(argument, list):
            node_class = classes["ListNode"]
            if "list[" in annotation.lower():
                argument = [
                    build_linked_list(values, node_class) for values in argument
                ]
            else:
                argument = build_linked_list(argument, node_class)
        elif re.search(r"\bNode\b", annotation) and isinstance(argument, list):
            argument = build_graph(argument, classes["Node"])
        converted.append(argument)

    extra = arguments[len(converted) :]
    is_list_input = parameters and "ListNode" in str(parameters[0].annotation)
    if is_list_input and len(extra) == 1 and isinstance(extra[0], int):
        add_cycle(converted[0], extra[0])
        return converted
    return converted + extra


def list_tree(root: object) -> list:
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


def list_linked_list(head: object) -> list:
    values = []
    seen = set()
    while head:
        if id(head) in seen:
            raise ValueError("The returned linked list has a cycle")
        seen.add(id(head))
        values.append(head.val)
        head = head.next
    return values


def list_graph(start: object) -> list[list]:
    nodes = {id(start): start}
    waiting = deque([start])
    while waiting:
        for neighbor in waiting.popleft().neighbors:
            if id(neighbor) not in nodes:
                nodes[id(neighbor)] = neighbor
                waiting.append(neighbor)
    ordered = sorted(nodes.values(), key=lambda node: node.val)
    return [[neighbor.val for neighbor in node.neighbors] for node in ordered]


def list_values(value: object) -> list:
    """Write nodes back the way LeetCode shows them."""
    if is_node(value):
        if hasattr(value, "left"):
            return list_tree(value)
        if hasattr(value, "next"):
            return list_linked_list(value)
        if hasattr(value, "neighbors"):
            return list_graph(value)
    raise TypeError(f"{type(value).__name__} can't be shown as output")


def read_answer(function: Callable, result: object, arguments: list) -> object:
    """Find what LeetCode would compare when a function returns None."""
    if result is not None:
        return result
    returns = inspect.signature(function).return_annotation
    changes_its_input = returns is None
    if changes_its_input and arguments:
        result = arguments[0]
    returns_nodes = "TreeNode" in str(returns) or "ListNode" in str(returns)
    if result is None and (returns_nodes or changes_its_input):
        return []
    return result
