# How visualizations are built

> **Status:** built for arrays, strings and trees. Code that uses other structures can be stepped through, but isn't drawn yet. The separate call tree and the other views below are still the design, and some field names in the app differ from these examples. For now, recursion is shown on the tree itself: which nodes have a call waiting, and what each finished call returned.

Retrace lets you step through your own failing code and see what it does to a tree, graph, grid, list or array. Recursive tree and graph traversal matters most, because that is where reading code alone falls short.

![Prototype: a recursive BST check, with the tree, the calls so far, the call stack and the step where the code goes wrong](images/visualization-prototype.png)

## The rule: the model never draws

The trace supplies every position and value. The model only chooses what to show and explains it.

```mermaid
flowchart LR
    Code["Your code<br/>and a test"] --> Record["1. Record<br/>Python tracer"]
    Record --> Plan["2. Plan<br/>Claude fills in a form"]
    Plan --> Check["3. Check<br/>plain code"]
    Record --> Check
    Check --> Draw["4. Draw<br/>React views"]
    Check -. "invalid: try once more" .-> Plan
```

### 1. Record

A tracer built on `sys.settrace` runs the code in a sandbox and saves a step each time a line finishes, a function is called or a function returns. Each step holds everything needed to draw it, so moving backwards is as easy as moving forwards.

```json
{
  "event": "line",
  "line": 9,
  "taken": null,
  "stack": [
    { "frame": 1, "fn": "maxDepth", "line": 9, "locals": { "root": { "t": "ref", "v": "TreeNode#1" } } }
  ],
  "heap": {
    "TreeNode#1": { "val": 3, "left": { "t": "ref", "v": "TreeNode#2" }, "right": null }
  }
}
```

- **`stack`** has every active call, oldest first. Each call has its own `frame` number, so recursive calls to one function stay separate.
- **`heap`** holds objects such as tree nodes, and variables point to them by ID. This is how shared nodes and cycles are recorded.
- **`taken`** says whether an `if`, `while` or `for` condition held.
- **The call tree** is built from the same events: each call records its parent, arguments, start, end and return value.

The tracer keeps every object it has seen, so a linked list doesn't vanish when `head` moves. A step limit ends infinite loops, and an exception becomes the last step.

### 2. Plan

Claude gets the code, the variable names and types, and a short version of the trace that lists only what changed. It returns this form:

```json
{
  "structure": {
    "view": "tree",
    "source": "root",
    "current": ["node"],
    "visited": null,
    "frontier": null,
    "window": []
  },
  "line_notes": [
    { "line": 7, "note": "Checks for an empty node.", "if_true": "There is no node here.", "if_false": "{node} is a real node." },
    { "line": 9, "note": "The left side is {left} deep.", "if_true": null, "if_false": null }
  ],
  "key_steps": [{ "step": 12, "note": "The first base case: an empty child returns 0." }],
  "bug_step": null
}
```

- **`structure`** says what to draw and which variables mark the current position, visited items, waiting items and window edges.
- **`line_notes`** are templates. Code fills in `{left}` with the recorded value each time the line runs.
- **`key_steps`** are 3 to 6 notes about specific moments, including the one where the code first goes wrong.

Templates mean every step has an explanation, while the amount the model writes depends on the length of the code rather than the length of the trace.

### 3. Check

Plain code rejects a plan when:

- it names a variable that isn't in the trace
- the view can't draw that variable, such as a grid view for a number
- a line that ran has no note
- a template refers to a value that doesn't exist at that step
- a step number is out of range, or `bug_step` disagrees with the test result

A rejected plan goes back to the model once, with the errors. If it fails again, the app shows the call tree, call stack and variables without a structure.

### 4. Draw

| View | Used for |
| --- | --- |
| `tree` | Recursive and level-order traversal |
| `graph` | Traversal of linked nodes or an adjacency dict |
| `grid` | Islands, 2D dynamic programming |
| `linked_list` | Reversal, fast and slow pointers |
| `array` | Two pointers, sliding window, binary search |
| `none` | Recursion with no structure to draw |

Recursive code also gets a **call tree**, drawn from the trace without the model. Both pictures use the same colours: here now, waiting on the stack, finished, and where it goes wrong. Nodes keep the same position at every step.

## What the prototype showed

Ten problems, two runs each, with Claude Sonnet:

| Check | Result |
| --- | --- |
| Usable plan | 20 of 20 runs |
| Same view in both runs | 10 of 10 problems |
| Planted bug found and explained | 8 of 8 runs, across 4 bugs |
| Broken note templates | 1 line in 1 run, caught by the check |
| Steps drawn without an error | 574 of 574 |
| Time to plan | 6 to 12 seconds |

The problems were Validate BST, Diameter of Binary Tree, Level Order Traversal, Course Schedule, Clone Graph, Number of Islands, Subsets, Reverse Linked List, Longest Substring and Climbing Stairs. The inputs were small and the problems are well known, so unusual code may do worse.

## Alternatives considered

- **The model writes the animation code.** More flexible, but slower, different every time, hard to test, and able to show something that never happened.
- **The model simulates the code.** It can get values wrong, and buggy code is exactly where that matters.
- **A note for every step.** Works for short traces, but the cost grows with every step.

## Still to solve

- **Large call trees are hard to read.** Number of Islands makes 24 calls on a 3×3 grid. Calls that return immediately should collapse into dots.
- **The call stack repeats shared variables.** Each should appear once.
- **Traces get large.** Every step stores the full state. Storing only changes would help if size becomes a problem.

## Prior work

- **[ALGOGEN](https://arxiv.org/abs/2605.12159)** (Liao et al., 2026) is the main influence. It separates running an algorithm from drawing it: a model writes a tracker that outputs a structured trace, and a deterministic renderer draws it. The authors report 99.8% success on 200 LeetCode tasks, against 82.5% for end-to-end generation. Those figures compare valid traces with rendered videos, so they aren't a like-for-like measure. Retrace uses the idea, not the code, and differs in one way: it traces the student's own code, so the model writes no code at all.
- **[Python Tutor](https://pythontutor.com/)** records a similar trace, with a call stack and objects that point to each other.
- **[A Meta-Study of Algorithm Visualization Effectiveness](https://www.academia.edu/15636659/A_Meta_Study_of_Algorithm_Visualization_Effectiveness)** (Hundhausen, Douglas and Stasko, 2002) reviewed 24 studies and found that what students do with a visualization matters more than what it shows. Asking "what happens next?" before a step is a natural next feature.
