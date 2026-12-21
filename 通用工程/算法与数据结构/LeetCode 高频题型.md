---
uid: 2026-12-21-0003
title: LeetCode 高频题型
type: concept
domain: 通用工程
stack: algorithms
topic: 算法/高频题型
status: seed
created: 2026-12-21
updated: 2026-12-21
source:
  - "2026-12-21 用户指派学习专题「LeetCode 高频题型」，复用 通用工程/算法与数据结构/ 目录（对应面试准备自检清单阶段一 P0 条目：双指针、滑动窗口、回溯、贪心、DP）"
  - "https://www.geeksforgeeks.org/dsa/two-pointers-technique/"
  - "https://www.geeksforgeeks.org/dsa/window-sliding-technique/"
  - "https://www.geeksforgeeks.org/dsa/backtracking-algorithms/"
  - "https://www.geeksforgeeks.org/dsa/greedy-algorithms/"
  - "https://www.geeksforgeeks.org/dsa/edit-distance-dp-5/"
  - "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html"
  - "https://cp-algorithms.com/dynamic_programming/knapsack.html"
  - "https://cp-algorithms.com/dynamic_programming/longest_increasing_subsequence.html"
  - "https://leetcode.com/problems/3sum/"
  - "https://leetcode.com/problems/container-with-most-water/"
  - "https://leetcode.com/problems/longest-substring-without-repeating-characters/"
  - "https://leetcode.com/problems/minimum-window-substring/"
  - "https://leetcode.com/problems/permutations/"
  - "https://leetcode.com/problems/n-queens/"
  - "https://leetcode.com/problems/jump-game/"
  - "https://leetcode.com/problems/non-overlapping-intervals/"
  - "https://leetcode.com/problems/coin-change/"
  - "https://leetcode.com/problems/longest-increasing-subsequence/"
  - "https://leetcode.com/problems/edit-distance/"
related:
  - "[[LeetCode 高频题型（面试题）]]"
  - "[[算法复杂度分析]]"
  - "[[排序与查找]]"
  - "[[数组、链表与哈希表]]"
  - "[[树与堆]]"
  - "[[常见数据结构与并发构件的手写实现]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/通用工程
  - stack/algorithms
  - type/concept
  - status/seed
---

# LeetCode 高频题型

算法题不是靠背题解，而是靠识别题目结构并选择匹配的求解范式。一道题在读完输入、输出和约束之后，通常可以先落到几类常见结构上：双指针利用有序性或位置关系排除候选，滑动窗口维护连续区间的增量状态，回溯在决策树上枚举所有可能，贪心在能证明局部选择安全时直接推进，动态规划则在存在重叠子问题和最优子结构时把重复计算沉到状态表里。这五类题型覆盖了面试与笔试中大量中等、困难题，也是《面试准备自检清单》阶段一 P0 的「LeetCode 高频题型」条目。

本章的定位是「题型地图 + 模板 + 典型题 + 边界」。它不追求覆盖所有 LeetCode 题目，而是把五类题型的识别信号、核心不变式、复杂度来源和常见坑讲清楚；每种题型给出可独立运行的 Python 实现与关键 Java 示例，并在本机验证输出。学习时先掌握第 1 节和第 7 节的地图，再按章节逐个练习；遇到新题时先判断它属于哪一类，再决定要不要组合多种方法。

## 1. 题型地图与读题方法

### 1.1 从约束反推可接受的复杂度

LeetCode 式题目的第一手信息不是标签，而是输入规模与数据类型。写代码前先估算允许的时间复杂度，再决定要不要放弃暴力法。下面只是经验区间，实际耗时还受时间限制、语言常数、测试数据分布影响，不能当作硬性公式：

| 输入规模（经验） | 可接受的复杂度 | 常见对应方法 |
|---|---|---|
| n ≤ 10–20 | O(2^n) 或 O(n!) | 回溯、子集枚举、状态压缩 DP |
| n ≤ 20–25 | O(2^(n/2)) | 折半搜索、状态压缩 DP |
| n ≤ 500 | O(n²) 或 O(n³) 常数小 | 区间 DP、双序列 DP、枚举中间点 |
| n ≤ 5000 | O(n²) | 线性 DP、二维状态、朴素比较 |
| n ≤ 10^5–2×10^5 | O(n log n) 或 O(n) | 双指针、滑动窗口、排序后扫描、贪心、二分、哈希、LIS 优化 |
| n 更大（10^6 以上） | O(n) 或 O(n log n) 常数小 | 线性扫描、单调栈/队列、前缀和、离线排序 |

除了 n 之外，还要看值域：元素是非负、正整数、有序、字符集大小固定、还是任意整数，往往直接决定滑动窗口和贪心是否成立。例如「长度最小的子数组」若含负数，标准滑动窗口会失效；「三数之和」不排序直接对撞会漏解。

### 1.2 读题与作答顺序

一道题从读到写，推荐固定动作：

1. **复述输入输出与边界**：空输入、单元素、全相同、重复值、负数、是否保证有解、返回值是下标还是值、是否允许修改原数组。
2. **先想暴力解**：给出最直接的枚举/递归方案与复杂度，作为正确性基线和测试对拍器。
3. **找结构信号**：是否有序、是否连续子数组/子串、是否要求枚举所有方案、是否每一步有局部最优、是否有重叠子问题。
4. **写出核心不变式或转移方程**：双指针说清楚每一步排除了什么；滑动窗口说清楚窗口维护什么；回溯说清楚决策、约束、终止条件；贪心说清楚为什么交换后不变差；DP 说清楚状态含义、转移来源和计算顺序。
5. **写代码并验证**：先用小样例手推，再测边界，最后用随机小数据与暴力解对拍。

### 1.3 五类题型的总体分工

| 题型 | 典型输入信号 | 目标 | 关键依据 | 常见复杂度 |
|---|---|---|---|---|
| 双指针 | 有序数组、两端配对、原地修改、链表 | 找一对/一组、去重、判环、合并 | 单调性与指针不回头 | 排序后 O(n)；链表 O(n) |
| 滑动窗口 | 连续子数组/子串 + 长度或计数约束 | 最长/最短/固定长度区间 | 窗口状态可增量更新且收缩单调 | O(n) |
| 回溯 | 枚举所有组合、排列、划分、棋盘方案 | 输出全部合法方案或计数 | 决策树 + 约束剪枝 + 撤销 | 输出敏感，常指数级 |
| 贪心 | 每一步选择看起来可局部最优、可排序后扫描 | 最少操作、最大收益、区间选择 | 贪心选择性质 + 交换论证 | 排序 O(n log n) 或 O(n) |
| 动态规划 | 最优值/计数 + 重叠子问题 + 最优子结构 | 最优值、方案数、可行性 | 状态定义 + 转移方程 + 顺序 | 状态数 × 转移数，常见 O(n²)、O(nW) |

```mermaid
flowchart TB
    A["读题：输入、输出、约束"] --> B{"是否连续区间<br/>且条件可单调收缩"}
    B -- "是" --> W["滑动窗口"]
    B -- "否" --> C{"有序 / 两端配对 /<br/>原地扫描 / 链表"}
    C -- "是" --> P["双指针"]
    C -- "否" --> D{"要求列出全部<br/>合法方案 / 划分"}
    D -- "是" --> R["回溯"]
    D -- "否" --> E{"局部选择可证明<br/>不劣于最优解"}
    E -- "是" --> G["贪心"]
    E -- "否 / 不确定" --> F{"有重叠子问题<br/>与最优子结构"}
    F -- "是" --> DP["动态规划"]
    F -- "否" --> X["回到暴力搜索<br/>或重新建模"]
    classDef window fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef pointer fill:#dcfce7,stroke:#166534,color:#14532d
    classDef search fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef greedy fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    classDef dp fill:#ede9fe,stroke:#6d28d9,color:#4c1d95
    classDef other fill:#e5e7eb,stroke:#374151,color:#111827
    class W window
    class P pointer
    class R search
    class G greedy
    class DP dp
    class X other
```

同一条题目可以有多条路径：两数之和有序时用双指针，无序且要原下标时用哈希；零钱兑换不能用贪心，因为硬币面额不保证规范；最长无重复子串既可以用滑动窗口，也可以用「记录上次位置」的简化滑动窗口。选型时优先选择「最容易证明正确、边界最少、复杂度达标」的方案，而不是看起来最巧的方案。

## 2. 双指针

双指针是在序列上用两个下标协同扫描，通过每次移动至少一个指针来缩小搜索范围。它之所以能做到 O(n)，是因为两个指针都只朝一个方向移动，每个元素最多被访问常数次；核心在于每一步移动都能排除一批不可能成为答案的候选。

### 2.1 三种常见形态

1. **对撞指针**：`left` 从开头向右，`right` 从末尾向左，直到相遇或交错。典型用于有序数组两数之和、三数之和、盛最多水的容器、验证回文串、反转数组。
2. **快慢指针**：两个指针同向移动但速度不同，或者一个负责扫描、一个负责写入。典型用于删除有序数组重复项、移除元素、移动零、链表中点、环形链表检测。
3. **同向双指针**：两个指针各自指向一个序列或一个负责读、一个负责写，例如合并两个有序数组、归并排序的合并步骤。滑动窗口也可看作同向双指针的一种特殊形态，但窗口需要维护额外的状态，放在下一节单独讨论。

对撞指针最依赖**单调性**。以有序数组两数之和为例，设当前为 `nums[left] + nums[right]`：

- 若和小于目标，则 `nums[left]` 与任何 `right' <= right` 相加都只会更小，所以 `left` 不可能再与剩余任何元素配对，可以安全右移。
- 若和大于目标，同理 `nums[right]` 与任何 `left' >= left` 相加都只会更大，可以安全左移。

这个论证是双指针正确性的核心，不是「试试看」。如果数组无序，移动方向就失去这种排除能力，必须先排序或改用哈希表。

### 2.2 有序数组两数之和与三数之和

**167. 两数之和 II（输入有序数组）**：数组按非递减顺序排列，返回使两数之和等于目标值的两个下标（1 起始），每个输入恰好有一个解，且不能重复使用同一个元素。对撞指针从两端开始，和等于目标时返回，小于目标时左移，大于目标时右移。时间 O(n)，额外空间 O(1)。

**15. 三数之和**：在整数数组中找出所有和为 0 且不重复的三元组。做法是排序后固定第一个数 `nums[i]`，在 `[i+1, n-1]` 上用对撞指针寻找另外两个数。三个容易出错的地方：

- **外层去重**：若 `i > 0` 且 `nums[i] == nums[i - 1]`，跳过当前 `i`，否则同一组三元组会被外层重复枚举。
- **提前结束**：排序后若 `nums[i] > 0`，由于后续元素都不小于它，三数之和不可能为 0，可以直接 `break`。
- **内层去重**：找到一个合法三元组后，`left` 与 `right` 都要移动，并且跳过与刚使用值相同的元素；跳过循环必须在 `left < right` 条件下进行，避免越界。

时间复杂度是排序 O(n log n) 加两层扫描 O(n²)，整体 O(n²)；额外空间取决于排序实现，Python 的 `sorted` 返回新列表是 O(n)，Java 原地排序是 O(log n) 栈空间（不算输出）。题目只要求返回三元组的值而非下标，所以排序不会破坏答案；若要求返回原下标，就需要保留原始位置。

### 2.3 盛最多水的容器

**11. 盛最多水的容器**：给定高度数组，选择两条线与 x 轴围成容器，求最大容量。容量由 `min(height[left], height[right]) * (right - left)` 决定。对撞指针初始在两端，每次移动**较短的那条线**：

- 若 `height[left] <= height[right]`，当前容器高度受 `left` 限制。固定 `left`，把 `right` 向左移，宽度只会变小，而高度至多还是 `height[left]`，所以面积不会更大。因此 `left` 与当前及未来更近的 `right'` 组合都不可能超过当前面积，`left` 可以安全右移。
- 反之，若右侧较短，则 `right` 可以安全左移。

这个证明说明每一步都在排除「较短边固定时」的所有剩余组合，而不是凭直觉移动。时间 O(n)，空间 O(1)。Java 中高度乘积可能接近或超过 `int` 范围（特别是题目放宽约束时），用 `long` 计算更稳妥。

### 2.4 快慢指针：原地修改与链表判环

**283. 移动零**：把数组中的零移到末尾，同时保持非零元素的相对顺序，要求原地操作。`slow` 指向下一个应当写入非零元素的位置，`fast` 向前扫描；遇到非零元素就与 `slow` 交换并右移 `slow`。循环不变式是：`[0, slow)` 保存已处理好的非零元素，`[slow, fast)` 全为零。每个元素交换 O(1) 次，时间 O(n)，空间 O(1)。**27. 移除元素** 使用同样的读写指针，只是把「不等于目标值」的元素写到前面，返回新长度。

**26. 删除有序数组中的重复项**：数组已排序，要求原地去重并返回新长度。`slow` 表示已去重部分的下一个空位，初始为 1；`fast` 从 1 扫描，若 `nums[fast] != nums[slow - 1]` 就把它写到 `nums[slow]` 并右移 `slow`。因为有序，相同元素一定相邻，只需要与去重部分的最后一个元素比较。空数组要单独返回 0。

**141. 环形链表**：判断单链表是否有环。慢指针每次走 1 步，快指针每次走 2 步；若无环，快指针会先到达 `None`；若有环，两者进入环后，快指针相对慢指针每次追赶 1 步，距离不断缩小，必然相遇。时间 O(n)，空间 O(1)。写代码时循环条件必须是 `while fast and fast.next`，因为快指针要连续前进两步。**142. 环形链表 II** 在相遇后让一个指针回到头节点，两个指针都改为每次 1 步，再次相遇的位置就是环入口，这来自「头到入口距离」与「相遇点到入口距离」的模环长关系。

**88. 合并两个有序数组**：两个数组已排序，要求合并到第一个数组的尾部空间。若从头比较并写入 `nums1`，会覆盖尚未读取的元素；反过来从尾部取较大值写入，`i`、`j` 分别指向两个数组末尾，`k` 指向合并后的末尾，就不会覆盖未处理元素。这是同向双指针的一个常见变体。

### 2.5 代码与边界

```python
class ListNode:
    def __init__(self, val=0, nxt=None):
        self.val = val
        self.next = nxt


def two_sum_sorted(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1
        else:
            right -= 1
    return []


def three_sum(nums):
    nums = sorted(nums)
    res = []
    n = len(nums)
    for i in range(n - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        if nums[i] > 0:
            break
        left, right = i + 1, n - 1
        while left < right:
            total = nums[i] + nums[left] + nums[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                res.append([nums[i], nums[left], nums[right]])
                left += 1
                right -= 1
                while left < right and nums[left] == nums[left - 1]:
                    left += 1
                while left < right and nums[right] == nums[right + 1]:
                    right -= 1
    return res


def max_area(height):
    left, right = 0, len(height) - 1
    best = 0
    while left < right:
        h = min(height[left], height[right])
        best = max(best, h * (right - left))
        if height[left] <= height[right]:
            left += 1
        else:
            right -= 1
    return best


def move_zeroes(nums):
    slow = 0
    for fast in range(len(nums)):
        if nums[fast] != 0:
            nums[slow], nums[fast] = nums[fast], nums[slow]
            slow += 1
    return nums


def remove_duplicates(nums):
    if not nums:
        return 0
    slow = 1
    for fast in range(1, len(nums)):
        if nums[fast] != nums[slow - 1]:
            nums[slow] = nums[fast]
            slow += 1
    return slow


def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


def build_cycle(values, pos):
    if not values:
        return None
    nodes = [ListNode(v) for v in values]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if pos != -1:
        nodes[-1].next = nodes[pos]
    return nodes[0]


if __name__ == "__main__":
    print("two_sum_sorted:", two_sum_sorted([2, 7, 11, 15], 9))
    print("three_sum:", three_sum([-1, 0, 1, 2, -1, -4]))
    print("max_area:", max_area([1, 8, 6, 2, 5, 4, 8, 3, 7]))
    print("move_zeroes:", move_zeroes([0, 1, 0, 3, 12]))
    arr = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4]
    k = remove_duplicates(arr)
    print("remove_duplicates:", k, arr[:k])
    print("has_cycle:", has_cycle(build_cycle([3, 2, 0, -4], 1)),
          has_cycle(build_cycle([1, 2], -1)))
```

```text
two_sum_sorted: [0, 1]
three_sum: [[-1, -1, 2], [-1, 0, 1]]
max_area: 49
move_zeroes: [1, 3, 12, 0, 0]
remove_duplicates: 5 [0, 1, 2, 3, 4]
has_cycle: True False
```

对应的 Java 关键片段如下，使用 `long` 计算面积，`List.of` 需要 Java 9 及以上；本笔记以 JDK 21 为语言基线，本机用 OpenJDK 25 加 `--release 21` 编译验证：

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class LeetCodeTwoPointersDemo {
    static List<List<Integer>> threeSum(int[] nums) {
        Arrays.sort(nums);
        List<List<Integer>> res = new ArrayList<>();
        int n = nums.length;
        for (int i = 0; i < n - 2; i++) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;
            if (nums[i] > 0) break;
            int left = i + 1, right = n - 1;
            while (left < right) {
                int sum = nums[i] + nums[left] + nums[right];
                if (sum < 0) {
                    left++;
                } else if (sum > 0) {
                    right--;
                } else {
                    res.add(List.of(nums[i], nums[left], nums[right]));
                    left++;
                    right--;
                    while (left < right && nums[left] == nums[left - 1]) left++;
                    while (left < right && nums[right] == nums[right + 1]) right--;
                }
            }
        }
        return res;
    }

    static int maxArea(int[] height) {
        int left = 0, right = height.length - 1;
        long best = 0;
        while (left < right) {
            int h = Math.min(height[left], height[right]);
            best = Math.max(best, (long) h * (right - left));
            if (height[left] <= height[right]) {
                left++;
            } else {
                right--;
            }
        }
        return (int) best;
    }

    public static void main(String[] args) {
        System.out.println("three_sum: " + threeSum(new int[]{-1, 0, 1, 2, -1, -4}));
        System.out.println("max_area: " + maxArea(new int[]{1, 8, 6, 2, 5, 4, 8, 3, 7}));
    }
}
```

```text
three_sum: [[-1, -1, 2], [-1, 0, 1]]
max_area: 49
```

### 2.6 双指针的适用边界

- **有序性不是所有双指针的必要条件，但通常是对撞指针的必要条件**：链表快慢指针、删除重复项、合并有序数组各有自己的结构前提，不要一概而论。
- **求下标时排序会丢失原位置**：两数之和若返回原数组下标，排序双指针需要额外保存 `(值, 下标)` 并在有重复值时处理配对；更简单的是用哈希表记录「补数 → 下标」，平均 O(n)，代价是 O(n) 空间。
- **重复值处理是高频错误来源**：三数之和的外层、内层都要去重；去重时仍要保证指针不相交。删除重复项比较的是 `nums[slow - 1]` 而不是 `nums[fast - 1]`，因为 `slow` 之后的位置可能是待覆盖的旧值。
- **空输入与越界**：访问 `nums[0]`、`fast.next` 前先检查长度或空指针；循环条件用 `left < right` 而不是 `<=`，避免同一个元素被使用两次。

## 3. 滑动窗口

滑动窗口维护一个连续区间 `[left, right]`，右指针负责把新元素加入窗口，左指针负责在条件不满足或可以更优时移出元素。它把「枚举所有子数组」的 O(n²) 降为 O(n) 的关键在于：两个指针都不回头，每个元素最多进入窗口一次、离开窗口一次，窗口状态的更新是 O(1)。

### 3.1 固定长度窗口

固定窗口的问题是「长度为 k 的连续子数组/子串」的聚合：最大和、平均值、是否包含某字符排列等。写法是先计算前 k 个元素的初始状态，然后每右移一步，加入 `nums[right]`、移除 `nums[right - k]`：

```text
window = 初始前 k 个元素
for right in [k, n):
    window += nums[right] - nums[right - k]
    answer = max(answer, window)
```

最大子数组和问题中，求和的更新是 O(1)，总时间 O(n)，空间 O(1)。字符串的固定窗口问题通常维护字符频次：**567. 字符串的排列** 判断 `s2` 是否包含 `s1` 的某个排列，**438. 找到字符串中所有字母异位词** 找出所有是 `p` 排列的子串起始下标，二者都可以用长度为 `len(p)` 的窗口和频次表完成。

频次表比较有一个容易忽略的复杂度点：在字符集大小有界的题目（例如只含小写字母，最多 26 种）中，比较两个频次表可以视为 O(1)；如果字符集不受限，每窗口直接比较整个字典可能退化。更通用的做法是维护 `matched` 计数：当某个字符的窗口频次恰好达到需求频次时 `matched` 加一，移出时恰好跌破需求频次时减一，只有当 `matched == len(need)` 时才认为窗口匹配。这样每次加、减字符只做常数次字典操作，整体是 O(n) 期望时间。

### 3.2 可变长度窗口

可变窗口面对的是「满足条件的最长/最短连续区间」。它有一个通用模板：

```text
left = 0
for right in [0, n):
    把 right 处元素加入窗口
    while 窗口满足「需要收缩」的条件:
        在收缩前用当前窗口更新答案（或收缩后更新，取决于求最长还是最短）
        把 left 处元素移出窗口
        left += 1
```

两种常见目标的处理方向不同：

- **最长合法窗口**（如最长无重复字符子串、最多 k 个不同字符、最多 k 个 0）：窗口在满足约束时尽量扩张；一旦违反约束，就收缩 `left` 直到重新合法。答案通常在每次恢复合法后更新。
- **最短合法窗口**（如最小覆盖子串、和至少为 target 的最短子数组）：窗口在满足目标时尽量收缩，在收缩过程中更新答案；直到不再满足目标才继续扩张 `right`。答案通常在 `while` 循环内更新。

**3. 无重复字符的最长子串**：给定字符串，求不含重复字符的最长连续子串长度。可以用 `last` 字典记录每个字符上次出现的位置：右端遇到字符 `ch` 时，若它上次出现在当前窗口内（`last[ch] >= left`），则 `left` 跳到 `last[ch] + 1`；然后更新 `last[ch] = right` 与答案。`left` 只增不减，每个字符处理 O(1)，总时间 O(n)，空间 O(|Σ|)（字符集大小，ASCII 可视为 O(1)）。注意判断条件是 `last[ch] >= left`，若上次位置已经在窗口左侧，就不需要移动 `left`，否则会把 `left` 往回跳。

**76. 最小覆盖子串**：给定字符串 `s` 和 `t`，求 `s` 中覆盖 `t` 所有字符（含次数）的最短连续子串。用 `need` 记录 `t` 中每个字符的需求数量，`missing` 记录还有多少需求未被满足：右端加入字符时，若 `need[ch] > 0` 说明这次加入补上了一个真实需求，`missing` 减一，然后 `need[ch]` 减一；当 `missing == 0` 时窗口合法，记录并尝试收缩左端：把 `s[left]` 的 `need` 加回，若加回后 `need[left] > 0` 说明它确实是目标所需字符，`missing` 加一，`left` 右移。每个字符最多进出各一次，`Counter` 与字典操作平均 O(1)，总时间 O(n)，空间 O(|Σ|)。

**209. 长度最小的子数组**：给定正整数数组和目标值，求和至少为 `target` 的最短连续子数组长度。因为元素为正，窗口和随 `left` 右移单调不增，随 `right` 右移单调不减，标准收缩模板成立：`total` 达到目标后不断更新答案并移除 `nums[left]`，直到 `total < target`。时间 O(n)，空间 O(1)。

**904. 水果成篮** 与 **1004. 最大连续 1 的个数 III** 是「最多包含 k 个不同元素」「最多翻转 k 个 0」的最长窗口模型：扩张右端；当窗口违反约束时收缩左端直到合法；每次合法时更新最长长度。它们的约束都是「对 window 内元素计数」且满足单调性：窗口内元素只增不减时违规程度不会自行变好，因此可以单向收缩。

### 3.3 适用条件与负数陷阱

滑动窗口不是「看到数组就能用」。对「和至少为 target 的最短子数组」这类问题，模板成立依赖元素非负：移除左端元素会让窗口和变小，所以一旦窗口和小于目标，继续移除不会让窗口重新达标，必须扩张右端。若数组含负数，移除一个负数反而可能使窗口和变大，收缩方向失去单调性。

一个最小反例是 `target = 3, nums = [2, -1, 3]`：标准滑动窗口在 `right = 2` 时得到总和 4，记录长度 3，然后移除 2 得总和 2 而停止，最终返回 3；但正确答案是子数组 `[3]`，长度为 1。原因是跳过 `-1` 时，窗口和从 2 跳到 3，这种「越过负数后重新达标」的情况没有被单调收缩覆盖。遇到负数时，可以改用前缀和加哈希（求和恰好等于 target 的子数组个数）、前缀和加单调队列（求和至少为 target 的最短长度，如 862），或者先确认题目限制再决定方法。

### 3.4 代码与边界

```python
from collections import Counter


def max_sum_fixed(nums, k):
    if k <= 0 or k > len(nums):
        return None
    window = sum(nums[:k])
    best = window
    for right in range(k, len(nums)):
        window += nums[right] - nums[right - k]
        best = max(best, window)
    return best


def longest_unique_substring(s):
    last = {}
    left = 0
    best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1
        last[ch] = right
        best = max(best, right - left + 1)
    return best


def find_anagrams(s, p):
    need = Counter(p)
    window = Counter()
    matched = 0
    k = len(p)
    res = []
    for right, ch in enumerate(s):
        if ch in need:
            window[ch] += 1
            if window[ch] == need[ch]:
                matched += 1
        if right >= k:
            out = s[right - k]
            if out in need:
                if window[out] == need[out]:
                    matched -= 1
                window[out] -= 1
        if right >= k - 1 and matched == len(need):
            res.append(right - k + 1)
    return res


def check_inclusion(s1, s2):
    return len(find_anagrams(s2, s1)) > 0


def min_window(s, t):
    if not t or len(t) > len(s):
        return ""
    need = Counter(t)
    missing = len(t)
    left = 0
    best_len = float("inf")
    best_start = 0
    for right, ch in enumerate(s):
        if need[ch] > 0:
            missing -= 1
        need[ch] -= 1
        while missing == 0:
            if right - left + 1 < best_len:
                best_len = right - left + 1
                best_start = left
            out = s[left]
            need[out] += 1
            if need[out] > 0:
                missing += 1
            left += 1
    return "" if best_len == float("inf") else s[best_start:best_start + best_len]


def min_subarray_len(target, nums):
    left = 0
    total = 0
    best = float("inf")
    for right, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return 0 if best == float("inf") else best


if __name__ == "__main__":
    print("max_sum_fixed:", max_sum_fixed([1, 4, 2, 10, 23, 3, 1, 0, 20], 4))
    print("longest_unique:", longest_unique_substring("abcabcbb"),
          longest_unique_substring("pwwkew"), longest_unique_substring(""))
    print("find_anagrams:", find_anagrams("cbaebabacd", "abc"),
          find_anagrams("abab", "ab"))
    print("check_inclusion:", check_inclusion("ab", "eidbaooo"),
          check_inclusion("ab", "eidboaoo"))
    print("min_window:", min_window("ADOBECODEBANC", "ABC"),
          repr(min_window("a", "aa")))
    print("min_subarray_len:", min_subarray_len(7, [2, 3, 1, 2, 4, 3]),
          min_subarray_len(4, [1, 4, 4]),
          min_subarray_len(11, [1, 1, 1, 1, 1, 1]))
    print("negative counterexample:", min_subarray_len(3, [2, -1, 3]))
```

```text
max_sum_fixed: 39
longest_unique: 3 3 0
find_anagrams: [0, 6] [0, 1, 2]
check_inclusion: True False
min_window: BANC ''
min_subarray_len: 2 1 0
negative counterexample: 3
```

（最后一行的 3 是错误结果：正解应为 1，用来演示含负数时滑动窗口失效。）

```mermaid
flowchart LR
    A["left = 0, 初始化窗口状态"] --> B["right 右移，把元素加入窗口"]
    B --> C{"当前窗口是否满足<br/>目标条件"}
    C -- "否，需扩张" --> B
    C -- "是" --> D{"目标是最短还是最长"}
    D -- "最短" --> E["记录答案，移除 left，left++"]
    E --> C
    D -- "最长" --> F["记录答案，继续扩张 right"]
    F --> B
    classDef init fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef expand fill:#dcfce7,stroke:#166534,color:#14532d
    classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef shrink fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class A init
    class B,F expand
    class C,D check
    class E shrink
```

### 3.5 滑动窗口的边界清单

- **固定窗口**：`k <= 0` 或 `k > n`、空数组、窗口刚好等于整个数组；减法更新时先确认下标 `right - k` 不小于 0。
- **最长无重复**：空字符串返回 0；字符重复出现在窗口左侧时要检查 `last[ch] >= left`，否则会错误回退 `left`。
- **最短覆盖子串**：`t` 为空或 `len(t) > len(s)` 返回空串；`need` 对不属于 `t` 的字符会降到负数，记录答案与收缩时判断 `need[ch] > 0` 的条件必须严格。
- **频次比较**：`Counter` 相等比较的代价与不同键的数量有关；字符集大时用 `matched` 计数替代整表比较。
- **Unicode 与字节**：Python 字符串窗口按 Unicode 码点索引，不是按字节；如果题目要求按字节处理，需要使用 `bytes` 并明确编码。

## 4. 回溯

回溯是在解空间树上做深度优先搜索：在每一个节点枚举所有可能的选择，检查约束，沿着合法的选择进入下一层，递归返回后撤销选择，恢复现场，再尝试其他选择。它适合「求出所有方案」的题目：全排列、子集、组合总和、分割字符串、N 皇后、数独、迷宫路径等。回溯的结果可能指数级，因此复杂度通常不能只写一个笼统的 O(n!)，而要看解空间树节点数与输出规模。

### 4.1 决策树、模板与三个动作

回溯的核心动作只有三个：**做选择**、**递归进入下一层**、**撤销选择**。围绕它要确定四件事：

1. **路径（path）**：当前已经做出的选择序列；到达终止条件时要把路径的副本加入结果（`path[:]`），而不是加入可变列表本身的引用。
2. **可选集合（choices）**：当前层可以尝试的元素；为了避免生成重复的排列，通常要用 `start` 下标控制顺序，或者用 `used` 数组标记已选元素。
3. **约束与剪枝（prune）**：哪些选择可以直接跳过或提前终止循环；排序后利用 `value > remain` 提前 `break` 是组合求和类问题的常用剪枝。
4. **终止条件**：到达叶节点、剩余目标为 0、或处理完所有位置时收集结果并返回。

通用骨架如下：

```text
def backtrack(path, start, used, ...):
    if 到达终止条件:
        result.append(path[:])
        return
    for choice in 当前可选项:
        if choice 违反约束或可剪枝:
            continue / break
        做出选择：path.append(choice), 更新 used/计数/状态
        backtrack(下一层参数)
        撤销选择：path.pop(), 恢复 used/计数/状态
```

撤销动作必须与选择动作严格对称；使用集合或计数数组记录列、对角线、已用元素时，递归返回后要移除刚才加入的项，否则会影响兄弟分支。

### 4.2 子集、组合与排列

这三类题共享一棵「选择树」，区别在于**顺序是否重要**和**能否重复选择**：

| 题型 | 顺序约束 | 重复选择 | 关键实现 | 典型题 |
|---|---|---|---|---|
| 子集 | 元素按原数组下标递增 | 每个元素最多一次 | `start` 参数 + 每个节点收集 | 78. 子集 |
| 组合 | 元素按下标递增 | 视题目而定 | `start`；可重复时递归传 `i`，不可重复传 `i+1` | 77. 组合、39. 组合总和、40. 组合总和 II |
| 排列 | 顺序重要 | 每个元素最多一次 | `used` 数组或交换法 | 46. 全排列、47. 全排列 II |

**78. 子集**：给定互不相同的整数数组，返回所有子集。按 `start` 递归，每个节点都把当前 `path` 加入结果，然后从 `start` 开始尝试后续元素；这样每个子集按原下标递增的顺序只生成一次。共有 2^n 个子集，每个子集复制 O(n)，时间 O(n·2^n)，递归深度 O(n)，输出空间不计时为 O(n)。若有重复元素（**90. 子集 II**），先排序，再在每一层跳过 `i > start and nums[i] == nums[i - 1]` 的重复值。

**46. 全排列**：给定互不相同的整数数组，返回所有排列。用 `used[i]` 表示第 i 个元素是否已在当前路径中，每层枚举所有未被使用的元素；到达 `len(path) == n` 时收集。叶子数是 n!，每个叶子复制路径 O(n)，时间 O(n·n!)，递归与 `used` 空间 O(n)。**47. 全排列 II** 有重复值，排序后在同一层增加 `if i > 0 and nums[i] == nums[i - 1] and not used[i - 1]: continue`，保证相同值的重复元素只在同一层被第一个使用。也可以每层用一个局部 `seen` 集合记录本层用过的值，逻辑更直观。

**39. 组合总和**：给定无重复元素的候选数组和目标值，找出所有和为目标的组合，候选数可以无限次使用。排序候选数组后，递归参数带 `start` 与 `remain`；因为可以重复使用当前数，下一层仍然传 `i` 而不是 `i + 1`；当 `remain == 0` 时收集；若排序后 `candidates[i] > remain`，后续更大，直接 `break`。时间复杂度取决于解的数量和路径长度，状态空间受 `remain` 与候选数限制，常见描述为「输出敏感，最坏指数级」。

**40. 组合总和 II**：每个候选数只能用一次，且候选数组可能有重复值。排序后递归传 `i + 1`；同一层跳过 `i > start and candidates[i] == candidates[i - 1]`，避免同一组合因重复值被多次生成。注意这个跳过条件只针对「当前层的重复选择」，不是全局禁用重复值，否则合法的 `[1, 1, 6]` 之类的组合会被误删。

**17. 电话号码的字母组合**：按数字串的每个位置做一层递归，每层枚举该数字对应的字母；不需要 `start` 或 `used`，因为每层只处理一个确定位置。这类「按位置枚举每个字符的候选集合」是回溯的另一常见形式。

### 4.3 棋盘与分割：约束满足与划分

**51. N 皇后**：在 n×n 棋盘上放 n 个皇后，使它们互不攻击（同一行、同一列、同一对角线）。逐行放置，每行选一列，因此行冲突天然不存在；用三个集合记录已占用的列 `cols`、主对角线 `row - col`、副对角线 `row + col`。在 O(1) 时间判断列与两条对角线是否冲突，合法就修改棋盘、递归下一行、返回后恢复。搜索树的上界是 n 行的分支数乘积，剪枝后节点数远小于 n!；空间为棋盘与三个集合 O(n)。需要注意 `row - col` 的取值范围是 `-(n-1)` 到 `n-1`，用集合可以避免负下标问题；`row + col` 范围是 `0` 到 `2n-2`。

**131. 分割回文串**：给定字符串，返回所有将字符串分割成若干回文子串的方案。先用 O(n²) 的区间 DP 预处理 `is_pal[i][j]`：当 `s[i] == s[j]` 且长度不超过 2 或 `is_pal[i+1][j-1]` 为真时 `is_pal[i][j] = True`；然后从 `start` 开始枚举切分点 `end`，只有 `s[start:end+1]` 是回文才加入路径并递归 `end + 1`。时间复杂度由预处理 O(n²) 与回溯搜索树规模共同决定；像 `"aaaa"` 这样的字符串有 2^(n-1) 种分割方案，输出本身是指数级的，因此算法不可能在多项式时间内完成。空间为 `is_pal` 表 O(n²) 加递归深度 O(n)。

### 4.4 回溯中的去重与剪枝

去重的关键是理解「重复发生在哪一层」：

- **组合/子集类**：排序后，在每层循环中若当前元素与前一个元素相等且前一个元素不是本层递归的起点（`i > start`），则跳过。这里跳过的不是「值重复的所有情况」，而是「同一位置、同一层选择相同值」的重复分支。
- **排列类**：`used` 数组配合排序，`nums[i] == nums[i-1]` 且 `not used[i-1]` 时跳过。`used[i-1]` 为假说明前一个相同值尚未在当前路径中，二者在同一层是等价选择；如果前一个已被使用，则当前元素可以在更深的层继续使用，不能跳过。
- **每层局部 `seen`**：更不容易写错，适合值域可控或对性能要求不极端的场景；性能上略多于排序加下标判断。

剪枝可以减少无效分支，但不能破坏完备性：

- 排序后用 `value > remain` 提前 `break`，因为后续值更大，也不可能满足剩余目标。
- 组合问题可以尝试预先计算剩余元素总和，若 `sum(remaining) < remain` 则剪枝。
- 棋盘、划分问题可以提前检查剩余位置是否足够、剩余字符是否能形成回文等。
- 不要在递归中途漏掉撤销动作；使用 `try/finally` 或在递归返回后立即恢复，是避免状态污染的好习惯。

### 4.5 代码与边界

```python
def permute(nums):
    res = []
    used = [False] * len(nums)
    path = []

    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i in range(len(nums)):
            if used[i]:
                continue
            used[i] = True
            path.append(nums[i])
            dfs()
            path.pop()
            used[i] = False

    dfs()
    return res


def subsets(nums):
    res = []
    path = []

    def dfs(start):
        res.append(path[:])
        for i in range(start, len(nums)):
            path.append(nums[i])
            dfs(i + 1)
            path.pop()

    dfs(0)
    return res


def combination_sum(candidates, target):
    candidates = sorted(candidates)
    res = []
    path = []

    def dfs(start, remain):
        if remain == 0:
            res.append(path[:])
            return
        for i in range(start, len(candidates)):
            value = candidates[i]
            if value > remain:
                break
            path.append(value)
            dfs(i, remain - value)
            path.pop()

    dfs(0, target)
    return res


def combination_sum2(candidates, target):
    candidates = sorted(candidates)
    res = []
    path = []

    def dfs(start, remain):
        if remain == 0:
            res.append(path[:])
            return
        for i in range(start, len(candidates)):
            if i > start and candidates[i] == candidates[i - 1]:
                continue
            if candidates[i] > remain:
                break
            path.append(candidates[i])
            dfs(i + 1, remain - candidates[i])
            path.pop()

    dfs(0, target)
    return res


def solve_n_queens(n):
    res = []
    board = ["." * n for _ in range(n)]
    cols = set()
    diag1 = set()
    diag2 = set()

    def dfs(row):
        if row == n:
            res.append(board[:])
            return
        for col in range(n):
            if col in cols or row - col in diag1 or row + col in diag2:
                continue
            cols.add(col)
            diag1.add(row - col)
            diag2.add(row + col)
            board[row] = board[row][:col] + "Q" + board[row][col + 1:]
            dfs(row + 1)
            board[row] = "." * n
            cols.remove(col)
            diag1.remove(row - col)
            diag2.remove(row + col)

    dfs(0)
    return res


def partition(s):
    n = len(s)
    is_pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        for j in range(i, n):
            if s[i] == s[j] and (j - i <= 2 or is_pal[i + 1][j - 1]):
                is_pal[i][j] = True
    res = []
    path = []

    def dfs(start):
        if start == n:
            res.append(path[:])
            return
        for end in range(start, n):
            if is_pal[start][end]:
                path.append(s[start:end + 1])
                dfs(end + 1)
                path.pop()

    dfs(0)
    return res


if __name__ == "__main__":
    print("permute:", permute([1, 2, 3]))
    print("subsets:", subsets([1, 2, 3]))
    print("combination_sum:", combination_sum([2, 3, 6, 7], 7))
    print("combination_sum2:", combination_sum2([10, 1, 2, 7, 6, 1, 5], 8))
    queens = solve_n_queens(4)
    print("n_queens count:", len(queens), "first:", queens[0])
    print("partition:", partition("aab"))
```

```text
permute: [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
subsets: [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]
combination_sum: [[2, 2, 3], [7]]
combination_sum2: [[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]]
n_queens count: 2 first: ['.Q..', '...Q', 'Q...', '..Q.']
partition: [['a', 'a', 'b'], ['aa', 'b']]
```

以 `[1, 2, 3]` 的子集树为例，每个节点都是一个合法子集，向右下递归时只能选择下标更大的元素：

```mermaid
flowchart TB
    R["[]"] --> A["[1]"]
    R --> B["[2]"]
    R --> C["[3]"]
    A --> A1["[1,2]"]
    A --> A2["[1,3]"]
    A1 --> A11["[1,2,3]"]
    B --> B1["[2,3]"]
    classDef root fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef mid fill:#dcfce7,stroke:#166534,color:#14532d
    classDef leaf fill:#fef3c7,stroke:#b45309,color:#78350f
    class R root
    class A,B,C,A1,A2,B1 mid
    class A11 leaf
```

### 4.6 复杂度与边界

- **复杂度要按解空间树算**：设叶子数为 L、每个叶子复制路径 O(k)，时间大致为「树节点数 × 每个节点的常数工作 + L × k」。排列题 L = n!，子集题 L = 2^n，N 皇后节点数受剪枝影响很大，回文分割的方案数可达 2^(n-1)，不能一概写 O(n²)。
- **结果收集必须复制路径**：直接 `res.append(path)` 会让结果里所有项指向同一个列表，递归结束后被清空或变成最后一条路径。
- **重复值与空输入**：`nums` 为空时全排列返回 `[[]]`（路径长度为 0，立即收集）；组合总和允许目标为 0 时返回 `[[]]`；题目若限制 `target > 0` 则不需要处理；候选数若含负数，`value > remain` 的排序剪枝不成立，需要先确认约束。
- **递归深度**：N 皇后、全排列的深度是 n，n 较大时 Python 递归可能触发默认递归上限；回溯题通常 n 不超过 20，若更大要改成迭代或重新审视是否必须枚举所有方案。

## 5. 贪心

贪心算法在每一步都选择当前看起来最优的动作，并希望这些局部最优拼成全局最优。它写起来往往比动态规划短，但正确性门槛最高：必须证明「当前的最优选择不会让未来变差」，否则只能算启发式。常见的证明方式是**交换论证**（把某个最优解的第一个选择换成贪心选择，证明不会更差）、**保持领先**或利用问题结构（如区间调度、拟阵性质）。如果证明不了，就要考虑反例，改用动态规划或回溯。

### 5.1 贪心什么时候成立，什么时候失效

贪心有效的典型结构：

- **区间调度与选点**：选尽量多不重叠区间、用最少点覆盖所有区间，按右端点排序后做局部选择。
- **可拆分的资源分配**：分数背包可以按单位价值从高到低装；0/1 背包不可拆分，贪心会失败。
- **最短路径与生成树**：Dijkstra 在非负边权下每次取当前距离最小的未确认点；Kruskal 按边权从小到大加边；Prim 每次扩展当前最近的未访问点；Huffman 每次合并最小频率的两个节点。
- **覆盖与划分**：跳跃游戏维护当前能到达的最远位置；划分字母区间维护当前区间的右边界。

贪心失效的典型反例：

- **任意面额硬币找零**：面额 `[1, 3, 4]`，目标 6。贪心先取 4，剩下 2 取两个 1，共 3 枚；最优是 3 + 3，共 2 枚。所以「每次取最大面额」只有在硬币体系满足规范性质时才成立，通用解法是 DP。
- **0/1 背包**：容量 10，物品 `(重量, 价值)` 为 `(6, 10)`、`(5, 6)`、`(5, 6)`。按单位价值贪心先取 `(6, 10)`，总价值 10；最优是取两个 `(5, 6)`，总价值 12。不可分割意味着当前高性价比物品可能占掉两个更优组合的空间。

上面两个反例也解释了为什么它们在《面试准备自检清单》中同时与动态规划相邻：贪心和 DP 的边界往往就是「局部选择是否可交换而不损失最优性」。

### 5.2 跳跃游戏：可达范围与最少步数

**55. 跳跃游戏**：给定非负整数数组，初始在第一个位置，每个元素表示该位置最大可跳长度，判断能否到达最后一个位置。维护「当前能到达的最远下标」`farthest`：遍历每个位置 i，如果 `i > farthest`，说明 i 不可达，更不可能到达更远的终点，返回 `False`；否则用 `i + nums[i]` 更新 `farthest`。循环不变式是：遍历完前 i 个位置后，`farthest` 是从起点经过任意多次跳跃能到达的最远下标。时间 O(n)，空间 O(1)。

**45. 跳跃游戏 II**：保证可以到达终点，求最少跳跃次数。可以把问题看成在区间上做广度优先搜索：`current_end` 表示当前跳数能到达的最远位置，`farthest` 表示再跳一次能到达的最远位置。遍历 `[0, n-2]`（最后一个位置不需要再起跳），每次用 `i + nums[i]` 更新 `farthest`；当 `i == current_end` 时，说明当前步数的覆盖范围已经用完，必须再跳一次，于是 `jumps += 1` 并把 `current_end` 推到 `farthest`。时间 O(n)，空间 O(1)。注意循环只到 `n - 2`：如果循环到 `n - 1` 且 `n - 1 == current_end`，会在终点多算一次跳跃；题解中常见的写法是 `for i in range(len(nums) - 1)`。

### 5.3 区间问题：按右端点排序

**435. 无重叠区间**：给定区间数组，求最少移除多少个区间使剩余区间互不重叠。等价于「最多选多少个互不重叠区间」。按右端点升序排序，选择第一个区间，维护最后一个选中区间的右端点 `end`；遇到下一个区间 `[start, finish]`：

- 若 `start < end`，它与当前选中区间重叠（题目约定端点相接不算重叠，因此用严格小于），跳过并计数加一。
- 若 `start >= end`，不重叠，选中它并更新 `end = finish`。

为什么按右端点而不是左端点？交换论证：在任意一个最优解中，第一个选中区间可以替换成「右端点最早结束」的区间，替换后它的结束不会更晚，给后面留下的空间只会更多，不会减少可选的区间数。按左端点排序则可能先选一个开始早但结束很晚的区间，挡住后面多个短区间。时间主要在排序 O(n log n)，扫描 O(n)，额外空间取决于排序实现。

**452. 用最少数量的箭引爆气球**：每个气球对应一个区间，一支箭可以放在某个 x 坐标，射爆包含该坐标的所有气球。把问题看成在数轴上选最少的点覆盖所有区间。同样按右端点升序排序，先在当前最早结束的区间的右端点 `end` 放一支箭；后续区间若 `start > end`，说明当前箭覆盖不到它，需要新箭并更新 `end = finish`；否则当前箭已经覆盖它。与 435 的区别在边界：端点相接时 `start == end` 仍能被同一支箭覆盖，所以判定条件是 `start > end` 才加箭。时间 O(n log n)。

### 5.4 其余高频贪心

**122. 买卖股票的最佳时机 II**：可以无限次买卖，但不能同时持有多股，求最大利润。把价格序列拆成相邻两天的差值：若 `prices[i] > prices[i - 1]`，就在上涨段中赚取这部分差值。任何一次跨多天的交易都可以拆成每天的差值之和，而只保留正差值就能在所有上涨日获得收益、在所有下跌日空仓；因此 `sum(max(0, prices[i] - prices[i - 1]))` 是最大利润。时间 O(n)，空间 O(1)。

**134. 加油站**：每个站点有汽油 `gas[i]`，从该站到下一站消耗 `cost[i]`，求能绕环一周的起点。若总油量小于总消耗则无解；否则按遍历算法一定能找到合法起点。遍历时维护当前油箱 `tank` 与累计差值 `total`：若 `tank < 0`，说明从当前 `start` 到当前 i 都无法作为起点，把 `start` 设为 `i + 1` 并清零 `tank`。证明要点：`tank` 在到达 i 时首次变负，说明从 `start` 到 i 的累计和小于 0；而对任意 k 在 `start` 到 i 之间，从 `start` 到 k-1 的累计和是非负的（否则早已在此前重置），因此从 k 到 i 的累计和一定也是负的，k 也不可能作为起点。总时间 O(n)，空间 O(1)。

**763. 划分字母区间**：把字符串划分成尽量多的片段，使每个字母只出现在一个片段中，返回各片段长度。先记录每个字母最后出现的位置 `last`；扫描字符串，维护当前片段结束位置 `end = max(end, last[ch])`；当 `i == end` 时，当前片段包含的所有字母都不会在之后出现，可以切分，记录长度并把下一段的开始设为 `i + 1`。时间 O(n)，空间 O(|Σ|)。

### 5.5 代码与边界

```python
def can_jump(nums):
    farthest = 0
    for i, step in enumerate(nums):
        if i > farthest:
            return False
        farthest = max(farthest, i + step)
    return True


def jump(nums):
    jumps = 0
    current_end = 0
    farthest = 0
    for i in range(len(nums) - 1):
        farthest = max(farthest, i + nums[i])
        if i == current_end:
            jumps += 1
            current_end = farthest
    return jumps


def erase_overlap_intervals(intervals):
    if not intervals:
        return 0
    intervals = sorted(intervals, key=lambda x: x[1])
    count = 0
    end = intervals[0][1]
    for start, finish in intervals[1:]:
        if start < end:
            count += 1
        else:
            end = finish
    return count


def find_min_arrow_shots(points):
    if not points:
        return 0
    points = sorted(points, key=lambda x: x[1])
    arrows = 1
    end = points[0][1]
    for start, finish in points[1:]:
        if start > end:
            arrows += 1
            end = finish
    return arrows


def max_profit(prices):
    profit = 0
    for i in range(1, len(prices)):
        if prices[i] > prices[i - 1]:
            profit += prices[i] - prices[i - 1]
    return profit


def can_complete_circuit(gas, cost):
    total = 0
    tank = 0
    start = 0
    for i in range(len(gas)):
        diff = gas[i] - cost[i]
        total += diff
        tank += diff
        if tank < 0:
            start = i + 1
            tank = 0
    return start if total >= 0 else -1


def partition_labels(s):
    last = {ch: i for i, ch in enumerate(s)}
    res = []
    start = 0
    end = 0
    for i, ch in enumerate(s):
        end = max(end, last[ch])
        if i == end:
            res.append(end - start + 1)
            start = i + 1
    return res


if __name__ == "__main__":
    print("can_jump:", can_jump([2, 3, 1, 1, 4]), can_jump([3, 2, 1, 0, 4]))
    print("jump:", jump([2, 3, 1, 1, 4]), jump([2, 3, 0, 1, 4]))
    print("erase_overlap:", erase_overlap_intervals([[1, 2], [2, 3], [3, 4], [1, 3]]))
    print("min_arrows:", find_min_arrow_shots([[10, 16], [2, 8], [1, 6], [7, 12]]))
    print("max_profit:", max_profit([7, 1, 5, 3, 6, 4]),
          max_profit([7, 6, 4, 3, 1]))
    print("gas_station:", can_complete_circuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]),
          can_complete_circuit([2, 3, 4], [3, 4, 3]))
    print("partition_labels:", partition_labels("ababcbacadefegdehijhklij"))
```

```text
can_jump: True False
jump: 2 2
erase_overlap: 1
min_arrows: 2
max_profit: 7 0
gas_station: 3 -1
partition_labels: [9, 7, 8]
```

```mermaid
flowchart TB
    A["候选贪心策略"] --> B{"能否用交换论证证明<br/>首个选择可替换为贪心选择"}
    B -- "能" --> C["验证边界：相等、重叠、空输入"]
    B -- "不能" --> D{"能否找到小反例"}
    D -- "找到" --> E["放弃贪心，尝试 DP / 回溯"]
    D -- "未找到" --> F["补证明或继续搜索反例"]
    C --> G["排序 + 线性扫描实现"]
    G --> H["随机小数据与暴力解对拍"]
    classDef ask fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef ok fill:#dcfce7,stroke:#166534,color:#14532d
    classDef fail fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class A,B,D ask
    class C,G,H ok
    class E,F fail
```

### 5.6 贪心的边界与检验

- **端点是否允许相接**：区间调度 435 用 `start < end` 判重叠，射气球 452 用 `start > end` 判需要新箭；这两个条件正好相反，写反了会差一个答案。
- **无解与空输入**：`can_jump` 空数组或单元素视为可达；`jump` 假设一定可达（题目保证），若输入可能不可达，应额外判断并返回约定值；`can_complete_circuit` 数组为空或总油量不足返回 -1；区间数组为空返回 0。
- **排序键**：区间问题按右端点排序；若按左端点排序，需要不同策略（例如移除被完全覆盖区间后再按左端贪心），不要混用结论。
- **贪心不是「看起来最优」**：如果题目问「最小操作次数/最大利润」且每一步的局部选择会影响后续可行性，先写出交换论证或尝试构造反例；面试中也要说清楚为什么局部最优能推出全局最优。

## 6. 动态规划

动态规划把原问题拆成相互重叠的子问题，把每个子问题的答案保存下来，按依赖顺序计算一次，从而避免递归重复展开。它适用的两个前提是：**最优子结构**（原问题的最优解由子问题的最优解组合）和**重叠子问题**（不同分支会访问同一个子状态）。与回溯相比，DP 不枚举路径，只保存每个状态的最优值或方案数；与贪心相比，DP 会保留所有可能状态并比较，因此不要求局部选择一定安全。

### 6.1 动态规划的五个问题

拿到一道 DP 题，按顺序回答五个问题：

1. **状态定义**：`dp[i]` 或 `dp[i][j]` 表示什么？是前 i 个元素、以 i 结尾、容量为 j、还是区间 `[l, r]`？状态含义必须覆盖题目约束所需的全部信息。
2. **转移方程**：最后一步做了什么决策，从前哪些状态转移而来？例如「选第 i 个物品/不选」「以 i 结尾」「从 i-1、j-1 或 i、j-1 来」。
3. **初始化与边界**：空输入、长度为 0、未选物品、目标为 0 时的值是什么？求最小值的题要明确不可达状态用多大初值（通常 `INF`），求最大值时注意负权值场景不能全初始化成 0。
4. **计算顺序**：保证计算 `dp[i]` 时它依赖的状态已经算好；一维压缩时尤其要检查循环方向是否覆盖了旧值。二维 DP 通常按行、按区间长度递增或按容量递增。
5. **答案位置**：返回 `dp[n]`、`dp[n][W]`、所有状态的最大值，还是某个区间状态？例如 LIS 的答案是 `max(dp[i])`，背包答案是 `dp[n][W]`。

两种实现方式：

- **自顶向下（记忆化搜索）**：先写递归，遇到重复状态直接查表。优点是直观，只访问可达状态；代价是递归栈与哈希/数组查找开销，深递归可能溢出。
- **自底向上（递推填表）**：从基础状态开始循环填表。优点是循环简单、便于空间压缩、缓存友好；代价是需要明确顺序，某些状态初始化不当会算错。

两者在状态数 × 转移数相同的前提下复杂度同阶，差别在常数、空间和实现难度。下面各类模型都以自底向上为主，并在需要时说明压缩方式。

```mermaid
flowchart LR
    A["定义状态<br/>dp[i] / dp[i][j] 的含义"] --> B["写转移方程<br/>最后一步决策"]
    B --> C["确定初值与边界<br/>空、0、不可达"]
    C --> D["确定计算顺序<br/>依赖已算好"]
    D --> E["确定答案位置"]
    E --> F["检查能否滚动压缩<br/>旧值是否会被覆盖"]
    classDef step fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef check fill:#fef3c7,stroke:#b45309,color:#78350f
    class A,B,C,D,E step
    class F check
```

### 6.2 线性 DP：爬楼梯与打家劫舍

**70. 爬楼梯**：每次爬 1 或 2 阶，问爬到 n 阶的方法数。状态 `dp[i]` 表示爬到第 i 阶的方法数；最后一步要么从 `i-1` 跨 1 阶，要么从 `i-2` 跨 2 阶，因此 `dp[i] = dp[i-1] + dp[i-2]`，初始 `dp[0] = 1`、`dp[1] = 1`。由于只依赖前两个状态，可以压缩成两个变量，时间 O(n)，空间 O(1)。边界：`n <= 2` 时直接返回 `n`（题目 n 从 1 开始）。

**198. 打家劫舍**：不能偷相邻房间，求最大金额。状态 `dp[i]` 表示考虑前 i 个房间能偷到的最大金额；对第 i 个房间有两种选择：不偷，收益为 `dp[i-1]`；偷，则前一个房间不能偷，收益为 `dp[i-2] + nums[i]`。转移为 `dp[i] = max(dp[i-1], dp[i-2] + nums[i])`，初始 `dp[0] = 0`、`dp[1] = nums[0]`。同样可以只用 `prev2`、`prev1` 两个变量，时间 O(n)，空间 O(1)。**213. 打家劫舍 II** 是环形版本，分别考虑「不偷第一个」与「不偷最后一个」两个线性子问题取最大即可。

### 6.3 背包模型：0/1、完全与子集和

背包是 DP 中最常见的状态模型。给定物品重量与价值、背包容量，选择一组物品使价值最大：

- **0/1 背包**：每个物品最多选一次。二维状态 `dp[i][c]` 表示前 i 个物品容量 c 时的最大价值，转移为 `dp[i][c] = max(dp[i-1][c], dp[i-1][c-w_i] + v_i)`（容量足够时），初值全 0，答案 `dp[n][W]`。时间 O(nW)，空间 O(nW)。
- **完全背包**：每种物品可以选无限多次。递推可写成 `dp[i][c] = max(dp[i-1][c], dp[i][c-w_i] + v_i)`，右侧第二项来自本行，允许重复选当前物品。

一维数组压缩时的循环方向是最常见考点：

| 模型 | 一维转移 | 容量循环方向 | 原因 |
|---|---|---|---|
| 0/1 背包 | `dp[c] = max(dp[c], dp[c-w] + v)` | 从 W 递减到 w | `c-w < c` 尚未在当前物品循环中被更新，仍是上一行的值，保证每件物品只用一次 |
| 完全背包 | `dp[c] = max(dp[c], dp[c-w] + v)` | 从 w 递增到 W | `c-w` 已经被当前物品更新过，允许当前物品重复加入 |

如果 0/1 背包误用递增循环，`dp[c-w]` 可能已经包含当前物品，当前物品会被重复使用。代码实测中，单件物品 `(w=2, v=3)`、容量 4：正确的 0/1 一维倒序得到 3，错误的升序得到 6，恰好等于同一物品无限次使用的完全背包结果 6。

**416. 分割等和子集**：判断能否把数组分成两个和相等的子集。先求总和 `total`，若为奇数直接返回 `False`；否则问题等价于「是否存在子集和为 `total/2`」的 0/1 子集和问题。用布尔数组 `dp[s]` 表示和 s 是否可达，初始 `dp[0] = True`，每个元素 `x` 让容量从 `target` 递减到 `x` 更新 `dp[s] = dp[s] or dp[s-x]`。时间 O(n·target)，空间 O(target)。注意题目约束为正整数；若输入含负数，子集和目标问题需要重新建模。

**1049. 最后一块石头的重量 II**：每次选两块石头粉碎，若重量不同则留下差值；问最后可能的最小重量。等价于把石头分成两组，使两组和的差最小。设总和为 `total`，在 0/1 子集和里找到不超过 `total/2` 的最大可达和 `best`，答案就是 `total - 2 * best`。实现与 416 相同，只是最后要求最接近半和的可行值；时间 O(n·total/2)，空间 O(total/2)。

**322. 零钱兑换**：给定硬币面额和目标金额，求凑出目标的最少硬币数，硬币可重复使用，凑不出返回 -1。状态 `dp[x]` 表示凑出金额 x 的最少硬币数，`dp[0] = 0`，其余初始化为 `INF = amount + 1`（因为最多用 `amount` 枚 1 元硬币，任何超过 `amount` 的值都可视为无穷）；转移 `dp[x] = min(dp[x], dp[x - coin] + 1)`。实现上金额外层、硬币内层，保证 `dp[x - coin]` 先算好；时间 O(amount × 硬币种类)，空间 O(amount)。

**518. 零钱兑换 II**：给定面额与金额，求凑出金额的组合数（不同顺序视为同一种组合）。状态 `dp[x]` 表示金额 x 的组合数，`dp[0] = 1`；**硬币外层、金额内层递增**，`dp[x] += dp[x - coin]`，每个面额只在它之后的循环中使用，按面额顺序生成组合，避免把 `1+2` 与 `2+1` 算成两种。时间 O(amount × 硬币种类)，空间 O(amount)。

对比 322 与 518：两者都是完全背包形态，但一个是求最小值，一个是求方案数；求方案数时循环顺序决定「组合还是排列」。如果交换循环，把金额放外层、硬币放内层，`dp[x] += dp[x-coin]` 会把不同顺序都计入，得到的是排列数而不是组合数。

> 多重背包（每件物品有数量上限）可以用二进制拆分转成若干件 0/1 物品，或用单调队列优化到 O(nW)；混合背包按物品类型选择循环方向。这些变体在进阶题中出现，核心仍是对「每件物品使用次数」建模，本章不展开代码。

### 6.4 最长上升子序列：从 O(n²) 到 O(n log n)

**300. 最长上升子序列（LIS）**：给定整数数组，求最长严格递增子序列的长度（子序列不要求连续）。

**O(n²) 做法**：状态 `dp[i]` 表示以 `nums[i]` 结尾的最长上升子序列长度；对每个 i，枚举 j < i 且 `nums[j] < nums[i]`，用 `dp[j] + 1` 更新 `dp[i]`；答案为 `max(dp)`。时间 O(n²)，空间 O(n)。如果需要输出具体序列，额外保存 `parent[i]` 记录前驱，最后从最大值下标倒推并反转。

**O(n log n) 做法**：维护数组 `tails`，其中 `tails[k]` 表示「目前见过的、长度为 k+1 的上升子序列的最小结尾值」。处理新元素 x 时，在 `tails` 中二分找到第一个大于等于 x 的位置 `pos`（`bisect_left`），把 `tails[pos]` 替换为 x；若 `pos` 等于当前长度则追加。处理完后 `len(tails)` 就是严格 LIS 长度。

正确性直觉：`tails` 是单调递增的（严格 LIS 下），对于每个长度，结尾越小，后续越容易扩展，因此只保留最小结尾就足以代表这一长度的所有可能；用 x 替换 `tails[pos]` 不会破坏单调性，因为 `tails[pos-1] < x` 且 `tails[pos] >= x`，替换后仍满足 `tails[pos-1] < tails[pos]`。每个元素做一次 O(log n) 二分，时间 O(n log n)，空间 O(n)。

两个容易混淆的点：

- **`tails` 不一定是原数组的一个 LIS**：例如输入 `[2, 3, 1]`，处理 2 得到 `[2]`，处理 3 得到 `[2, 3]`，处理 1 替换第一个得到 `[1, 3]`；值 1 在原数组下标 2，值 3 在下标 1，顺序反了，所以 `[1, 3]` 不是原数组的子序列。要还原具体 LIS，需要像 `parent` 那样记录每个 `tails` 位置对应的原始下标，并在更新时把前驱指向 `tails_idx[pos-1]`，最后沿前驱回溯。本章代码给出可还原版本，本机验证 `lis_nlogn_restore` 的结果长度与长度值一致。
- **严格递增与非递减**：使用 `bisect_left` 找第一个 `>= x` 的位置，相等元素会替换而不延长，得到严格递增；若要求非递减（`nums[j] <= nums[i]` 也允许），应改用 `bisect_right` 找第一个 `> x` 的位置。对 `[7, 7, 7, 7]`，严格 LIS 长度为 1，非递减 LIS 长度为 4。

其他相关结论：最小非递增子序列覆盖数等于 LIS 长度（对偶形式）；求 LIS 方案数时可结合树状数组维护前缀最大值及计数；非严格 LIS 与区间 DP 都可在类似框架上扩展。

### 6.5 双序列 DP：LCS 与编辑距离

**1143. 最长公共子序列（LCS）**：给定两个字符串，求最长公共子序列长度。状态 `dp[i][j]` 表示 `s1[:i]` 与 `s2[:j]` 的 LCS 长度；初值 `dp[i][0] = dp[0][j] = 0`。转移：若 `s1[i-1] == s2[j-1]`，则 `dp[i][j] = dp[i-1][j-1] + 1`；否则 `dp[i][j] = max(dp[i-1][j], dp[i][j-1])`。答案是 `dp[m][n]`；时间 O(mn)，二维空间 O(mn)，可滚动到 O(min(m, n))。

一维滚动的实现要小心覆盖：对第 i 行、第 j 列，`dp[j]` 在更新前是上一行的 `dp[i-1][j]`，`dp[j-1]` 已经是本行的 `dp[i][j-1]`，而 `dp[i-1][j-1]` 需要单独用变量 `prev` 暂存更新前的 `dp[j]`。代码中的做法是：进入内层循环时 `old = dp[j]` 保存旧值，用 `prev`（上一列保存的旧值）作为 `dp[i-1][j-1]`，算完后令 `prev = old`。

**72. 编辑距离**：给定两个单词，允许插入、删除、替换三种操作，每次代价为 1，求把 `word1` 转换为 `word2` 的最少操作数。状态 `dp[i][j]` 表示把 `word1[:i]` 转成 `word2[:j]` 的最少操作数；初始化 `dp[i][0] = i`（删除 i 个字符）、`dp[0][j] = j`（插入 j 个字符）。转移：

- 若 `word1[i-1] == word2[j-1]`：`dp[i][j] = dp[i-1][j-1]`。
- 否则：`dp[i][j] = 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])`，三项分别对应删除 `word1` 当前字符、在 `word1` 中插入 `word2` 当前字符、替换当前字符。

时间 O(mn)，空间 O(mn) 或 O(min(m, n))。一维滚动时同样用 `prev` 保存旧行左上的值，并用 `old` 保存旧行当前列的值；若 `len(word1) < len(word2)` 先交换两者，使内层数组长度取较短的字符串。交换的合理性来自三种操作代价相同且互为逆操作，编辑距离对称；如果操作代价不同或只允许单向操作，交换前要先确认对称性。

**139. 单词拆分**：给定字符串与字典，判断能否把字符串拆成字典中的单词。状态 `dp[i]` 表示前缀 `s[:i]` 是否可拆分，`dp[0] = True`；枚举 i 和上一个切分点 `i - length`，若 `dp[i - length]` 为真且 `s[i - length:i]` 在字典中，则 `dp[i] = True`。用集合存字典，并记录字典中最长单词长度作为枚举上界，可以避免无意义的长切分。时间最坏 O(n²)（字符串切片本身也与长度相关，字典较长时按具体实现讨论），空间 O(n + 字典总长度)。也可以用 Trie 或 BFS 建图来优化前缀匹配，但核心状态仍是前缀可达性。

### 6.6 代码与边界

线性 DP 与零钱兑换：

```python
def climb_stairs(n):
    if n <= 2:
        return n
    prev, cur = 1, 2
    for _ in range(3, n + 1):
        prev, cur = cur, prev + cur
    return cur


def rob(nums):
    if not nums:
        return 0
    prev2, prev1 = 0, 0
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1


def coin_change(coins, amount):
    INF = amount + 1
    dp = [INF] * (amount + 1)
    dp[0] = 0
    for x in range(1, amount + 1):
        for coin in coins:
            if coin <= x:
                dp[x] = min(dp[x], dp[x - coin] + 1)
    return -1 if dp[amount] == INF else dp[amount]


def change(amount, coins):
    dp = [0] * (amount + 1)
    dp[0] = 1
    for coin in coins:
        for x in range(coin, amount + 1):
            dp[x] += dp[x - coin]
    return dp[amount]


if __name__ == "__main__":
    print("climb_stairs:", climb_stairs(5))
    print("rob:", rob([2, 7, 9, 3, 1]), rob([]))
    print("coin_change:", coin_change([1, 2, 5], 11), coin_change([2], 3), coin_change([1], 0))
    print("change:", change(5, [1, 2, 5]), change(3, [2]))
```

```text
climb_stairs: 8
rob: 12 0
coin_change: 3 -1 0
change: 4 0
```

背包、子集和与石头分堆：

```python
def knapsack_01(weights, values, capacity):
    n = len(weights)
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = weights[i - 1], values[i - 1]
        for c in range(capacity + 1):
            dp[i][c] = dp[i - 1][c]
            if c >= w:
                dp[i][c] = max(dp[i][c], dp[i - 1][c - w] + v)
    return dp[n][capacity]


def knapsack_01_1d(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for w, v in zip(weights, values):
        for c in range(capacity, w - 1, -1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[capacity]


def knapsack_complete_1d(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for w, v in zip(weights, values):
        for c in range(w, capacity + 1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[capacity]


def knapsack_01_wrong_ascending(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for w, v in zip(weights, values):
        for c in range(w, capacity + 1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[capacity]


def can_partition(nums):
    total = sum(nums)
    if total % 2 or total < 0:
        return False
    target = total // 2
    dp = [False] * (target + 1)
    dp[0] = True
    for x in nums:
        for s in range(target, x - 1, -1):
            dp[s] = dp[s] or dp[s - x]
    return dp[target]


def last_stone_weight_ii(stones):
    total = sum(stones)
    half = total // 2
    dp = [False] * (half + 1)
    dp[0] = True
    for x in stones:
        for s in range(half, x - 1, -1):
            dp[s] = dp[s] or dp[s - x]
    best = max(s for s in range(half + 1) if dp[s])
    return total - 2 * best


if __name__ == "__main__":
    print("knapsack_01:", knapsack_01([1, 3, 4, 5], [1, 4, 5, 7], 7),
          knapsack_01_1d([1, 3, 4, 5], [1, 4, 5, 7], 7))
    print("knapsack_complete:", knapsack_complete_1d([2], [3], 4))
    print("ascending on 0/1:", knapsack_01_wrong_ascending([2], [3], 4))
    print("can_partition:", can_partition([1, 5, 11, 5]), can_partition([1, 2, 3, 5]))
    print("last_stone:", last_stone_weight_ii([2, 7, 4, 1, 8, 1]),
          last_stone_weight_ii([31, 26, 33, 21, 40]))
```

```text
knapsack_01: 9 9
knapsack_complete: 6
ascending on 0/1: 6
can_partition: True False
last_stone: 1 5
```

LIS：

```python
import bisect


def lis_n2(nums):
    if not nums:
        return 0
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)


def lis_nlogn(nums):
    tails = []
    for x in nums:
        i = bisect.bisect_left(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)


def lis_nlogn_restore(nums):
    tails = []
    tails_idx = []
    parent = [-1] * len(nums)
    for i, x in enumerate(nums):
        pos = bisect.bisect_left(tails, x)
        if pos == len(tails):
            tails.append(x)
            tails_idx.append(i)
        else:
            tails[pos] = x
            tails_idx[pos] = i
        if pos > 0:
            parent[i] = tails_idx[pos - 1]
    if not tails:
        return []
    idx = tails_idx[-1]
    seq = []
    while idx != -1:
        seq.append(nums[idx])
        idx = parent[idx]
    return seq[::-1]


def lnds_nlogn(nums):
    tails = []
    for x in nums:
        i = bisect.bisect_right(tails, x)
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)


if __name__ == "__main__":
    nums = [10, 9, 2, 5, 3, 7, 101, 18]
    print("lis:", lis_n2(nums), lis_nlogn(nums), lis_nlogn_restore(nums))
    print("lis duplicates:", lis_nlogn([7, 7, 7, 7]), lnds_nlogn([7, 7, 7, 7]))
```

```text
lis: 4 4 [2, 3, 7, 18]
lis duplicates: 1 4
```

LCS、编辑距离与单词拆分：

```python
def lcs(s1, s2):
    m, n = len(s1), len(s2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]


def lcs_1d(s1, s2):
    if len(s1) < len(s2):
        s1, s2 = s2, s1
    dp = [0] * (len(s2) + 1)
    for ch1 in s1:
        prev = 0
        for j, ch2 in enumerate(s2, 1):
            old = dp[j]
            if ch1 == ch2:
                dp[j] = prev + 1
            else:
                dp[j] = max(dp[j], dp[j - 1])
            prev = old
    return dp[-1]


def edit_distance(word1, word2):
    m, n = len(word1), len(word2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if word1[i - 1] == word2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[m][n]


def edit_distance_1d(word1, word2):
    if len(word1) < len(word2):
        word1, word2 = word2, word1
    n = len(word2)
    dp = list(range(n + 1))
    for i, ch1 in enumerate(word1, 1):
        prev = dp[0]
        dp[0] = i
        for j, ch2 in enumerate(word2, 1):
            old = dp[j]
            if ch1 == ch2:
                dp[j] = prev
            else:
                dp[j] = 1 + min(dp[j], dp[j - 1], prev)
            prev = old
    return dp[n]


def word_break(s, word_dict):
    words = set(word_dict)
    n = len(s)
    max_len = max((len(w) for w in words), default=0)
    dp = [False] * (n + 1)
    dp[0] = True
    for i in range(1, n + 1):
        for length in range(1, min(i, max_len) + 1):
            if dp[i - length] and s[i - length:i] in words:
                dp[i] = True
                break
    return dp[n]


if __name__ == "__main__":
    print("lcs:", lcs("abcde", "ace"), lcs_1d("abcde", "ace"), lcs("abc", "def"))
    print("edit_distance:", edit_distance("horse", "ros"),
          edit_distance("intention", "execution"),
          edit_distance_1d("horse", "ros"), edit_distance_1d("intention", "execution"))
    print("word_break:", word_break("leetcode", ["leet", "code"]),
          word_break("applepenapple", ["apple", "pen"]),
          word_break("catsandog", ["cats", "dog", "sand", "and", "cat"]))
```

```text
lcs: 3 3 0
edit_distance: 3 5 3 5
word_break: True True False
```

对应的 Java 片段覆盖零钱兑换、LIS 与编辑距离：

```java
import java.util.Arrays;

public class LeetCodeDpDemo {
    static int coinChange(int[] coins, int amount) {
        int inf = amount + 1;
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, inf);
        dp[0] = 0;
        for (int x = 1; x <= amount; x++) {
            for (int coin : coins) {
                if (coin <= x) {
                    dp[x] = Math.min(dp[x], dp[x - coin] + 1);
                }
            }
        }
        return dp[amount] == inf ? -1 : dp[amount];
    }

    static int lisLength(int[] nums) {
        int[] tails = new int[nums.length];
        int len = 0;
        for (int x : nums) {
            int lo = 0, hi = len;
            while (lo < hi) {
                int mid = (lo + hi) >>> 1;
                if (tails[mid] < x) {
                    lo = mid + 1;
                } else {
                    hi = mid;
                }
            }
            tails[lo] = x;
            if (lo == len) len++;
        }
        return len;
    }

    static int editDistance(String word1, String word2) {
        int m = word1.length(), n = word2.length();
        int[][] dp = new int[m + 1][n + 1];
        for (int i = 0; i <= m; i++) dp[i][0] = i;
        for (int j = 0; j <= n; j++) dp[0][j] = j;
        for (int i = 1; i <= m; i++) {
            for (int j = 1; j <= n; j++) {
                if (word1.charAt(i - 1) == word2.charAt(j - 1)) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    dp[i][j] = 1 + Math.min(dp[i - 1][j],
                            Math.min(dp[i][j - 1], dp[i - 1][j - 1]));
                }
            }
        }
        return dp[m][n];
    }

    public static void main(String[] args) {
        System.out.println("coin_change: " + coinChange(new int[]{1, 2, 5}, 11)
                + " " + coinChange(new int[]{2}, 3));
        System.out.println("lis: " + lisLength(new int[]{10, 9, 2, 5, 3, 7, 101, 18}));
        System.out.println("edit_distance: " + editDistance("horse", "ros")
                + " " + editDistance("intention", "execution"));
    }
}
```

```text
coin_change: 3 -1
lis: 4
edit_distance: 3 5
```

### 6.7 状态模型、初值与循环顺序的边界

除了上面的线性 DP、背包、LIS、双序列 DP，LeetCode 高频 DP 还常出现这些状态模型，本书后续的图论与动态规划进阶会继续展开：

| 状态模型 | 状态含义 | 典型题 | 复杂度特征 |
|---|---|---|---|
| 一维/线性 | 前缀或下标 | 70 爬楼梯、198 打家劫舍、322 零钱兑换 | O(n)、O(nW) |
| 0/1 背包 | 前 i 件物品、容量 c | 416 分割等和子集、1049 石头分堆 | O(nW) 或 O(n·target) |
| 完全背包 | 面额/物品可复用 | 322 零钱兑换、518 零钱兑换 II | O(amount·k) |
| 序列双指针 DP | 以 i、j 结尾或前缀 | 300 LIS、1143 LCS、72 编辑距离 | O(n²) 或 O(mn) |
| 区间 DP | 区间 `[l, r]` | 516 回文子序列、312 戳气球、131 分割回文串的预处理 | O(n²) 到 O(n³) |
| 状态机 DP | 持有/不持有、冷却、交易次数 | 121/122/123/188 股票、309 含冷冻期 | O(n·状态数) |
| 树形 DP | 以节点为根的子树 | 337 打家劫舍 III、543 二叉树的直径 | O(n) |
| 状态压缩 DP | 二进制集合表示已访问/已选 | 旅行商问题、划分匹配 | O(2^n·n²) |

写 DP 时的边界与常见错误：

- **初值**：求最小值且状态可能不可达时，用大于任何合法答案的 `INF`，而不是 0；求最大值且元素可能为负时，不能用 0 初始化所有状态，否则会把「必须选」误当成「可以不选」；计数问题中 `dp[0]` 通常表示空方案，取 1。
- **循环方向**：0/1 背包倒序、完全背包正序；一维滚动数组的所有状态更新都要检查「右侧依赖是否被本轮提前覆盖」；区间 DP 按区间长度从小到大。
- **组合与排列**：计数类完全背包，硬币外层得到组合，金额外层得到排列；一维滚动只是空间优化，不改变循环嵌套顺序所表达的语义。
- **答案位置**：LIS 的答案是 `max(dp)` 而不是 `dp[n-1]`；编辑距离与 LCS 的答案是 `dp[m][n]`；完全背包最大值是 `dp[W]`；若题目问「至少」或「恰好」需确认初始状态。
- **空间与递归**：Python 大整数不会溢出，但 Java 的 DP 值要注意 `int` 与 `long`；记忆化搜索的递归深度等于状态链长度，长序列要改成递推；滚动数组降空间时不要牺牲可读性，优先保证正确。

## 7. 五类题型对照与选型

把五类题型放在一张表里，便于做题时快速筛选候选：

| 维度 | 双指针 | 滑动窗口 | 回溯 | 贪心 | 动态规划 |
|---|---|---|---|---|---|
| 典型输入 | 有序数组、链表、两端 | 连续子数组/子串 | 组合、排列、划分、棋盘 | 可排序的区间/序列 | 存在重叠子问题的最优/计数问题 |
| 核心问题 | 找配对、原地修改、判环 | 最长/最短/固定窗口 | 枚举全部合法方案 | 全局最优、最少操作 | 最优值、方案数、可行性 |
| 正确性依据 | 单调性排除候选 | 窗口状态可逆、收缩条件单调 | 决策树覆盖全部解且去重 | 交换论证/结构性质 | 最优子结构 + 状态转移无遗漏 |
| 常见复杂度 | O(n)（排序 O(n log n)） | O(n) | 输出敏感，常 O(2^n)、O(n!) | 排序 O(n log n) 或 O(n) | 状态数 × 转移数 |
| 不适用信号 | 无序且无法排序、没有单调性 | 含负数且窗口和不单调、非连续 | 只能求最优值且状态重叠 | 存在局部选择阻挡最优的反例 | 无重叠子问题或状态无法压缩 |
| 代表题 | 15 三数之和、11 盛水、141 环形链表 | 3 无重复子串、76 最小覆盖、209 最短子数组 | 46 全排列、78 子集、51 N 皇后、131 分割回文 | 55 跳跃、435 区间、122 股票 II、134 加油站 | 322 零钱、300 LIS、72 编辑距离、416 子集和 |

```mermaid
flowchart TB
    S["拿到一道题"] --> A{"值域/有序性<br/>是否支持两边夹"}
    A -- "是" --> T1["对撞双指针<br/>O(n)"]
    A -- "否" --> B{"是否连续区间<br/>且移除元素不破坏单调条件"}
    B -- "是" --> T2["滑动窗口<br/>O(n)"]
    B -- "否" --> C{"是否要输出所有<br/>组合/排列/方案"}
    C -- "是" --> T3["回溯 + 剪枝<br/>输出敏感"]
    C -- "否" --> D{"每一步局部最优<br/>能否证明全局最优"}
    D -- "能证明" --> T4["排序 + 贪心<br/>O(n log n)"]
    D -- "不能证明" --> E{"是否有重叠子问题<br/>与最优子结构"}
    E -- "是" --> T5["动态规划<br/>状态 + 转移"]
    E -- "否" --> T6["二分 / 哈希 / 树 / 图<br/>或暴力搜索"]
    classDef question fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef answer fill:#dbeafe,stroke:#1e40af,color:#1e3a8a
    classDef fallback fill:#e5e7eb,stroke:#374151,color:#111827
    class A,B,C,D,E,S question
    class T1,T2,T3,T4,T5 answer
    class T6 fallback
```

选型时的几个实践判断：

- **能用双指针就不用哈希**：如果数组已经有序且只求值或可接受排序，双指针 O(1) 额外空间；如果必须保留原下标且数组无序，哈希表更直接。
- **窗口问题先找单调性**：问自己「窗口内多一个元素/少一个元素时，违规程度是否只增不减」。若不是，比如子数组和可正可负，改用前缀和、单调队列或 DP。
- **回溯先想能否剪枝和去重**：如果题目只问最优值而不是所有方案，且状态可以合并，通常能用 DP 或记忆化搜索替代回溯；如果必须输出方案，回溯的复杂度主要由输出规模决定。
- **贪心先证明再编码**：没有交换论证就写贪心，很可能在隐藏样例上失败；证明不了时先写 DP 或暴力，再用随机对拍找反例。
- **DP 先定状态再优化空间**：先写出二维或完整状态保证正确，再考虑滚动数组或压缩维度；优化后必须重新检查循环顺序和边界。

## 8. 本机实测

本机环境为 Python 3.14.10、OpenJDK 25.0.4.1（`javac --release 21` 编译运行，确保 Java 代码只使用 JDK 21 可用的 API）。第 2 至第 6 节的每个 Python 代码块都单独执行，输出与代码块下方内嵌结果逐字一致；对应的两个 Java 类也分别编译并运行，输出如下：

```text
three_sum: [[-1, -1, 2], [-1, 0, 1]]
max_area: 49
coin_change: 3 -1
lis: 4
edit_distance: 3 5
```

第 6 节的输出还验证了背包循环方向的关键差异：单件物品 `(w=2, v=3)`、容量 4 时，0/1 背包倒序结果是 3，误用升序（在本例中等价于完全背包）的结果是 6；LIS 在 `[7, 7, 7, 7]` 上严格版本为 1、非递减版本为 4；编辑距离 `horse → ros` 为 3、`intention → execution` 为 5。

为了观察 O(n²) 与 O(n log n) 的差距，额外用固定随机种子生成 2000 个整数，比较朴素 LIS 与二分 LIS；并用 500×500 的随机字符串比较 LCS 的二维与一维滚动实现：

```python
import bisect
import random
import time


def lis_n2(nums):
    if not nums:
        return 0
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)


def lis_nlogn(nums):
    tails = []
    for x in nums:
        pos = bisect.bisect_left(tails, x)
        if pos == len(tails):
            tails.append(x)
        else:
            tails[pos] = x
    return len(tails)


def lcs(s1, s2):
    m, n = len(s1), len(s2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i - 1] == s2[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]


def lcs_1d(s1, s2):
    if len(s1) < len(s2):
        s1, s2 = s2, s1
    dp = [0] * (len(s2) + 1)
    for ch1 in s1:
        prev = 0
        for j, ch2 in enumerate(s2, 1):
            old = dp[j]
            if ch1 == ch2:
                dp[j] = prev + 1
            else:
                dp[j] = max(dp[j], dp[j - 1])
            prev = old
    return dp[-1]


if __name__ == "__main__":
    random.seed(42)
    data = [random.randint(1, 10**9) for _ in range(2000)]
    start = time.perf_counter()
    r1 = lis_n2(data)
    t1 = time.perf_counter() - start
    start = time.perf_counter()
    r2 = lis_nlogn(data)
    t2 = time.perf_counter() - start
    print("lis n=2000:", r1, r2, f"n2={t1:.4f}s nlogn={t2:.4f}s")
    s1 = "abcde" * 100
    s2 = "acebd" * 100
    start = time.perf_counter()
    r3 = lcs(s1, s2)
    t3 = time.perf_counter() - start
    r4 = lcs_1d(s1, s2)
    print("lcs 500x500:", r3, r4, f"time={t3:.4f}s")
```

```text
lis n=2000: 85 85 n2=0.0815s nlogn=0.0002s
lcs 500x500: 300 300 time=0.0207s
```

耗时随机器负载波动，关键是数量级：n = 2000 时朴素 LIS 约为二分的数百倍，符合 O(n²) 与 O(n log n) 的差距；LCS 的二维与滚动一维结果相同，滚动版额外空间为 O(min(m, n))。所有结果都与随机小数据上的暴力对拍一致，例如三数之和、最长无重复子串、最小覆盖子串、子集、0/1 背包、LIS、可还原 LIS、LCS 与编辑距离的随机测试均通过。

## 9. 常见误解

1. **「双指针只能用于有序数组」**：不准确。对撞指针对求和/配对依赖有序或单调性，但快慢指针可用于链表判环、原地去重、移动零，同向指针可用于合并有序数组、反转数组；要区分具体形态的前提。
2. **「三数之和只需外层去重」**：错误。外层跳过重复的 `nums[i]` 之外，找到合法三元组后还要跳过重复的 `left`、`right`；否则 `[0, 0, 0]` 之类的输入会输出重复三元组。
3. **「盛最多水的容器每一步随便移动一边都可以」**：错误。必须移动较短的一边；若移动较长边，宽度变小而高度仍受较短边限制，面积不会增加，还会漏掉以较短边为基础的更优解。
4. **「滑动窗口对所有子数组和问题都成立」**：错误。求「和至少为 target 的最短子数组」依赖元素非负，使窗口和随左指针右移单调不增；含负数时 `[2, -1, 3]`、target 3 就会让标准窗口返回 3 而漏掉长度 1 的 `[3]`。这类题应使用前缀和加数据结构。
5. **「滑动窗口一定 O(n)」**：不完整。左右指针各最多移动 n 次是基础，但每次状态更新与条件判断必须是 O(1) 或均摊 O(1)；如果每个窗口都重新扫描窗口内元素，或在无界字符集上比较整个频次表，复杂度会退化。
6. **「滑动窗口最短和最长可以共用同一段更新顺序」**：容易出错。最长合法窗口通常在恢复合法后更新答案，最短合法窗口通常在合法时收缩前更新答案；两者都要保证答案记录覆盖所有候选，不能只改 `while` 条件。
7. **「回溯复杂度一律 O(n!) 或 O(2^n)」**：不准确。排列、子集、组合、N 皇后、回文分割的解空间树不同，且复制路径、剪枝、去重会改变实际代价；复杂度应按状态空间节点数和输出规模分析。
8. **「回溯去重就是全局跳过重复值」**：错误。组合/子集类在每一层跳过与前一个相同且不是本层首个的元素；排列类用 `used` 配合排序，只有前一个相同值未使用时才跳过。全局禁用重复值会漏掉合法方案。
9. **「回溯收集路径可以直接 append(path)」**：错误。`path` 会在递归返回后被修改，结果中所有引用最终都指向同一份数据；必须复制，例如 `path[:]` 或 `list(path)`。
10. **「贪心只要局部看起来最优就对」**：错误。`[1, 3, 4]` 找零 6 的贪心反例和 0/1 背包的高性价比反例都说明：没有交换论证或结构保证，贪心可能得到次优解。
11. **「区间调度与射气球的判断条件相同」**：容易混淆。435 无重叠区间中端点相接不算重叠，扫描用 `start < end` 才计数；452 射气球中端点相接可被同一支箭覆盖，扫描用 `start > end` 才加箭。
12. **「跳跃游戏 II 的循环可以走到最后一个下标」**：容易多算一步。遍历到 `n - 2` 即可，因为最后一个位置不需要再起跳；若走到 `n - 1` 且 `n - 1 == current_end`，会错误地多加一次跳跃。
13. **「DP 的一维滚动怎么写都一样」**：错误。0/1 背包必须容量倒序，完全背包必须容量正序；双序列 DP 的滚动要暂存左上旧值；循环方向或暂存顺序写错会静默得到错误答案。
14. **「完全背包求方案数时循环顺序不影响结果」**：错误。硬币外层、金额内层统计组合数（518）；金额外层、硬币内层统计排列数。题目要求「组合」还是「顺序不同算不同」决定循环嵌套顺序。
15. **「零钱兑换 322 也可以用贪心每次取最大面额」**：错误。只对满足规范性质的硬币体系成立；任意面额（如 `[1, 3, 4]`）贪心会失败，必须用 DP 或先证明该体系满足条件。
16. **「LIS 的 tails 数组就是最长上升子序列」**：错误。对 `[2, 3, 1]`，tails 最终是 `[1, 3]`，但 1 在原数组末尾，3 在 1 之前，`[1, 3]` 不是原数组子序列；tails 只保证长度正确，还原具体序列需要额外记录下标与前驱。
17. **「LIS 的严格与非递减写法没有区别」**：错误。严格递增用 `bisect_left`（第一个 `>= x` 的位置），非递减用 `bisect_right`（第一个 `> x` 的位置）；对全相同数组，两者结果分别为 1 和 n。
18. **「编辑距离的插入、删除、替换三行可以随意合并」**：错误。对当前字符不相同的情况，`dp[i-1][j]`（删除 word1 当前字符）、`dp[i][j-1]`（插入 word2 当前字符）、`dp[i-1][j-1]`（替换）分别来自三个不同方向，取最小再加 1；漏掉或下标写错都会得到偏小或偏大的结果。
19. **「DP 求最小值时所有状态都可以从 0 初始化」**：错误。0 会把不可达状态当成代价为 0 的合法路径参与转移；求最小值且存在不可达状态时，应使用足够大的 `INF`，并在最终结果判断是否仍为 `INF`。
20. **「写完代码跑过样例就结束了」**：不够。LeetCode 高频题常隐藏重复值、空输入、单元素、全相同、无法达到目标、边界相接等情形；至少补充这些边界，并用随机小数据与暴力解对拍，尤其是双指针、回溯去重、贪心、DP 初始化和循环方向。

## 10. 小结与练习

小结：

- **双指针**的核心是单调性排除候选：对撞指针求和比较大小后移动一侧，快慢指针维持读写或追赶关系；三数之和的去重分外层与内层，盛水容器移动较短边，环形链表用两步与一步的相遇判定。
- **滑动窗口**的核心是连续区间与可逆状态：固定窗口首算前 k 项再做加减；可变窗口分为「最长合法扩张」与「最短合法收缩」两种更新时机；含负数时窗口和的单调性失效，要改用前缀和或单调队列。
- **回溯**的核心是决策树三动作与去重：`path` 做选择、递归向下、撤销恢复；子集/组合用 `start` 控制顺序，排列用 `used`；同层去重与剪枝必须保持完备性，复杂度按解空间树与输出规模分析。
- **贪心**的核心是证明局部选择安全：交换论证或结构性质成立时才可用；区间问题按右端点排序，端点相接的判定在两个题中方向相反；跳跃、股票、加油站、划分字母区间都依赖可达范围或区间边界的单调维护。
- **动态规划**的核心是状态定义与计算顺序：明确状态覆盖的信息、转移来源、初值与答案位置；0/1 背包倒序、完全背包正序，组合数与排列数取决于循环嵌套顺序；LIS 通过维护每个长度的最小结尾把 O(n²) 降到 O(n log n)，双序列 DP 通过暂存旧值把空间压到 O(min(m, n))。
- 五类题型并非互斥：两数之和可以是双指针或哈希；最短子数组既可能用窗口也可能用前缀和；组合求和可以用回溯枚举方案，也可以用背包 DP 求计数。做题先读约束和结构信号，再选择最易证明的方案，并用边界与对拍验证。

练习（面向知识运用，不涉及具体面试问答）：

1. 实现 167 两数之和的 Java 版本，要求返回 1 起始下标；再实现无序版本的两数之和（返回原下标），比较双指针加排序与哈希表在时间、空间和重复值处理上的取舍。
2. 给三数之和增加「返回所有四元组」的扩展（四数之和 18），思考外层两层循环与内层双指针如何去重，并分析复杂度。
3. 实现 76 最小覆盖子串的 Java 版本，用 `int[] need` 代替 `HashMap`（假设字符集为 ASCII），比较两种实现在字符集固定与不受限时的复杂度差异。
4. 给定含负数的数组与目标值 target，实现前缀和加哈希统计「和恰好等于 target 的子数组个数」，并说明为什么不能用标准滑动窗口。
5. 给 131 分割回文串增加记忆化：对相同 `start` 位置缓存剩余部分的分割方案列表，分析这样做是否真的减少时间，为什么输出规模大时仍然是指数级。
6. 实现 47 全排列 II 的两种去重方案（排序加 `used` 判断、每层 `seen` 集合），并用含重复值的随机数组与暴力去重结果对拍。
7. 用交换论证证明 435 无重叠区间按右端点排序的最优性，并构造一个「按左端点排序会得到更少区间」的反例。
8. 实现 518 零钱兑换 II 的两种循环顺序版本，分别输出组合数与排列数，用 `amount = 5, coins = [1, 2, 5]` 解释两者差异。
9. 实现 300 LIS 的 Python 与 Java 版本，要求既能返回长度也能还原一条具体 LIS；对同一个随机数组比较 O(n²) 与 O(n log n) 的耗时与结果长度。
10. 实现 72 编辑距离的 O(min(m, n)) 空间版本，并补充「只允许插入和删除（不允许替换）」的变体，比较它与 LCS 长度公式 `m + n - 2*lcs` 的关系。
