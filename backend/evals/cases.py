from dataclasses import dataclass

from app.llm.schemas import Approach, CodeState, MistakeType


@dataclass(frozen=True)
class Case:
    name: str
    code: str
    test_input: str
    expected: str
    actual: str
    mistake_type: MistakeType
    # Recorded steps we accept as the bug, or {None} if there isn't one.
    bug_steps: set[int | None] | None = None
    # How close it is, on the cases where that's clear enough to label.
    approaches: set[Approach] | None = None
    code_states: set[CodeState] | None = None


CASES = [
    Case(
        name="maximum-subarray",
        mistake_type=MistakeType.WRONG_APPROACH,
        approaches={Approach.WRONG},
        test_input="nums=[-2,1,-3,4,-1,2,1,-5,4]",
        expected="6",
        actual="5",
        code="""\
class Solution:
    def maxSubArray(self, nums: List[int]) -> int:

        largest_sum = 0

        for num in nums:
            largest_sum += num

        left, right = 0, len(nums) - 1

        current_sum = largest_sum

        while left < right:
            if nums[left] > nums[right]:
                current_sum -= nums[right]
                right -= 1
            else:
                current_sum -= nums[left]
                left += 1
            largest_sum = max(largest_sum, current_sum)

        return largest_sum
""",
    ),
    Case(
        name="meeting-rooms-ii",
        mistake_type=MistakeType.WRONG_APPROACH,
        test_input="intervals=[(1,5),(2,6),(3,7),(4,8),(5,9)]",
        expected="4",
        actual="5",
        code='''\
"""
Definition of Interval:
class Interval(object):
    def __init__(self, start, end):
        self.start = start
        self.end = end
"""

class Solution:
    def minMeetingRooms(self, intervals: List[Interval]) -> int:

        intervals.sort(key=lambda i: i.start)

        number_of_conflicts = 1


        for i in range(1, len(intervals)):
            i1 = intervals[i-1]
            i2 = intervals[i]

            if i2.start < i1.end:
                number_of_conflicts += 1

        return number_of_conflicts
''',
    ),
    Case(
        name="valid-anagram",
        mistake_type=MistakeType.WRONG_DATA_STRUCTURE,
        bug_steps={3, 4},
        test_input='s="bbcc"\nt="ccbc"',
        expected="false",
        actual="true",
        code="""\
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if (len(s) != len(t)):
            return False

        set_s = set(s)
        set_t = set(t)

        for letter in set_s:
            if letter not in set_t:
                return False
            set_t.remove(letter)
        return True
""",
    ),
    Case(
        name="longest-palindromic-substring",
        mistake_type=MistakeType.OFF_BY_ONE,
        bug_steps={72},
        test_input='s="ababd"',
        expected='"aba"',
        actual='"abab"',
        code="""\
class Solution:
    def longestPalindrome(self, s: str) -> str:

        longest_length = 0
        longest_start_index = 0

        for index in range(len(s)):
            left = index
            right = index

            # odd
            while (left >= 0 and right < len(s) and s[left] == s[right]):
                if (right - left + 1) > longest_length:
                    longest_length = right-left+1
                    longest_start_index = left
                left -= 1
                right += 1

            # even
            left = index
            right = index + 1
            while (left >= 0 and right < len(s) and s[left] == s[right]):
                if (right - left + 1) > longest_length:
                    longest_length = right-left+1
                    longest_start_index = left
                left -= 1
                right += 1

        return s[longest_start_index: longest_start_index + longest_length + 1]
""",
    ),
    Case(
        name="insert-interval",
        mistake_type=MistakeType.OFF_BY_ONE,
        bug_steps={19, 20},
        test_input="intervals=[[1,2],[3,5],[6,7],[8,10],[12,16]]\nnewInterval=[4,8]",
        expected="[[1,2],[3,10],[12,16]]",
        actual="[[1,2],[3,8],[8,10],[12,16]]",
        code="""\
class Solution:
    def insert(self, intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:

        intervals.append(newInterval)

        intervals.sort(key=lambda i: i[0])

        answer_list = [intervals[0]]

        for start, end in intervals[1:]:
            last_stop = answer_list[-1][1]

            if start < last_stop:
                answer_list[-1][1] = max(last_stop, end)

            else:
                answer_list.append([start, end])

        return answer_list
""",
    ),
    Case(
        name="house-robber-ii",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        bug_steps={3},
        test_input="nums=[1]",
        expected="1",
        actual="0",
        code="""\
class Solution:
    def rob(self, nums: List[int]) -> int:

        def best_rob(nums):
            cache = [-1] * len(nums)

            def dfs(i):

                if i < 0:
                    return 0

                if cache[i] != -1:
                    return cache[i]

                cache[i] = max(dfs(i-1), nums[i] + dfs(i-2))
                return cache[i]

            return dfs(len(nums) - 1)

        return max(best_rob(nums[1:]), best_rob(nums[:-1]))
""",
    ),
    Case(
        name="rotting-oranges",
        mistake_type=MistakeType.STATE_UPDATE,
        bug_steps={50, 51, 55},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="grid=[[1,1,0],[0,1,1],[0,1,2]]",
        expected="4",
        actual="-1",
        code="""\
from collections import deque

class Solution:
    def orangesRotting(self, grid: List[List[int]]) -> int:

        q = deque()
        fresh = 0
        time = 0

        for r in range(len(grid)):
            for c in range(len(grid[0])):
                if grid[r][c] == 1:
                    fresh += 1
                if grid[r][c] == 2:
                    q.append((r, c))

        directions = [[0, 1], [0, -1], [1, 0], [-1, 0]]

        while q and fresh > 0:
            for _ in range(len(q)):
                row, col = q.popleft()

                for r_d, c_d in directions:
                    row += r_d
                    col += c_d

                    if (row in range(len(grid)) and col in range(len(grid[0])) and grid[row][col] == 1):
                        grid[row][col] = 2
                        q.append((row, col))
                        fresh -= 1
            time += 1




        return time if fresh == 0 else -1
""",
    ),
    Case(
        name="reverse-linked-list",
        mistake_type=MistakeType.STATE_UPDATE,
        bug_steps={8},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="head=[0,1,2,3]",
        expected="[3,2,1,0]",
        actual="[0]",
        code="""\
# Definition for singly-linked list.
# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next

class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev = None
        curr = head

        # [0,1,2,3]

        while curr:
            temp = curr.next
            curr.next = prev
            prev = curr
            curr = curr.next
        return prev
""",
    ),
    Case(
        name="container-with-most-water",
        mistake_type=MistakeType.TOO_SLOW,
        test_input="height=[534,10000,7975,3430,8662,...] (about 100,000 values)",
        expected="999970000",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def maxArea(self, heights: List[int]) -> int:

        max_volume = 0

        for i in range(len(heights)):
            for j in range(i + 1, len(heights)):
                if max_volume < min(heights[i], heights[j]) * (j - i):
                    max_volume = min(heights[i], heights[j]) * (j - i)

        return max_volume
""",
    ),
    Case(
        name="number-of-islands-correct",
        mistake_type=MistakeType.NONE,
        bug_steps={None},
        approaches={Approach.RIGHT},
        code_states={CodeState.CORRECT},
        test_input=(
            'grid=[["0","1","1","1","0"],["0","1","0","1","0"],'
            '["1","1","0","0","0"],["0","0","0","0","0"]]'
        ),
        expected="1",
        actual="1",
        code="""\
class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:

        island_count = 0

        def dfs(i,j):
            if grid[i][j] == "0":
                return

            grid[i][j] = "0"

            # right
            if len(grid) > i + 1:
                dfs(i+1, j)

            # left
            if j > 0:
                dfs(i, j - 1)

            # down
            if len(grid[i]) > j + 1:
                dfs(i, j+1)

            # up
            if i > 0:
                dfs(i - 1, j)


        for i in range(len(grid)):
            for j in range(len(grid[i])):
                if grid[i][j] == "1":
                    print(i,j)
                    island_count += 1
                    dfs(i,j)

        return island_count
""",
    ),
    Case(
        name="jump-game",
        mistake_type=MistakeType.WRONG_APPROACH,
        bug_steps={5},
        test_input="nums=[2,5,0,0]",
        expected="true",
        actual="false",
        code="""\
class Solution:
    def canJump(self, nums: List[int]) -> bool:

        index = 0

        while index < len(nums) - 1:
            if nums[index] == 0:
                return False
            else:
                index += nums[index]

        return True
""",
    ),
    Case(
        name="number-of-connected-components",
        mistake_type=MistakeType.WRONG_APPROACH,
        approaches={Approach.WRONG},
        test_input="n=5\nedges=[[0,1],[1,2],[0,2],[3,4]]",
        expected="2",
        actual="3",
        code="""\
class Solution:
    def countComponents(self, n: int, edges: List[List[int]]) -> int:

        start_set = set()
        end_set = set()
        counter = 0

        for i,j in edges:
            start_set.add(i)
            end_set.add(j)


        for item in edges:
            if item[1] not in start_set:
                counter += 1

        return counter
""",
    ),
    Case(
        name="longest-consecutive-sequence",
        mistake_type=MistakeType.WRONG_APPROACH,
        test_input="nums=[100,4,200,1,3,2]",
        expected="4",
        actual="3",
        code="""\
class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:

        if len(nums) == 0:
            return 0
        nums_set = list(set(nums))
        longest = 0
        max_longest = 0

        for index in range(1, len(nums_set)):
            if abs(nums_set[index] - nums_set[index - 1]) == 1:
                longest += 1
            else:
                longest = 0
            if longest > max_longest:
                max_longest = longest
        return max_longest + 1
""",
    ),
    Case(
        name="two-sum-sorted",
        mistake_type=MistakeType.WRONG_DATA_STRUCTURE,
        bug_steps={2},
        test_input="nums=[3,2,3]\ntarget=6",
        expected="[0,2]",
        actual="[1,2]",
        code="""\
class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:

        nums = sorted(nums)
        left_pointer = 0
        right_pointer = len(nums) - 1

        two_sum = nums[left_pointer] + nums[right_pointer]

        while (two_sum != target):
            if (two_sum < target):
                left_pointer += 1
            else:
                right_pointer -=1

            two_sum = nums[left_pointer] + nums[right_pointer]
        return [left_pointer, right_pointer]
""",
    ),
    Case(
        name="two-sum-unsorted",
        mistake_type=MistakeType.WRONG_APPROACH,
        test_input="nums=[-1,-2,-3,-4,-5]\ntarget=-8",
        expected="[2,4]",
        actual="IndexError: list index out of range",
        code="""\
class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        left_pointer = 0
        right_pointer = len(nums) - 1

        two_sum = nums[left_pointer] + nums[right_pointer]

        while (two_sum != target):
            if (two_sum < target):
                left_pointer += 1
            else:
                right_pointer -=1

            two_sum = nums[left_pointer] + nums[right_pointer]
        return [left_pointer, right_pointer]
""",
    ),
    Case(
        name="word-break",
        mistake_type=MistakeType.LOGIC_ERROR,
        test_input='s="cars"\nwordDict=["car","ca","rs"]',
        expected="true",
        actual="false",
        code="""\
from functools import cache

class Solution:
    def wordBreak(self, s: str, wordDict: List[str]) -> bool:

        @cache
        def dfs(string_index):
            if string_index == len(s):
                return True

            for word in wordDict:
                if s.startswith(word, string_index):
                    return dfs(string_index + len(word))
            return False

        return dfs(0)
""",
    ),
    Case(
        name="last-stone-weight",
        mistake_type=MistakeType.WRONG_DATA_STRUCTURE,
        test_input="stones=[7,6,7,6,9]",
        expected="3",
        actual="5",
        code="""\
class Solution:
    def lastStoneWeight(self, stones: List[int]) -> int:

        stones.sort(reverse=True)
        heap = [stones[0]]

        for stone in stones[1:]:
            curr = heap.pop()
            heap.append(abs(curr - stone))

        return heap[0]
""",
    ),
    Case(
        name="house-robber-ii-slice",
        mistake_type=MistakeType.OFF_BY_ONE,
        bug_steps={35},
        test_input="nums=[1,2,3,1]",
        expected="4",
        actual="3",
        code="""\
class Solution:
    def rob(self, nums: List[int]) -> int:

        def best_rob(nums):
            cache = [-1] * len(nums)

            def dfs(i):

                if i < 0:
                    return 0

                if cache[i] != -1:
                    return cache[i]

                cache[i] = max(dfs(i-1), nums[i] + dfs(i-2))
                return cache[i]

            return dfs(len(nums) - 1)

        return max(best_rob(nums[1:]), best_rob(nums[:-2]))
""",
    ),
    Case(
        name="validate-binary-search-tree",
        mistake_type=MistakeType.OFF_BY_ONE,
        bug_steps={8},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="root=[2,2,2]",
        expected="false",
        actual="true",
        code="""\
# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution:
    def isValidBST(self, root: Optional[TreeNode]) -> bool:

        def dfs(node, left, right) -> bool:

            if not node:
                return True

            if not left <= node.val <= right:
                return False

            return dfs(node.left, left, node.val) and dfs(node.right, node.val, right)

        return dfs(root, float("-inf"), float("inf"))
""",
    ),
    Case(
        name="binary-tree-right-side-view",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        bug_steps={2},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="root=[]",
        expected="[]",
        actual="AttributeError: 'NoneType' object has no attribute 'val'",
        code="""\
# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

from collections import deque
class Solution:
    def rightSideView(self, root: Optional[TreeNode]) -> List[int]:

        # do BFS and the when the len(q) == 1 that is the node we add to our answer list

        q = deque([root])
        answer = []
        while q:
            q_length = len(q)
            for index in range(q_length):
                current_node = q.popleft()
                if index == q_length - 1:
                    answer.append(current_node.val)

                if current_node.left:
                    q.append(current_node.left)
                if current_node.right:
                    q.append(current_node.right)

        return answer
""",
    ),
    Case(
        name="evaluate-rpn-negative-division",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        test_input='tokens=["10","6","9","3","+","-11","*","/","*","17","+","5","+"]',
        expected="22",
        actual="12",
        code="""\
class Solution:
    def evalRPN(self, tokens: List[str]) -> int:
        stack = []

        operators = {"+", "-", "*", "/"}

        for token in tokens:
            if token in operators:
                # pop last 2 values from stack and do operation
                value_one = stack.pop()
                value_two = stack.pop()
                if token == "+":
                    stack.append(value_two + value_one)
                if token == "-":
                    stack.append(value_two - value_one)
                if token == "*":
                    stack.append(value_two * value_one)
                if token == "/":
                    stack.append(value_two // value_one)
            else:
                value = int(token)
                stack.append(value)
        return stack[0]
""",
    ),
    Case(
        name="longest-consecutive-sequence-empty",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        test_input="nums=[]",
        expected="0",
        actual="1",
        code="""\
class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:

        # [2,20,4,10,3,4,5]
        nums_set = set(nums)
        longest = 0

        for num in nums_set:
            local_longest = 0
            flag = True

            while flag:
                if num+1 in nums_set:
                    local_longest+=1
                    num+=1
                else:
                    longest = max(longest, local_longest)
                    flag = False
        return longest + 1
""",
    ),
    Case(
        name="encode-and-decode-strings",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        test_input='strs=[""]',
        expected='[""]',
        actual="[]",
        code="""\
class Solution:

    def encode(self, strs: List[str]) -> str:
        if len(strs) > 0:
            return "@#.".join(strs)
        return ""

    def decode(self, s: str) -> List[str]:
        if len(s) > 0:
            return s.split("@#.")
        return []
""",
    ),
    Case(
        name="three-sum-duplicates",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        bug_steps={26},
        test_input="nums=[0,0,0,0]",
        expected="[[0,0,0]]",
        actual="[[0,0,0],[0,0,0]]",
        code="""\
class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:

        nums.sort()
        seen = set()
        answer_list = []

        for index, num in enumerate(nums):
            left_index = index + 1
            right_index = len(nums) - 1
            if index in seen:
                break
            while left_index < right_index:
                current_sum = num + nums[left_index] + nums[right_index]
                if current_sum > 0:
                    right_index -= 1
                elif current_sum < 0:
                    left_index += 1
                else:
                    print("here")
                    answer_list.append([num, nums[left_index], nums[right_index]])
                    break
            seen.add(index)

        return answer_list
""",
    ),
    Case(
        name="valid-parentheses",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        bug_steps={8},
        test_input='s="]"',
        expected="false",
        actual="IndexError: list index out of range",
        code="""\
class Solution:
    def isValid(self, s: str) -> bool:

        stack = []

        for letter in s:
            if letter is "[":
                stack.append(letter)
            elif letter is "{":
                stack.append(letter)
            elif letter is "(":
                stack.append(letter)
            elif letter is "]":
                if stack[-1] is "[":
                    stack.pop()
                else: return False
            elif letter is "}":
                if stack[-1] is "{":
                    stack.pop()
                else: return False
            elif letter is ")":
                if stack[-1] is "(":
                    stack.pop()
                else: return False
        if len(stack) == 0: return True
        return False
""",
    ),
    Case(
        name="same-tree",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        bug_steps={10, 11},
        test_input="p=[4,7]\nq=[4,null,7]",
        expected="false",
        actual="true",
        code="""\
# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution:
    def isSameTree(self, p: Optional[TreeNode], q: Optional[TreeNode]) -> bool:

        self.left = []
        self.right = []

        def dfs(p,q):

            if not p or not q:

                return True

            self.left.append(p.val)
            self.right.append(q.val)


            dfs(p.left, q.left)
            dfs(p.right, q.right)

        dfs(p,q)
        print(self.left)
        print(self.right)
        return self.left == self.right
""",
    ),
    Case(
        name="happy-number",
        mistake_type=MistakeType.MISSED_EDGE_CASE,
        test_input="n=7",
        expected="true",
        actual="false",
        code="""\
class Solution:
    def isHappy(self, n: int) -> bool:

        n_letter = str(n)

        while len(n_letter) > 1:
            local_list = []
            for letter in n_letter:
                squared = int(letter)**2
                local_list.append(squared)
            n_letter = str(sum(local_list))
        if n_letter == "1":
            return True
        else:
            return False
""",
    ),
    Case(
        name="maximum-product-subarray",
        mistake_type=MistakeType.STATE_UPDATE,
        bug_steps={19},
        test_input="nums=[2,4,-3,5]",
        expected="8",
        actual="5",
        code="""\
class Solution:
    def maxProduct(self, nums: List[int]) -> int:
        answer = nums[0]
        curr_min = 1
        curr_max = 1

        for num in nums:
            temp = curr_max * num
            curr_max = max(curr_max * num, curr_min * num, num)
            curr_min = min(temp, curr_min * num, num)
            answer = max(curr_max, curr_min)

        return answer
""",
    ),
    Case(
        name="merge-intervals",
        mistake_type=MistakeType.STATE_UPDATE,
        bug_steps={9},
        test_input="intervals=[[1,4],[2,3]]",
        expected="[[1,4]]",
        actual="[[1,3]]",
        code="""\
class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:


        # [[1,3],[1,5],[6,7]]

        # look for when [i][1] < [j][0] then add [[i][0],[j-1][1]]

        i,j = 0,1

        intervals.sort(key=lambda i: i[0])

        answer_list = []

        while i < len(intervals) and j < len(intervals):
            if intervals[i][1] < intervals[j][0]:
                answer_list.append([intervals[i][0], intervals[j-1][1]])
                i = j
            j += 1

        answer_list.append([intervals[i][0], intervals[j-1][1]])
        return answer_list


        # i = 0
        # j = 2
        # intervals[i][1] = 3
        # intervals[j][0] = 6
        # answer_list = [1,5]
""",
    ),
    Case(
        name="evaluate-rpn-late-rounding",
        mistake_type=MistakeType.MISREAD,
        test_input='tokens=["10","6","9","3","+","-11","*","/","*","17","+","5","+"]',
        expected="22",
        actual="21",
        code="""\
class Solution:
    def evalRPN(self, tokens: List[str]) -> int:
        stack = []

        operators = {"+", "-", "*", "/"}

        for token in tokens:
            if token in operators:
                # pop last 2 values from stack and do operation
                value_one = stack.pop()
                value_two = stack.pop()
                if token == "+":
                    stack.append(value_two + value_one)
                if token == "-":
                    stack.append(value_two - value_one)
                if token == "*":
                    stack.append(value_two * value_one)
                if token == "/":
                    stack.append(value_two / value_one)
            else:
                value = int(token)
                stack.append(value)
        return int(stack[0])
""",
    ),
    Case(
        name="valid-anagram-slow",
        mistake_type=MistakeType.TOO_SLOW,
        test_input='s="aaaa..." (very long, cut off by NeetCode)\nt=(cut off by NeetCode)',
        expected="true",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if (len(s) != len(t)):
            return False

        list_s = list(s)
        list_t = list(t)

        for letter in list_s:
            if letter not in list_t:
                return False
            list_t.remove(letter)
        return True
""",
    ),
    Case(
        name="course-schedule",
        mistake_type=MistakeType.TOO_SLOW,
        approaches={Approach.SLOW},
        test_input="numCourses=1000\nprerequisites=[[1,0],[2,1],[2,0],[3,2],[3,1],[4,3],[4,2],...] (cut off by NeetCode)",
        expected="true",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def canFinish(self, numCourses: int, prerequisites: List[List[int]]) -> bool:

        adj_list = {i: [] for i in range(numCourses)}

        for course, prereq in prerequisites:
            adj_list[course].append(prereq)

        seen = set()

        def dfs(course):
            if course in seen:
                return False
            if len(adj_list[course]) == 0:
                return True

            seen.add(course)
            for prereq in adj_list[course]:
                if not dfs(prereq):
                    return False
            seen.remove(course)
            return True


        for course in range(numCourses):
            if not dfs(course):
                return False

        return True
""",
    ),
    Case(
        name="longest-consecutive-sequence-slow",
        mistake_type=MistakeType.TOO_SLOW,
        test_input="nums=[7225,333,70856,7417,5518,...] (very long, cut off by NeetCode)",
        expected="100000",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:

        # [2,20,4,10,3,4,5]
        nums_set = set(nums)
        longest = 0

        if len(nums) == 0:
            return 0;

        for num in nums_set:
            local_longest = 0
            flag = True

            while flag:
                if num+1 in nums_set:
                    local_longest+=1
                    num+=1
                else:
                    longest = max(longest, local_longest)
                    flag = False
        return longest + 1
""",
    ),
    Case(
        name="sliding-window-maximum",
        mistake_type=MistakeType.TOO_SLOW,
        test_input="nums=[0,0,0,0,0,0,0,0,0,0,0,1,...] (very long, cut off by NeetCode)\nk=(cut off by NeetCode)",
        expected="[4,4,4,4,4,...] (cut off by NeetCode)",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def maxSlidingWindow(self, nums: List[int], k: int) -> List[int]:

        left = 0
        max_list = []

        for right in range(k, len(nums)+1):
            window = nums[left:right]
            max_list.append(sorted(window)[-1])
            left+=1

        return max_list
""",
    ),
    Case(
        name="three-sum-slow",
        mistake_type=MistakeType.TOO_SLOW,
        test_input="nums=[0,-60479,94881,0,69541,...] (very long, cut off by NeetCode)",
        expected="[[0,0,0]]",
        actual="Time Limit Exceeded",
        code="""\
class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:

        answer_list = []

        for i in range(len(nums)):
            for j in range(i+1, len(nums)):
                target = -(nums[i] + nums[j])
                match = next((item for idx, item in enumerate(nums) if idx != i and idx != j and item == target), None)
                output = [nums[i], nums[j], match]
                if(match is not None):
                    if (sorted(output) not in answer_list):
                        answer_list.append(sorted(output))
        return answer_list
""",
    ),
    Case(
        name="trapping-rain-water-correct",
        mistake_type=MistakeType.NONE,
        bug_steps={None},
        test_input="height=[0,2,0,3,1,0,1,3,2,1]",
        expected="9",
        actual="9",
        code="""\
class Solution:
    def trap(self, height: List[int]) -> int:

        total_water = 0
        prefix_array = []
        postfix_array = []

        prev_max = 0
        for value in height:
            prefix_array.append(prev_max)
            prev_max = max(prev_max, value)

        post_max = 0
        for value in reversed(height):
            postfix_array.append(post_max)
            post_max = max(post_max, value)

        postfix_array.reverse()

        for i in range(len(height)):
            local_water = min(prefix_array[i], postfix_array[i]) - height[i]

            if local_water >= 0:
                total_water += local_water


        return total_water
""",
    ),
    Case(
        name="word-break-correct",
        mistake_type=MistakeType.NONE,
        bug_steps={None},
        test_input='s="cars"\nwordDict=["car","ca","rs"]',
        expected="true",
        actual="true",
        code="""\
from functools import cache

class Solution:
    def wordBreak(self, s: str, wordDict: List[str]) -> bool:

        @cache
        def dfs(string_index):
            if string_index == len(s):
                return True

            for word in wordDict:
                if s.startswith(word, string_index) and dfs(string_index + len(word)):
                    return True
            return False

        return dfs(0)
""",
    ),
]

HELD_OUT_CASES = [
    Case(
        name="number-of-islands-early-return",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={37, 53},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input='grid=[["0","1","1","1","0"],["0","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]',
        expected="1",
        actual="3",
        code="""\
class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:

        island_count = 0

        def dfs(i,j):
            if grid[i][j] == "0":
                return

            grid[i][j] = "0"

            # right
            if len(grid) > i + 1:
                dfs(i+1, j)

            # left
            if j > 0:
                dfs(i, j - 1)
            return

            # down
            if len(grid[i]) > j + 1:
                dfs(i, j+1)

            # up
            if i > 0:
                dfs(i - 1, j)


        for i in range(len(grid)):
            for j in range(len(grid[i])):
                if grid[i][j] == "1":
                    print(i,j)
                    island_count += 1
                    dfs(i,j)

        return island_count
""",
    ),
    Case(
        name="number-of-islands-missing-direction",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={41},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input='grid=[["1","0","1","1","1"],["1","0","1","0","1"],["1","1","1","0","1"]]',
        expected="1",
        actual="2",
        code="""\
class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:

        island_count = 0

        def dfs(i,j):
            if grid[i][j] == "0":
                return

            grid[i][j] = "0"

            # right
            if len(grid) > i + 1:
                dfs(i+1, j)

            # down
            if len(grid[i]) > j + 1:
                dfs(i, j+1)

            # left
            if j > 0:
                dfs(i, j - 1)
            return

        for i in range(len(grid)):
            for j in range(len(grid[i])):
                if grid[i][j] == "1":
                    print(i,j)
                    island_count += 1
                    dfs(i,j)

        return island_count
""",
    ),
    Case(
        name="max-area-of-island",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={14},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="grid=[[1,1,1,1,1]]",
        expected="5",
        actual="1",
        code="""\
class Solution:
    def maxAreaOfIsland(self, grid: List[List[int]]) -> int:

        max_area = 0

        def dfs(i,j):
            if i < 0 or i >= len(grid) or j < 0 or j >= len(grid) or grid[i][j] == 0:
                return 0

            grid[i][j] = 0

            return (1 + dfs(i+1,j) + dfs(i,j+1) + dfs(i-1,j) + dfs(i,j-1))


        for i in range(len(grid)):
            for j in range(len(grid[i])):
                if grid[i][j] == 1:
                    max_area = max(max_area, dfs(i,j))
                    print(i,j)
                    print(max_area)

        return max_area
""",
    ),
    Case(
        name="clone-graph",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={8},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="adjList=[[2],[1,3],[2]]",
        expected="[[2],[1,3],[2]]",
        actual="TypeError: 'Node' object is not iterable",
        code='''\
"""
# Definition for a Node.
class Node:
    def __init__(self, val = 0, neighbors = None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []
"""

class Solution:
    def cloneGraph(self, node: Optional['Node']) -> Optional['Node']:

        old_to_new = {}

        def dfs(node):
            if node in old_to_new:
                return old_to_new[node]

            copy = Node(node.val)
            old_to_new[node] = copy

            for neighbor in node:
                copy.neighbors.append(dfs(neighbor))
            return copy

        return dfs(node) if node else None
''',
    ),
    Case(
        name="balanced-binary-tree",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={6, 8},
        approaches={Approach.RIGHT},
        code_states={CodeState.SEVERAL_FIXES},
        test_input="root=[1,2,3,null,null,4]",
        expected="true",
        actual="RecursionError: maximum recursion depth exceeded",
        code="""\
# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution:
    def isBalanced(self, root: Optional[TreeNode]) -> bool:

        self.isBalanced = True

        def dfs(node):

            if not node:
                return 0

            left = dfs(root.left)
            right = dfs(root.right)

            if abs(left - right) > 1:
                self.isBalance = False

            return 1 + max(left, right)

        dfs(root)
        return self.isBalanced
""",
    ),
    Case(
        name="house-robber-wrong-direction",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={7},
        test_input="nums=[1,1,3,3]",
        expected="4",
        actual="IndexError: list index out of range",
        code="""\
class Solution:
    def rob(self, nums: List[int]) -> int:

        cache = [-1] * len(nums)

        def dfs(i):
            if i < 0:
                return 0

            if cache[i] != -1:
                return cache[i]

            cache[i] = max(dfs(i+1), dfs(i+2) + nums[i])

            return cache[i]

        return dfs(len(nums) - 1)
""",
    ),
    Case(
        name="house-robber-reversed-check",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={6, 7},
        test_input="nums=[1,1,3,3]",
        expected="4",
        actual="-1",
        code="""\
class Solution:
    def rob(self, nums: List[int]) -> int:

        cache = [-1] * len(nums)

        def dfs(i):
            if i < 0:
                return 0

            if cache[i] == -1:
                return cache[i]

            cache[i] = max(dfs(i+1), dfs(i+2) + nums[i])

            return cache[i]

        return dfs(len(nums) - 1)
""",
    ),
    Case(
        name="validate-bst-reversed-check",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={5, 6},
        approaches={Approach.RIGHT},
        code_states={CodeState.ONE_FIX},
        test_input="root=[2,1,3]",
        expected="true",
        actual="false",
        code="""\
# Definition for a binary tree node.
# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right

class Solution:
    def isValidBST(self, root: Optional[TreeNode]) -> bool:

        def dfs(node, left, right) -> bool:

            if not node:
                return True

            if left < node.val < right:
                return False

            return dfs(node.left, left, node.val) and dfs(node.right, node.val, right)

        return dfs(root, float("-inf"), float("inf"))
""",
    ),
    Case(
        name="sliding-window-maximum-index",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={12, 13},
        test_input="nums=[7,2,4]\nk=2",
        expected="[7,4]",
        actual="[2,4]",
        code="""\
class Solution:
    def maxSlidingWindow(self, nums: List[int], k: int) -> List[int]:


        # go through each element in nums
        # if len(q) == 0:
        #   add element's index into q
        # while q[-1] < element
        #   q.pop()
        # q.append(element's index)
        #

        output = []
        q = deque()
        l = r = 0

        while r < len(nums):

            while q and q[-1] < nums[r]:
                q.pop()
            q.append(r)

            if q[0] < l:
                q.popleft()

            # only start adding to output when r >= k

            if r+1 >= k:
                output.append(nums[q[0]])
                l+=1

            r+=1
        return output
""",
    ),
    Case(
        name="three-sum-early-break",
        mistake_type=MistakeType.LOGIC_ERROR,
        bug_steps={15},
        test_input="nums=[-2,0,1,1,2]",
        expected="[[-2,0,2],[-2,1,1]]",
        actual="[[-2,0,2]]",
        code="""\
class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:

        nums.sort()
        seen = set()
        answer_list = set()

        for index, num in enumerate(nums):
            left_index = index + 1
            right_index = len(nums) - 1
            if index in seen:
                break
            while left_index < right_index:
                current_sum = num + nums[left_index] + nums[right_index]
                if current_sum > 0:
                    right_index -= 1
                elif current_sum < 0:
                    left_index += 1
                else:
                    print("here")
                    answer_list.add((num, nums[left_index], nums[right_index]))
                    break
            seen.add(index)

        return list(answer_list)
""",
    ),
    Case(
        name="word-break-ignored-result",
        mistake_type=MistakeType.LOGIC_ERROR,
        test_input='s="neetcode"\nwordDict=["neet","code"]',
        expected="true",
        actual="false",
        code="""\
from functools import cache

class Solution:
    def wordBreak(self, s: str, wordDict: List[str]) -> bool:

        @cache
        def dfs(string_index):
            if string_index == len(s):
                return True

            for word in wordDict:
                if s.startswith(word, string_index):
                    dfs(string_index + len(word))
            return False

        return dfs(0)
""",
    ),
]
