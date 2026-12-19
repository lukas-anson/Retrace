from dataclasses import dataclass

from app.llm.schemas import MistakeType


@dataclass(frozen=True)
class Case:
    name: str
    code: str
    test_input: str
    expected: str
    actual: str
    mistake_type: MistakeType


CASES = [
    Case(
        name="maximum-subarray",
        mistake_type=MistakeType.WRONG_APPROACH,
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
]
