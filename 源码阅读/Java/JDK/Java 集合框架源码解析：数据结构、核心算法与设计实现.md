---
uid: 2026-12-31-0006
title: Java 集合框架源码解析：数据结构、核心算法与设计实现
type: concept
domain: 源码阅读
stack: java
topic: 集合框架/数据结构与算法
status: seed
created: 2026-12-31
updated: 2026-12-31
source:
  - "用户指派：将常用非并发 Java 集合的源码解析合为一篇，对照 OpenJDK 固定提交、Temurin 本机程序与 jdb 断点。"
  - "https://openjdk.org/jeps/180"
  - "https://openjdk.org/jeps/431"
  - "https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c"
  - "https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/man/java.md"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/jdk.jdi/share/man/jdb.md"
  - "https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/util/List.java"
  - "https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/HashMap.java"
  - "https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/ArrayDeque.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractCollection.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractList.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractSequentialList.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Collection.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Map.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Deque.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Queue.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/List.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Set.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SequencedCollection.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SequencedMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SortedMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Iterator.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ArrayList.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedList.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ArrayDeque.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/PriorityQueue.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedHashMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TreeMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedHashSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TreeSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Collections.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Arrays.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TimSort.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ComparableTimSort.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ImmutableCollections.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Objects.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Comparator.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/util/ArraysSupport.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ReverseOrderListView.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SequencedSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SortedSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/NavigableMap.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractQueue.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/reflect/AccessibleObject.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/lang/reflect/Field.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/NavigableSet.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/RandomAccess.java"
  - "https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ListIterator.java"
related:
  - "[[Java 集合框架]]"
  - "[[数组、链表与哈希表]]"
  - "[[树与堆]]"
  - "[[排序与查找]]"
tags:
  - domain/源码阅读
  - stack/java
  - type/concept
  - status/seed
---

# Java 集合框架源码解析：数据结构、核心算法与设计实现

往同一个桶连续放入九个不同的键。调试器停在 `HashMap.treeifyBin`，此时沿着 `next` 已经能数出九个节点，为什么 `size` 还是 8？换成 `computeIfAbsent` 写入，为什么只放八个键就能停在这里？

答案藏在几条语句的先后顺序里。读集合源码时，先把一次调用看成一组可以分开观察的动作：**定位元素，改变存储，修复结构，更新记账字段**。有时其中一步不需要做，有时一条看似只读的调用也会改变结构。本章把这些动作落到具体输入上，从数组的一个空槽，一直追到树的旋转和两个有序段的合并。

前置知识是 Java 泛型、引用与对象相等性、位运算、迭代器和基本的树结构。接口用法见 [[Java 集合框架]]。这里研究单线程下的常用实现，不展开并发集合，也不用一次运行的迭代顺序推断接口保证。

想从开头的问题入手，可以先读第 7、8 节，运行 `Bins`，再到第 15 节用 `Walk` 停在写入中途。想比较数组、链表和队列的搬移成本，可以连续读第 3 至 6 节。第 9 至 12 节用顺序和迭代串起各个容器，第 13、14 节转向排序与副本。各节列出的编译命令只依赖同目录中已给出的源文件。

## 1 从一次调用找到实际执行的类

### 1.1 先把源码和运行时对齐

主线是 [OpenJDK 25 Updates](https://github.com/openjdk/jdk25u)，标签 `jdk-25.0.4.1+1`，提交 `7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a`。除另注外，下文文件名和行号均指这个提交；集合类都在 `src/java.base/share/classes/java/util/`，内部辅助类 `ArraysSupport` 在同一源码根的 `jdk/internal/util/`。链接指向整份固定文件，按行号跳转后再按方法名复核重载。标为源码摘录的片段来自对应的 OpenJDK 文件，仅调整缩进；有文件名的完整实验程序另行编写。

本机主实验用 Linux 上的 Temurin `25.0.4.1+1-LTS`。发行版 `release` 文件的 `SOURCE` 指向 [Adoptium 合并提交](https://github.com/adoptium/jdk25u/commit/520406d871955300957ef01e406ac2acd0f9b75c)，不是上面的上游提交号。本次把 43 份上游 Java 源文件与本机 `lib/src.zip` 的对应文件逐字节比较，均相同。这只核对了所读文件，不表示两个仓库或整份二进制完全相同。第 5、15 节另列 8u 和 21 的对照依据。

有三种不同的证据。**接口约定**回答调用方可以依赖什么；**源码推导**回答这个版本走哪条分支；**本机实测**给出特定输入的输出或栈帧。源码里的数组长度、私有字段和阈值不能当成接口约定。

### 1.2 类型关系决定可以提什么问题

`Collection<E>` 把元素作为迭代单位。`Map<K,V>` 不继承它：键不能重复，值可以重复，一次映射还可以作为一个 `Entry` 被遍历。`keySet()`、`values()`、`entrySet()` 让同一份存储分别表现为键集合、值集合和映射集合。先选定观察单位，再追实现，比从包名列表逐个读类更容易找到入口。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart TD
  A[Collection] --> B[SequencedCollection]
  A --> C[Queue]
  A --> D[Set]
  B --> E[List]
  B --> F[Deque]
  C --> F
  B --> G[SequencedSet]
  D --> G
  H[Map] --> I[SequencedMap]
  I --> J[SortedMap]
  classDef base fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef order fill:#dcfce7,stroke:#15803d,color:#14532d
  class A,C,D,H base
  class B,E,F,G,I,J order
```

箭头从父接口指向子接口，只画了与本章有关的边。绿色表示有确定的遭遇顺序，即能定义首尾和反向遍历，不表示按元素大小排序。`Deque` 同时是 `Queue` 和 `SequencedCollection`，`LinkedList` 又同时实现 `List` 和 `Deque`。`PriorityQueue` 规定下一次取出的元素，却不保证遍历按优先级展开。读 [Deque.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Deque.java) 第 204 行、[List.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/List.java) 第 141 行 和 [SequencedSet.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/SequencedSet.java) 第 51 行 可以区分这几种关系。

### 1.3 视图怎样把同一次写入翻译成另一个位置

取 `ArrayList` 的反向视图，原表为 `[A, B]`，反向看是 `[B, A]`。现在对视图执行 `add("C")`。若把反向理解为创建了新数组，就无法解释为什么原表的第一个元素会变成 `C`。

在这个接收者上，`List.reversed()`（第 901 行）调用 `ReverseOrderListView.of`。[ReverseOrderListView.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ReverseOrderListView.java) 第 159 行 的无下标追加直接调用 `base.add(0, e)`。读已有元素时，视图下标 `i` 对应原表 `size - 1 - i`；插入时却是 `size - i`（第 316、337 行）。长度为 2 时只有两个元素位置，却有三个插入空隙。末尾空隙 `i = 2` 映射到原表的 `0`，少减的那个 1 正来自这里。

于是，反向视图上的尾插，在数组表上要把原有元素向右挪。相同接口动作未必有相同代价。`LinkedList` 还覆盖了 `reversed()`（第 1286 行），不能把本段的具体包装类推广给所有 `List`。

## 2 骨架实现：最少实现几个方法能得到什么

### 2.1 让调用栈自己暴露依赖

只实现一个可按位置读取的二元素列表，记录每次 `get` 收到的下标。下面的程序还会重放反向追加和键视图删除。所有程序放在同一个空目录，使用默认包。主实验的 `java`、`javac` 和 `jdb` 均来自同一套 JDK 25。

**`Routes.java`**

```java
import java.util.*;

class Routes {
    static class Pair extends AbstractList<String> {
        final List<Integer> reads = new ArrayList<>();
        public int size() { return 2; }
        public String get(int i) {
            reads.add(i);
            return List.of("A", "B").get(i);
        }
    }
    public static void main(String[] args) {
        var p = new Pair();
        System.out.println("found=" + p.contains("B") + " reads=" + p.reads);
        var a = new ArrayList<>(p);
        List<String> rev = a.reversed();
        rev.add("C");
        System.out.println("base=" + a + " reverse=" + rev);
        Map<String, Integer> m = new HashMap<>();
        m.put("A", 1); m.put("B", 2);
        m.keySet().remove("A");
        System.out.println("map=" + m);
    }
}
```

```bash
javac -g Routes.java
java Routes
```

```text
found=true reads=[0, 1]
base=[C, A, B] reverse=[B, A, C]
map={B=2}
```

第一行没有直接调用 `get`。从 [AbstractCollection.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractCollection.java) 第 104 行 的 `contains` 往下读，它向 `iterator()` 要一个游标，逐个比较，目标为 `null` 时单独判断。这里的 `iterator()` 由 `AbstractList` 提供；它的 `Itr.next()` 在 [AbstractList.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractList.java) 第 373 行 调用 `get(i)`，最后才动态分派到 `Pair.get`。所以检查 `B` 恰好读两次。如果没有覆盖写方法，`AbstractList.add(e)` 会委托 `add(size(), e)`，而骨架的按位置插入会抛 `UnsupportedOperationException`。接口上有该方法，不等于对象支持这项修改。

把同一句 `contains` 换到 `ArrayList`，第 275、287、290 行经 `indexOf` 进入 `indexOfRange`，直接扫数组，不必构造上面的骨架迭代器。两次查找都是线性扫描，但设置同一个断点只会抓到其中一条路径。

### 2.2 存储原语决定委托方向

`AbstractList` 适合直接按下标读取的骨架；[AbstractSequentialList.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractSequentialList.java) 第 88 行 反过来，从 `listIterator(index)` 取元素。假如把单次 `get(i)` 要从头走 `i` 步的链表直接套进前一种默认迭代器，遍历就可能付出 `0 + 1 + … + (n-1)` 次移动。顺序骨架让迭代器保留当前位置。实际的 `LinkedList` 还覆盖了 `get`，第 4 节会追到它自己的 `node`。

`AbstractMap` 用 `entrySet()` 作为核心原语。[AbstractMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/AbstractMap.java) 第 179 行 默认的 `get` 会遍历条目，`HashMap` 和 `TreeMap` 则各自覆盖它。第三行的删除也没有复制键：`HashMap.keySet()` 返回由原映射支撑的 `KeySet`，`KeySet.remove`（第 995 行）直接调原映射的 `removeNode`。删除键能确定要删除哪条映射，单独往这个键视图里添加键却没有提供值。这解释了为什么一个视图能支持删除而不支持插入。

## 3 ArrayList：从两个空数组追到一次搬移

### 3.1 空表为什么有两种起点

`size` 是当前元素个数，`elementData.length` 是已分配的槽数。只有半开区间 `[0, size)` 属于列表，不能用“找到第一个 `null`”来计算长度，因为列表本身允许 `null`。

[ArrayList.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ArrayList.java) 第 124 行 定义了两个不同的空数组对象。无参构造器把字段指向 `DEFAULTCAPACITY_EMPTY_ELEMENTDATA`，显式传 `0` 的构造器则使用 `EMPTY_ELEMENTDATA`。二者长度相同，身份不同。`add(E)` 在第 495 行递增 `modCount`，把元素、数组和旧长度交给私有 `add`；只有旧长度等于槽数才调用 `grow()`。这是单次追加路径，不能由此推出每次 `add` 都会分配数组。

`grow(int)` 第 233–238 行的源码摘录：

```java
int oldCapacity = elementData.length;
if (oldCapacity > 0 || elementData != DEFAULTCAPACITY_EMPTY_ELEMENTDATA) {
    int newCapacity = ArraysSupport.newLength(oldCapacity,
            minCapacity - oldCapacity, /* minimum growth */
            oldCapacity >> 1           /* preferred growth */);
    return elementData = Arrays.copyOf(elementData, newCapacity);
```

分支条件故意比较数组对象。默认空表第一次单个追加走另一支，分配 `max(10, minCapacity)`；显式容量 0 则走上面这一支。[ArraysSupport.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/jdk/internal/util/ArraysSupport.java) 第 897 行 的 `newLength` 在普通范围内取 `旧长度 + max(最少增长量, 偏好增长量)`。因此从 0 至少得长 1；从 10 至 15，再从 15 至 22，右移取整。一次加入一大批元素时最少增长量可能更大；超过软上限或计算溢出时还会转入 `hugeLength`。把公式记成“永远乘 1.5”会在三个地方出错。

### 3.2 从 `[A, B, C]` 变成 `[A, X, C]`

这次从 `new ArrayList<>(List.of("A", "B", "C"))` 出发，当前实现的后备数组恰好长 3。`add(1, "X")`（第 510 行）先检查插入位置，允许 `index == size`。容量不足，先复制到长 4 的数组。接着才发生第二次搬移：`arraycopy` 的源起点为 1，目标起点为 2，长度为 `3 - 1 = 2`。两次复制的目的不同，扩容解决“有没有空间”，右移解决“空间在哪里”。

```text
原表                   A B C       size=3
扩容后                 A B C ·     size=3
同一数组内右移         A B B C     size=3
写入 X 并更新长度      A X B C     size=4
remove(2) 后           A X C ·     size=3
```

`·` 表示空引用。`remove(int)` 先保存要返回的旧值，再调用第 720 行的 `fastRemove`。本例把 `C` 左移一格，最后执行 `es[size = newSize] = null`。若只缩小 `size`，数组仍然可能保留对已移出元素的引用；清空槽只是去掉这一条引用，不等于强制回收。数组本身也没有缩回 3。

一次中间插入要移动 `size - index` 个引用，删除则最多移动 `size - index - 1` 个。连续尾插时搬移分散在容量增长的少数时刻，几何增长使前面搬过的引用数总计与最终长度同阶，所以摊还为常数。这个结论不消除某一次扩容的线性成本。第 6 节的 `Slots` 会实际读取长度变化和删除后的槽。

## 4 LinkedList：先找到空隙，再重接节点

### 4.1 下标和节点是两种不同的输入

`LinkedList` 持有 `first`、`last`、`size`，节点以 `prev` 和 `next` 相连。看 [LinkedList.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedList.java) 第 518 行 的 `add(index, element)`：插在 `size` 处时没有后继，直接 `linkLast`；否则先 `node(index)`，再 `linkBefore(element, succ)`。若列表有 8 项，查下标 6 并不从头走 6 步。第 578 行比较 `index < (size >> 1)`，本例从下标 7 的尾节点反向走 1 步。

因此，按下标找到已有节点最少要走 `min(i, n - 1 - i)` 条边；真正的插入只涉及局部引用。把“已知节点的重连是常数时间”直接说成“链表按位置插入都是常数时间”，漏掉了入口参数的区别。

### 4.2 为什么连插两次没有把顺序颠倒

把列表设为 `[A, D]`，创建 `listIterator(1)`。游标在 `A` 和 `D` 之间，字段 `next` 指着 `D`。第 954 行的 `ListItr.add` 用这个 `next` 作后继，不再调用 `node`。第一次插入 `B`，第二次插入 `C`，每次都在同一个 `D` 前面操作，但第二次读到的 `D.prev` 已经是 `B`。

```text
                  next
                   ↓
A  ←────────────→  D
A  ↔  B  ←──────→  D
A  ↔  B  ↔  C  ↔  D
              ↑
           游标空隙
```

具体看第 167 行 `linkBefore`：先保存旧前驱，构造同时指向前驱和后继的新节点，更新后继的 `prev`，再把前驱的 `next` 指向新节点；没有前驱就改 `first`。`size` 和列表的修改计数随之增加。迭代器更新自己的 `nextIndex` 和预期计数，清掉 `lastReturned`。此时 `previous()` 返回 `C`，不是 `D`；若直接 `remove()` 而没有先成功取出元素，则不满足删除的状态条件。

删除的对称性在第 221 行 `unlink`：接通两侧，必要时改首尾，并清除旧节点上的元素和连接。`ListItr.remove` 还要辨别刚才是向前还是向后取的元素：若 `next` 恰好是被删的节点，就让它指向保存好的后继；否则把 `nextIndex` 减一。两次调用的目标都是让下一次遍历不跳项。

## 5 ArrayDeque：绕回零点以后怎样扩容

### 5.1 先分清三种长度

`new ArrayDeque<>(3)` 中的 3 是希望至少能容纳的元素数，不是私有数组的长度。[ArrayDeque.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ArrayDeque.java) 第 188 行 在这个输入下分配 4 个槽。正常方法返回时，`head` 指队首，`tail` 指下次尾插的空槽；元素数由二者的环形距离得到。空队列的两个下标相等，正常满载前还留一个空槽。

`offer` → `offerLast` → `addLast` 在尾槽写入，再调用 `inc`。`inc` 先加一，到数组长度就回零；`addFirst` 反过来先对头下标做 `dec` 再写入。`pollFirst` 读取头槽，非空才清槽并推进头。这里 `null` 同时参与内部空槽判定和空队列的返回约定，插入 `null` 会被拒绝。`removeFirst` 则把空结果转成 `NoSuchElementException`。

### 5.2 扩容时到底搬了哪一段

顺次加入 `A B C`，取出 `A`，再加 `D`。此时 `head = 1, tail = 0`。再放 `E`，写完下标 0 并推进尾指针的瞬间，两个下标都为 1。这次相等却不是空：`elements[head]` 里还有 `B`。第 137 行 `grow` 就在此时被调用。

```text
                      0 1 2 3 4 5 6 7 8 9
加入 D 后             · B C D               head=1 tail=0
加入 E 后，增长前     E B C D               head=1 tail=1
复制再挪动高段后      E · · · · · · B C D   head=7 tail=1
逻辑读取顺序                        B C D → E
```

旧长度小于 64 时，候选增量为 `oldCapacity + 2`，本例新长度是 `4 + 6 = 10`，不是 8。`Arrays.copyOf` 先保留原下标，再把旧区间 `[1, 4)` 挪到 `[7, 10)`，清掉空出的槽，`head` 增 6，`tail` 不变。旧长度至少为 64 时偏好增量改为旧长度右移一位，批量需要更多空间和极限容量另有分支。删除中间元素的 `delete(i)`（第 604 行）又是另一种移动：比较前后两段距离，移动较短一侧，平手时移动尾侧。两端操作的摊还成本不代表按值删除也便宜。

### 5.3 同一个 class 文件跑两套 JDK

对照 [OpenJDK 8u 的 ArrayDeque](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/ArrayDeque.java)，标签 `jdk8u504-b01`，提交 `4efe36434f44bafb854e602ccbbe1b5696fce1a2`。第 118–164 行的最小初始长度为 8，`calculateSize` 保持二次幂，尾下标用掩码回绕，满时 `doubleCapacity` 分两段拷贝。不要把这份代码中的位运算直接移植到长度为 10 的数组上。

**`Ring.java`**

```java
import java.util.ArrayDeque;
import java.lang.reflect.Field;

class Ring {
    static Object read(ArrayDeque<?> q, String name) throws Exception {
        Field f = ArrayDeque.class.getDeclaredField(name);
        f.setAccessible(true);
        return f.get(q);
    }
    static void show(ArrayDeque<?> q) throws Exception {
        int n = ((Object[]) read(q, "elements")).length;
        System.out.println(n + ":" + read(q, "head") + ":" + read(q, "tail") + " " + q);
    }
    public static void main(String[] args) throws Exception {
        ArrayDeque<String> q = new ArrayDeque<>(3);
        q.addLast("A"); q.addLast("B"); q.addLast("C");
        q.removeFirst(); q.addLast("D");
        show(q);
        q.addLast("E");
        show(q);
    }
}
```

下文的 `--add-opens` 仅为让隔离实验进程读取 `java.util` 的私有字段，不改 JDK 或应用配置。将 `J8` 设为本机 JDK 8 根目录；未装 8 时可只跑前两行。用 25 的编译器生成 8 兼容字节码，避免把编译器选择和运行库选择混在一起。

```bash
javac --release 8 -g Ring.java
java --add-opens=java.base/java.util=ALL-UNNAMED Ring
"$J8/bin/java" Ring
```

```text
4:1:0 [B, C, D]
10:7:1 [B, C, D, E]
8:1:4 [B, C, D]
8:1:5 [B, C, D, E]
```

每行前三项是 `数组长度:head:tail`。前两行来自 25，后两行来自 Temurin `1.8.0_504-b01`。逻辑队列相同，8u 连一次扩容都没有触发；8u 满时的两段复制在这里属于源码推导，不是这两行输出直接观测到的结果。

## 6 PriorityQueue：有序的是堆顶，不是数组

### 6.1 让一个空位向上或向下移动

`ArrayDeque` 和 `PriorityQueue` 都能接受 `offer`，但后者不保存入队次序。[PriorityQueue.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/PriorityQueue.java) 第 323 行 先拒绝 `null`，容量不够才增长，然后以旧 `size` 为初始空位调用 `siftUp`，最后更新长度。堆按完全二叉树的层次放进数组，最小堆要求父节点不大于任何一个孩子。两个孩子之间不要求有序。

依次放入 `1, 4, 3, 7, 6`，这些元素都不必上浮。第六个元素 `2` 先拿到空位 5，父下标是 `(5 - 1) >>> 1 = 2`。父值 3 大于 2，把 3 下移到 5，空位到了 2；再看父值 1，不必再移，把 2 写到 2。这个过程保留待放元素，不需要在每一层做完整交换。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart TD
  A[0 : 1] --> B[1 : 4]
  A --> C[2 : 2]
  B --> D[3 : 7]
  B --> E[4 : 6]
  C --> F[5 : 3]
  classDef slot fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef move fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef top fill:#fef3c7,stroke:#b45309,color:#78350f
  class B,D,E slot
  class C,F move
  class A top
```

节点格式为“下标 : 值”。绿色标出刚改变的两个槽，黄色是下一次要移除的堆顶。按下标读到的 4 在 2 之前，这没有破坏堆序。

`poll`（第 571 行）保留根值 1，取出末项 3，清旧尾槽，把逻辑长度缩到 5。自然序分支直接调用 `siftDownComparable`。根的左右孩子是 4 和 2，必须先选出较小的 2 来填根；此时空位 2 已经是叶子，放下 3。第 686 行以 `k < (n >>> 1)` 判断是否还有孩子，左下标是 `2*k + 1`，右孩子还要单独判界。传入比较器时，上浮与下沉走 `UsingComparator` 版本；比较相等的元素没有先进先出保证。

### 6.2 建堆、查找和取出不是同一类工作

普通无序集合构造路径经 `initFromCollection` 到 `heapify`（第 725 行），从 `floor(n/2) - 1` 向前下沉。叶子不做事，高度至少为 `h` 的节点数至多约为 `n / 2^h`，把各层最多能走的步数相加是线性的。逐个 `offer` 则可能花 `O(n log n)`。已满足特定顺序的来源有专门的构造分支，不能把所有构造器归为一条路径。

读堆顶是常数时间，单次上浮或下沉最多走树高，扩容时还要另算数组复制。`remove(Object)` 先线性找位置，定位后 `removeAt` 用末项填洞，先试下沉，若没有下移还可能上浮。堆序只限制祖先与子孙，不能像搜索树一样用一次比较排除整侧子树。

### 6.3 同时观察数组长度、链表游标和堆序

**`Slots.java`**

```java
import java.util.*;
import java.lang.reflect.Field;

class Slots {
    static Object[] data(ArrayList<?> a) throws Exception {
        Field f = ArrayList.class.getDeclaredField("elementData");
        f.setAccessible(true);
        return (Object[]) f.get(a);
    }
    static String growth(ArrayList<Integer> a, int n) throws Exception {
        int cap = data(a).length;
        var out = new StringJoiner(",").add("" + cap);
        for (int i = 0; i < n; i++) {
            a.add(i);
            if (data(a).length != cap) {
                cap = data(a).length;
                out.add("" + cap);
            }
        }
        return out.toString();
    }
    public static void main(String[] args) throws Exception {
        System.out.println("capacity default=" + growth(new ArrayList<>(), 16)
                + " zero=" + growth(new ArrayList<>(0), 5));
        var a = new ArrayList<>(List.of("A", "B", "C"));
        a.add(1, "X");
        a.remove(2);
        System.out.println("list=" + a + " spare=" + data(a)[a.size()]);
        var l = new LinkedList<>(List.of("A", "D"));
        var it = l.listIterator(1);
        it.add("B"); it.add("C");
        System.out.println("gap=" + l + " prev=" + it.previous());
        var q = new PriorityQueue<Integer>();
        for (int v : new int[]{1, 4, 3, 7, 6, 2}) q.offer(v);
        System.out.println("heap=" + Arrays.toString(q.toArray()));
        int first = q.poll();
        System.out.println("poll=" + first + " rest=" + Arrays.toString(q.toArray()));
        var rest = new ArrayList<Integer>();
        while (!q.isEmpty()) rest.add(q.remove());
        System.out.println("order=" + rest);
    }
}
```

```bash
javac -g Slots.java
java --add-opens=java.base/java.util=ALL-UNNAMED Slots
```

```text
capacity default=0,10,15,22 zero=0,1,2,3,4,6
list=[A, X, C] spare=null
gap=[A, B, C, D] prev=C
heap=[1, 4, 2, 7, 6, 3]
poll=1 rest=[2, 4, 3, 7, 6]
order=[2, 3, 4, 6, 7]
```

第一行只在容量变化时记一次。后两次堆快照用 `toArray()`，因为该版本第 410 行直接复制有效数组区间。最后一行才是取出顺序；不能要求其他实现也用相同的内部数组排列。

## 7 HashMap：从键的散列值追到桶内的一条映射

### 7.1 三个数不要混在一起

先区分键给出的原始 `hashCode`、节点保存的扰动值 `hash` 和本次查表的下标 `index`。[HashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java) 第 336 行 的源码摘录：

```java
static final int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
}
```

右移采用无符号补零，高 16 位混入低 16 位。容量为 16，掩码 `n - 1` 只保留低四位。取两个原始值 `0x00000001` 与 `0x00010001`，不扰动时两者都落在 1；扰动后分别为 `0x00000001` 与 `0x00010000`，下标变成 1 和 0。它能让高位差异参与小表的定位，却不能让本来完全一样的散列值分开。`null` 的扰动值为 0，普通键也能落入 0 号桶。

`Node`（第 281 行）保留 `hash`、`key`、`value`、`next`。下标随着数组容量变化而变化，节点保留的是上一步的 `hash`。如果插入后修改了参与键散列的字段，即使拿同一个对象查找，也可能因为定位到了另一桶，或缓存的散列比较先失败而查不到。原节点还在，表也不会因字段赋值收到重新定位的通知。

### 7.2 `put` 的四种去向

`put(k,v)`（[HashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java) 第 619 行）计算扰动值，再以 `onlyIfAbsent=false, evict=true` 调用 `putVal`。这个方法里第一个 `resize` 可能只是第一次分配数组；先有数组，才谈得上下标。跟踪 `p` 和 `e` 比记分支个数更有用：`p` 是当前考察的节点，`e` 非空时表示找到了已经存在的映射。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart TD
  A[putVal 定位桶] --> B{桶为空吗}
  B -->|是| C[新建桶首]
  B -->|否| D[查桶首和后续节点]
  D --> E{命中旧键吗}
  E -->|是| F[旧值与访问钩子]
  E -->|否| G[接入节点并调整桶]
  C --> H[记账并检查阈值]
  G --> H
  H --> I[调用插入钩子]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef add fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef hit fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B,D,E path
  class C,G,H,I add
  class F hit
```

桶空时直接挂新节点。桶非空，先比较首节点：散列一致，再看键是否同一引用，或传入的非空键是否 `equals` 旧键。首节点没有命中时，树桶进入 `putTreeVal`，普通桶则沿 `next` 查到相等键或链尾。只有确认没有旧键才插入。图中绿色路径汇合在计数处，黄色路径提前返回。

第 660 行附近的旧键分支保存 `oldValue`，按 `onlyIfAbsent` 与旧值是否为空决定是否覆盖，然后调用 `afterNodeAccess` 并返回旧值。这里不替换原键对象，普通 `HashMap` 也不增加 `size`。`putIfAbsent` 复用这条路径，已映射到 `null` 时仍可能写入。`put` 返回 `null` 本身不能区分“新映射”和“旧值为 null”。

### 7.3 读路径为什么先单独检查桶首

`get` → `getNode`（第 574 行）先排除无表或空桶，再直接比较桶首。一个只有一项的桶至此已经有答案。若还有 `next`，树桶走 `getTreeNode`，链桶逐项比对。`get` 取节点的值，`containsKey` 问是否存在节点。因此 `put("A", null)` 后，`get("A")` 与 `get("B")` 都能返回 `null`，但两个 `containsKey` 结果不同。

阅读 `Map` 的默认方法时还要回到具体类检查覆盖。例如 `HashMap.computeIfAbsent` 在第 1196 行单独实现了查找和写入，没有在尾部简单调用 `put`。这正是下一节两次实验结果不同的原因。

## 8 HashMap：扩容、树化和退化各由谁触发

### 8.1 一个字段为什么既能表示容量又能表示阈值

默认构造完成时，`table` 还没有分配。第一次 `put` 调 `resize`，默认容量为 16，默认负载因子为 0.75，常规扩容阈值为 12。若用 `new HashMap<>(13)`，构造器先通过 `tableSizeFor`（第 377 行）向上取整到二次幂 16，暂存在 `threshold`。第一次分配时 `oldCap == 0` 且 `oldThr > 0`，第 698 行把这个 16 取作数组长度，接着重新计算阈值为 12。观察 `threshold` 前，先问表是否已经存在。

`HashMap.newHashMap(13)` 表达的是预计要存 13 条映射。第 2564、2581 行先算 `ceil(13 / 0.75) = 18`，构造器再取整为 32；正常分配后阈值为 24。这避免了因第 13 条普通插入超过 12 而增长，不保证病态碰撞下绝不增长。表达到 `1 << 30` 时还有容量上限分支；阈值翻倍也有旧容量和新容量的前提。

### 8.2 扩容为什么只多看一位

假设旧长度 `n = 64`，新长度 `2n = 128`。写出两张表的掩码：

```text
旧掩码       00 111111     hash &  63
新掩码       01 111111     hash & 127
多出的位     01 000000     hash &  64
```

原来同在 `j` 桶的节点，低六位相同。增加的位要么是 0，要么是 64，所以新位置只有 `j` 或 `j + 64`。例如扰动值 1、65、129、193 原来都在桶 1，扩容后 1 和 129 留在 1，65 和 193 转到 65。目的不是重新调用一次每个键的 `hashCode`。

[HashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java) 第 713 行 扫描旧表，取下非空桶并清空原槽。单节点直接按新掩码放置；普通链用 `loHead/loTail` 与 `hiHead/hiTail` 分两条尾接链。先保存旧 `next`，再改连线，最后两条尾巴各自断开。这个顺序既保住未处理的后继，也避免新链尾误连到另一组。下图只描述普通链的这一轮拆分。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart TD
  A[1、65、129、193] --> B{从右数第七位}
  B -->|等于 0| C[低位组 1 129]
  B -->|等于 1| D[高位组 65 193]
  C --> E[新桶 1]
  D --> F[新桶 65]
  classDef path fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef low fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef high fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B path
  class C,E low
  class D,F high
```

组内保留链的相对顺序，不代表整张表承诺插入序。另一个容易漏掉的成本是扫描桶数组：`HashIterator`（第 1582 行）在桶间寻找下一条非空链，遍历整张非空表要考虑容量和元素数。预留大量空槽会影响这种遍历。

### 8.3 到底是第八个还是第九个

先固定条件：空表开始，容量参数 64，所有键互不相等且 `hashCode` 都为 1，映射函数返回非空值，只有单线程写入。看 `putVal` 第 647–651 行的源码摘录：

```java
for (int binCount = 0; ; ++binCount) {
    if ((e = p.next) == null) {
        p.next = newNode(hash, key, value, null);
        if (binCount >= TREEIFY_THRESHOLD - 1) // -1 for 1st
            treeifyBin(tab, hash);
```

已有 8 个节点时，从首节点走到最后一个节点要跨 7 条边。尾部那次循环的 `binCount` 是 7，刚好达到 `TREEIFY_THRESHOLD - 1`。注意先执行 `p.next = ...`，再调用 `treeifyBin`。此时新节点已可达；要等这个调用回来，才在第 668–671 行执行下面的记账逻辑：

```java
++modCount;
if (++size > threshold)
    resize();
afterNodeInsertion(evict);
```

这就是开头的 `size == 8`。此刻方法还没有执行完，外部正常拿到返回结果时已是 9。不要拿中间断点上的局部不一致推断这张表最终丢了元素。

改走 `computeIfAbsent`，[HashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java) 第 1213 行 开始的循环对每一个未命中的节点递增计数，包括末节点。已有 7 个节点时循环结束恰好数到 7。计算成功后，第 1241 行把新节点接在链首，而非链尾，然后用同一个阈值判断。因此第 8 个就能进入 `treeifyBin`。若已有非空值，函数不会执行；计算结果为 `null` 时不创建新映射。映射函数对当前表做结构修改还可能触发 `modCount` 检查，不能把这个检查当成失败后撤销副作用的事务。

最后看 `treeifyBin` 自己。第 764 行先看表长是否小于 `MIN_TREEIFY_CAPACITY = 64`，小表优先扩容，**不会在同一次调用里扩完再回头树化**。从 16 出发、相同散列一直没有分散时，第 9 次 `put` 扩到 32，第 10 次扩到 64，第 11 次才真正建树。这一路发生的增长与全表负载阈值是两个入口。

### 8.4 树桶还保留链，树高也不等于每次查找的访问节点数

第 767 行开始，`replacementTreeNode` 把普通节点换成带树链接的节点，先接好 `prev/next`，再由 `TreeNode.treeify`（第 2072 行）逐个插入树、调整平衡、把根调到桶首。`TreeNode` 继承 `LinkedHashMap.Entry`，除了树的 `parent/left/right/red`，还要区分桶内的 `prev/next` 与有序映射的 `before/after`。沿桶链迭代并不是对树做中序遍历。

树内先比完整扰动值。扰动值相同且键不等时，能识别兼容的自然顺序并得到非零比较结果，才可以据此选择一侧。第 345 行的 `comparableClassFor` 对 `String` 有快速路径，其他情况会检查类直接声明的泛型接口中是否有 `Comparable<自身类型>` 这样的参数化类型；`compareComparables` 还检查另一对象的运行时类。下面的 `Key implements Comparable<Key>` 符合这条路径，`Flat` 则不符合。建树时仍分不开，可以用 `tieBreakOrder` 给节点安排位置。查找时却不能仅凭另一个等价对象的身份散列决定位置；相等的查询键可能不是原对象。

[引入树桶的 JEP 180](https://openjdk.org/jeps/180) 说明了用平衡树改善高碰撞性能的目标，特别提到了可比较的键。进一步读 `TreeNode.find`（第 2018–2042 行），当散列相同、两侧都在、无法通过比较缩小范围时，会先查右子树，没找到再查左边。**树的高度是对数级，并不意味着这样的查找只走一条根到叶的路径。** 下面用完全同散列、没有实现 `Comparable` 的键统计一次失败查询的 `equals` 调用次数，不测耗时。

### 8.5 把同一个树桶拆成六个和七个节点

实验用两个独立维度控制触发条件。先把 6 个散列值为 1 的键和 7 个为 65 的键放进容量 64 的同一桶。再放入散列值 2 至 36 的 35 个填充键，使总数恰好是 48。最后用第 49 个键触发增长。这样能在一次迁移中同时观察退化与保留，不必根据对象打印顺序猜测桶形态。

`Bins.field` 只读字段。它向父类寻找字段，是因为树节点的 `next` 并不声明在 `TreeNode` 本身。下面文件还会被 `Drop`、`Orders` 和 `Checks` 复用。

**`Bins.java`**

```java
import java.util.*;
import java.lang.reflect.Field;

class Bins {
    record Key(int id, int code) implements Comparable<Key> {
        public int hashCode() { return code; }
        public int compareTo(Key k) {
            int c = Integer.compare(id, k.id);
            return c != 0 ? c : Integer.compare(code, k.code);
        }
    }
    static Object field(Object obj, String name) throws Exception {
        for (Class<?> c = obj.getClass(); c != null; c = c.getSuperclass()) {
            try {
                Field f = c.getDeclaredField(name);
                f.setAccessible(true);
                return f.get(obj);
            } catch (NoSuchFieldException skip) { /* 继续查找父类 */ }
        }
        throw new NoSuchFieldException(name);
    }
    static Object[] table(HashMap<?, ?> m) throws Exception {
        return (Object[]) field(m, "table");
    }
    static String bin(Object head) throws Exception {
        int n = 0;
        for (Object p = head; p != null; p = field(p, "next")) n++;
        return head.getClass().getSimpleName() + "/" + n;
    }
    static int firstTree(int cap, boolean compute) throws Exception {
        var m = new HashMap<Key, Integer>(cap);
        for (int i = 1; i <= 20; i++) {
            var k = new Key(i, 1);
            if (compute) m.computeIfAbsent(k, Key::id);
            else m.put(k, i);
            if (bin(table(m)[1]).startsWith("TreeNode/")) return i;
        }
        throw new AssertionError();
    }
    static void show(HashMap<Key, Integer> m) throws Exception {
        Object[] t = table(m);
        System.out.println("size=" + m.size() + " cap=" + t.length
                + " threshold=" + field(m, "threshold") + " 1:" + bin(t[1])
                + (t.length > 65 ? " 65:" + bin(t[65]) : ""));
    }
    static void split() throws Exception {
        var m = new HashMap<Key, Integer>(64);
        for (int i = 1; i <= 13; i++) m.put(new Key(i, i <= 6 ? 1 : 65), i);
        for (int h = 2; h <= 36; h++) m.put(new Key(-h, h), -h);
        show(m);
        m.put(new Key(-37, 37), -37);
        show(m);
        for (int i = 1; i <= 13; i++)
            if (m.get(new Key(i, i <= 6 ? 1 : 65)) != i) throw new AssertionError(i);
    }
    static String load(boolean compute) throws Exception {
        var m = new HashMap<Integer, Integer>(16);
        for (int i = 0; i < 13; i++) {
            if (compute) m.computeIfAbsent(i, x -> x);
            else m.put(i, i);
        }
        String s = m.size() + "/" + table(m).length;
        if (!compute) return s;
        m.computeIfAbsent(0, x -> { throw new AssertionError(); });
        return s + " " + m.size() + "/" + table(m).length;
    }
    static final class Flat {
        static int calls;
        final int id;
        Flat(int id) { this.id = id; }
        public int hashCode() { return 1; }
        public boolean equals(Object o) {
            calls++;
            return o instanceof Flat other && id == other.id;
        }
    }
    static int miss(int n) {
        var m = new HashMap<Flat, Integer>(128);
        for (int i = 0; i < n; i++) m.put(new Flat(i), i);
        Flat.calls = 0;
        if (m.containsKey(new Flat(-1))) throw new AssertionError();
        return Flat.calls;
    }
    public static void main(String[] args) throws Exception {
        System.out.println("put64=" + firstTree(64, false) + " compute64=" + firstTree(64, true)
                + " put16=" + firstTree(16, false));
        split();
        System.out.println("loads=" + load(false) + " " + load(true));
        System.out.println("missEquals=" + miss(16) + "," + miss(32) + "," + miss(64));
    }
}
```

```bash
javac -g Bins.java
java --add-opens=java.base/java.util=ALL-UNNAMED Bins
```

```text
put64=9 compute64=8 put16=11
size=48 cap=64 threshold=48 1:TreeNode/13
size=49 cap=128 threshold=96 1:Node/6 65:TreeNode/7
loads=13/32 13/16 13/32
missEquals=17,33,65
```

第二、三行走的是 `TreeNode.split`（第 2298 行）。它仍按新增位分组，但还分别统计两组长度。第 2326、2335 行以 `<= UNTREEIFY_THRESHOLD` 判断，长度 6 的一侧重建普通节点，长度 7 的一侧仍为树。两侧都非空时，保留树的那一侧要按新成员重建树；若所有节点都留在同侧且无需退化，原树可继续用。实验随后用新建的等价键逐项取回 13 个值，校验迁移没有只保住形状却弄丢映射。

第四行每组是 `size/表长`。用 13 个分散的整数键，`put` 第 13 次新增后检查 `++size > threshold`，立刻得到 `13/32`。`computeIfAbsent` 在进入时检查的是旧 `size > threshold`，这次插完只得到 `13/16`。再对已有键 0 调一次同方法，它先看到 13 大于 12，扩到 32，才查到旧值并返回。会抛错的映射函数并未执行。这说明“没产生新映射”和“内部数组没有变化”是两个判断。

末行统计的桶长为 16、32、64。三次未命中分别调用 17、33、65 次 `equals`。多出的 1 来自 `getNode` 先检查首节点，随后 `find` 从树根再查一次；这组没有删除的输入中桶首就是根。计数器在构造完成后清零，统计的是键比较，不是树高、不同节点数或性能基准。

### 8.6 删除为什么不能照搬拆分阈值

用同一组 12 个整数键，按相同次序删除前 10 个，唯一改动是第二轮通过迭代器删除。每次都重新找目标键，避免把两种迭代顺序误当作相同的删除顺序。

**`Drop.java`**

```java
import java.util.*;

class Drop {
    static void reduce(boolean iterator) throws Exception {
        var m = new HashMap<Integer, Integer>(64);
        for (int i = 0; i < 12; i++) m.put(1 + 64 * i, i);
        for (int i = 0; i < 10; i++) {
            int key = 1 + 64 * i;
            if (iterator) {
                var it = m.keySet().iterator();
                while (it.hasNext()) {
                    if (it.next() == key) {
                        it.remove();
                        break;
                    }
                }
            } else m.remove(key);
            if (m.size() != 11 - i) throw new AssertionError(key);
            if (m.size() == 6 || m.size() == 2)
                System.out.println((iterator ? "iterator=" : "direct=") + Bins.bin(Bins.table(m)[1]));
        }
    }
    public static void main(String[] args) throws Exception {
        reduce(false); reduce(true);
    }
}
```

```bash
javac -g Drop.java
java --add-opens=java.base/java.util=ALL-UNNAMED Drop
```

```text
direct=Node/6
direct=Node/2
iterator=TreeNode/6
iterator=TreeNode/2
```

[HashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashMap.java) 第 806 行 的 `remove(key)` 传给 `removeNode` 的 `movable` 为 `true`，而第 1622 行附近 `HashIterator.remove` 传 `false`。顺着两条路径进入 `removeTreeNode`（第 2190 行）：先从桶链摘除节点，再检查根、根的左右子树和左孩子的左孩子等形状条件。`movable` 控制其中的形状判断和后面的根移动，迭代删除需要照顾已经保存的遍历位置。这里没有按“剩余节点数等于 6”执行的通用规则。上面只记录了两个检查点，不能反推出直接删除恰好在哪一次发生转换。

## 9 LinkedHashMap：一次读取怎样使迭代器失效

### 9.1 一条映射，两套连接

把访问顺序缓存的上限设为两条，依次写 `A, B`，查 `A`，再写 `C`。如果仅在哈希表外另外维护一份键数组，命中以后还得在数组里找旧位置。这里沿用 `HashMap` 的定位结果：[LinkedHashMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedHashMap.java) 第 205 行 的 `Entry` 在已有节点上加 `before/after`。桶链接负责按键寻找，贯穿整张表的双向链负责按顺序访问，同一个节点同时在两种结构里。

`HashMap.putVal` 调用可覆盖的节点工厂。`LinkedHashMap.newNode` 让新增节点进入顺序链；树化、退化替换节点时，`replacementTreeNode`、`replacementNode` 通过 `transferLinks` 把前驱、后继以及必要的头尾引用移到新节点上。换桶内表示不应丢失整张表的顺序。这也是两个类的实现需要一起读的原因。

### 9.2 查到节点之后，工作还没有结束

三参数构造器的最后一个参数为 `true` 时使用访问序。第 535 行 `get` 先 `getNode`，命中后才调用 `afterNodeAccess`。正常访问模式下，如果节点已经在尾端，就不必移动。否则第 336 行起的逻辑将它从旧位置解开，接到原尾之后，更新 `tail` 并递增 `modCount`。本例变化如下：

```text
put(A) → put(B)    head → A ⇄ B ← tail
get(A)             head → B ⇄ A ← tail
put(C) 后、淘汰前  head → B ⇄ A ⇄ C ← tail
淘汰 B 后          head → A ⇄ C ← tail
```

`get(A)` 没改变映射个数，先前创建的迭代器却有可能在 `next()` 抛出异常。若重复读取尾端 `A`，这一分支不再移动它。`containsKey` 只查询节点，不走这个访问钩子；普通插入序模式的 `get` 也不做这种移动。不能从某一次读未抛异常推断所有读都不改结构。

### 9.3 上限为什么写成大于而不是等于

`afterNodeInsertion`（第 322 行）在新增映射已记入 `size` 后调用 `removeEldestEntry(head)`。上限为 2，第三条已经进入表中时判断 `size() > 2`，返回 `true` 才删除头节点。若写 `>= 2`，第二条刚到就会淘汰第一条。覆盖旧值走的是访问分支，不能靠它反复触发这个插入钩子清理积压数据。

这个例子只实现按条数淘汰的最近最少使用策略。没有时间触发器，也没有同步机制。第 11 节 `Orders` 同时检查旧迭代器、访问后的顺序与真正被淘汰的键。

## 10 TreeMap：把一次比较追到一轮红黑树修复

### 10.1 先判定是否需要插入

`HashMap` 的树只是一个桶里的局部索引；`TreeMap` 的根则代表整张映射。[TreeMap.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TreeMap.java) 第 816 行 从根开始沿一条路径比较。显式比较器和自然序分开走，负数向左，正数向右，零表示已经命中；普通 `put` 只替换旧值，不用传入的新键对象替换原键。空树也会在 `addEntryToEmptyMap` 执行一次 `compare(key, key)`，因此第一条记录就可能因键类型或空值规则被拒绝。

比较器若把 `"A"` 和 `"a"` 判为相等，两次写入得到一个位置。它与 `String.equals` 不一致，就不能再期待这张有序映射完全符合按 `equals` 理解的通用 `Map` 契约。反过来，树桶里有机会使用比较顺序，并没有把 `HashMap` 的键相等规则换成 `TreeMap` 的规则。

### 10.2 输入 30、10、20，为什么先左旋再右旋

先记住检查条件：根为黑，空子树按黑叶处理，红节点不能接红孩子，每个节点向下到空叶的各条路径黑节点数相同。由此最长路径至多约为最短路径的两倍。该实现的 `color` 字段中 `false` 是红，`true` 是黑（第 2409 行）；不要凭布尔值猜颜色。

第一次写 30，生成黑根。写 10，挂到 30 的左侧，`fixAfterInsertion` 把新节点标红，父为黑，结束。写 20，它成为 10 的右孩子，红父和红子相连。第 2622 行起要看父节点在祖父的哪一侧，以及叔节点的颜色。本例叔节点为空，视为黑，路径是左后右。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart LR
  subgraph S1[插入 20 后]
    direction TB
    A[30 黑] -->|左| B[10 红]
    B -->|右| C[20 红]
  end
  subgraph S2[左旋 10 后]
    direction TB
    D[30 黑] -->|左| E[20 红]
    E -->|左| F[10 红]
  end
  subgraph S3[重染并右旋 30 后]
    direction TB
    G[20 黑] -->|左| H[10 红]
    G -->|右| I[30 红]
  end
  S1 --> S2 --> S3
  classDef black fill:#1e293b,stroke:#94a3b8,color:#f8fafc
  classDef red fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
  class A,D,G black
  class B,C,E,F,H,I red
```

先以 10 为支点左旋，把弯折的路径变直。再把 20 染黑、30 染红，以 30 为支点右旋。最后 20 成为黑根，10、30 是红孩子。第 15 节 `jdb` 实际捕捉了两次旋转的参数。颜色图是按源码分步推演的中间状态，最终颜色另由字段读取核对。

旋转可以保持顺序，因为它只调整局部父子关系。以左旋 `p` 为例，设 `r = p.right`，原来 `r.left` 中的键都大于 `p` 且小于 `r`；这棵子树改接到 `p.right` 仍然合法。还要修复它的父指针，让原来指向 `p` 的父链接或 `root` 改指 `r`，再把 `p` 放到 `r.left`。漏了中间那棵子树，三个节点的小例子仍可能看起来正确。

### 10.3 插入 5，再删除有两个孩子的 20

此时插入 5，它的父 10 和叔 30 都为红。这个分支不用旋转：先将父与叔染黑，祖父染红，令待检查节点上移到祖父，最后再把根置黑。于是 20、10、30 为黑，5 为红。

删除根 20 时，`deleteEntry`（第 2663 行）先找到中序后继 30，把后继的键和值复制到原来 20 的节点上，再把实际待摘除节点改成原来的 30。这样实际删除点最多只有一个孩子。本例待删的是一个黑叶。没有真实孩子可用于回溯，源码暂时让这个叶子自身充当替身，先调用 `fixAfterDeletion`，再切断父链接。

这次替身位于右侧，兄弟 10 为黑，兄弟远侧孩子 5 为红。走第 2744 行附近的镜像分支，把兄弟染成父的颜色，父与远侧孩子染黑，右旋父节点。删完剩下 10 为根、左右分别是 5 和 30。其他分支的目标相同：红兄弟先转换成黑兄弟情形；黑兄弟的两侧都黑时把缺少一层黑色的问题上移；只有近侧孩子红时先旋兄弟，转换为远侧红。第 15 节会对小规模的全部插入和删除排列逐步检查，而不只看最终键是否有序。

### 10.4 顺序还能回答哪些问题

回到三节点树 `10,20,30`。找 `ceilingKey(15)`，从 20 向左到 10，目标更大但没有右孩子。`getCeilingEntry`（第 427 行）沿父指针回溯，跳过从右侧回来的祖先，第一次从左侧回来时就找到了 20。若改查 31，从 30 的右侧找不到更大的祖先，会返回 `null`。搜索树本身提供这种导航；把所有桶各自变成红黑树也不能给哈希表提供同样的全局顺序。

## 11 Set：复用映射时复用了哪一种相等性

### 11.1 一份哑元，三种顺序

[HashSet.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/HashSet.java) 第 230 行 的核心返回语句是 `return map.put(e, PRESENT)==null;`。所有元素作为键，共享同一非空哑元作值。第一次插入旧值为 `null`，返回 `true`；重复插入返回那个哑元，结果为 `false`。这利用了内部映射不会把合法元素映射为 `null` 的约束。若照抄到任意允许空值的业务 `Map`，旧值为空就不能说明键此前不存在。删除则比较 `map.remove(o) == PRESENT`。

`LinkedHashSet` 的构造器走 `HashSet` 包级重载（第 172 行）创建 `LinkedHashMap`，并非把集合元素同时存进一张表和另一份列表。普通 `add` 重复插入不改变已有位置。[LinkedHashSet.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/LinkedHashSet.java) 第 241 行 的 `addFirst`、`addLast` 却委托给 `putFirst`、`putLast`，可以移动已有元素。`TreeSet` 的 `add` 在 [TreeSet.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TreeSet.java) 第 261 行 委托 `NavigableMap.put`，通常由 `TreeMap` 按比较结果去重；位置由比较决定，不能任意 `addFirst`。

### 11.2 一次运行同时检查三条委托链

**`Orders.java`**

```java
import java.util.*;

class Orders {
    static class Cache extends LinkedHashMap<String, Integer> {
        String victim;
        Cache() { super(4, 0.75f, true); }
        protected boolean removeEldestEntry(Map.Entry<String, Integer> first) {
            if (size() <= 2) return false;
            victim = first.getKey();
            return true;
        }
    }
    static String node(Object e) throws Exception {
        return Bins.field(e, "key") + ((boolean) Bins.field(e, "color") ? "B" : "R");
    }
    public static void main(String[] args) throws Exception {
        var m = new Cache();
        m.put("A", 1); m.put("B", 2);
        var old = m.keySet().iterator();
        m.get("A");
        boolean stale = false;
        try { old.next(); } catch (ConcurrentModificationException e) { stale = true; }
        System.out.println("tail=" + m.lastEntry().getKey() + " keys=" + m.keySet() + " stale=" + stale);
        m.put("C", 3);
        System.out.println("evicted=" + m.victim + " keys=" + m.keySet());
        var t = new TreeMap<Integer, Integer>();
        for (int k : new int[]{30, 10, 20}) t.put(k, k);
        Object r = Bins.field(t, "root");
        System.out.println("root=" + node(r) + " left=" + node(Bins.field(r, "left"))
                + " right=" + node(Bins.field(r, "right")));
        t.put(5, 5); t.remove(20);
        System.out.println("after=" + t.keySet() + " root=" + node(Bins.field(t, "root")));
        var ci = new TreeMap<String, Integer>(String.CASE_INSENSITIVE_ORDER);
        ci.put("A", 1); ci.put("a", 2);
        System.out.println("keys=" + ci.keySet() + " value=" + ci.get("A"));
        var linked = new LinkedHashSet<>(List.of("A", "B"));
        if (linked.add("A")) throw new AssertionError();
        linked.addLast("A");
        var sorted = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        sorted.add("A"); sorted.add("a");
        System.out.println("linked=" + linked + " sorted=" + sorted);
    }
}
```

```bash
javac -g Bins.java Orders.java
java --add-opens=java.base/java.util=ALL-UNNAMED Orders
```

```text
tail=A keys=[B, A] stale=true
evicted=B keys=[A, C]
root=20B left=10R right=30R
after=[5, 10, 30] root=10B
keys=[A] value=2
linked=[B, A] sorted=[A]
```

第一行的 `stale` 只表示旧迭代器在这次 `next` 检测到修改。第三、四行后缀 `B/R` 是黑和红。最后两行把键的实际代表对象与元素个数区分开：忽略大小写的比较器使 `"a"` 命中 `"A"`，旧键仍显示为大写，映射值则已经改成 2。集合不需要暴露哑元，但会继承底层对“同一个键”的判断。

## 12 Iterator：下一个位置、上一个元素与失效检测

### 12.1 两个元素和三个元素为什么不一样

回到最简单的列表：遍历时拿到 `A`，直接从原列表删除它。在只有 `A, B` 的情况下，可能既不访问 `B`，也不抛异常。加一个 `C` 再运行相同的操作，反而能看到异常。两次实验都没有第二个线程。

`ArrayList.Itr` 持有三个量：`cursor` 是下一次将读的位置，`lastRet` 记录最近成功返回的下标，`expectedModCount` 是迭代器保存的修改计数。先看 [ArrayList.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ArrayList.java) 第 1044 行 的源码摘录：

```java
public boolean hasNext() {
    return cursor != size;
}
```

它只比较下标和大小，不比较修改计数。`next()` 才首先调用 `checkForComodification()`。读完 `A` 后 `cursor = 1`，外部执行 `remove(0)`，`B` 已被搬到 0。若原有两项，当前 `size = 1`，`hasNext` 直接返回假，循环结束；若原有三项，当前 `size = 2`，下一次 `next` 会发现计数不符。这里是 `!=` 而不是 `<`，不要把它换成一个想象中的界限检查再演算。

### 12.2 为什么通过迭代器删能接着读

第 1061 行的 `Itr.remove()` 先检查 `lastRet` 和修改计数，委托外部列表删除，再进行三项修正，源码摘录如下：

```java
cursor = lastRet;
lastRet = -1;
expectedModCount = modCount;
```

把游标退回刚删除的位置，才能读到左移过来的元素；把 `lastRet` 重置为 -1，禁止同一次取出后重复删除；同步预期计数，承认这次由迭代器自己发起的修改。与 `LinkedList.ListItr` 对照，两个实现都在修复“下一次应该读谁”，只是一个修下标，另一个修节点与下标。

**`Cursor.java`**

```java
import java.util.*;

class Cursor {
    static String next(Iterator<String> it) {
        try { return it.next(); }
        catch (ConcurrentModificationException ex) { return "CME"; }
    }
    public static void main(String[] args) {
        for (int n : new int[]{2, 3}) {
            var a = new ArrayList<>(List.of("A", "B", "C").subList(0, n));
            var it = a.iterator();
            it.next(); a.remove(0);
            boolean more = it.hasNext();
            System.out.println(n + " hasNext=" + more + (more ? " next=" + next(it) : ""));
        }
        var a = new ArrayList<>(List.of("A", "B", "C", "D"));
        var it = a.iterator();
        while (it.hasNext()) if (Set.of("A", "C").contains(it.next())) it.remove();
        System.out.println("kept=" + a);
        var b = a.iterator();
        a.set(1, "E");
        String first = next(b);
        a.sort(null);
        System.out.println("set=" + first + " sort=" + next(b));
    }
}
```

```bash
javac -g Cursor.java
java Cursor
```

```text
2 hasNext=false
3 hasNext=true next=CME
kept=[B, D]
set=B sort=CME
```

`CME` 是程序对 `ConcurrentModificationException` 的缩写。最后一行做了一个对照：把下标 1 的 `D` 换成 `E`，`set` 未递增修改计数，旧游标仍能读出位置 0 的 `B`；随后对已经有序的 `[B,E]` 成功执行 `ArrayList.sort(null)`，第 1811 行仍会递增计数，旧游标下一次读就失败。`modCount` 既不是长度，也不是“内容是否真的变化”的判定器。

### 12.3 子视图和别的容器如何检测变化

`ArrayList.SubList` 保留根列表、可能存在的父视图、偏移和局部大小。通过子视图增删时，内部把位置换算到根表，在操作成功后由第 1501 行 `updateSizeAndModCount` 沿当前视图向父视图逐级更新。它没有遍历所有兄弟视图。绕过视图结构性修改根表后，不应继续依赖旧视图的语义；该版本多处会检查根和局部的修改计数。这和只观察底层当前内容的 `unmodifiableList` 包装器不是同一种约束。

还要防止把一个类的检测手段当成整个框架的实现。`HashIterator` 持有下一节点，在 `nextNode` 检查计数；`ArrayDeque.DeqIterator`（第 690 行）用剩余个数控制 `hasNext`，`next` 则检查预期非空的槽。快速失败是尽力发现错误的诊断手段，不是同步协议。前两次故意误用的输出只说明该版本为何会这样执行，不能据此设计依赖漏检的程序。

## 13 Collections 与排序：同一句调用为什么走两条路径

### 13.1 工具类不一定掌握算法

`Collections.sort(list, comparator)` 在 [Collections.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Collections.java) 第 177 行 把工作委托给 `list.sort(comparator)`。从这里往下，具体接收者决定数据怎样进出排序算法。本文使用对象列表、非空比较器、未启用旧归并排序开关的 JDK 25。

```mermaid
---
config:
  layout: dagre
  flowchart:
    rankSpacing: 28
    nodeSpacing: 18
    padding: 9
    wrappingWidth: 138
---
flowchart TD
  A[Collections.sort] --> B{实际接收者}
  B -->|ArrayList| C[取有效区间]
  B -->|LinkedList| D[复制为数组]
  C --> E[区间重载]
  D --> F[整数组重载]
  E --> G[TimSort.sort]
  F --> G
  G -->|数组表| H[核对并递增计数]
  G -->|链表| I[迭代器逐个写回]
  classDef route fill:#dbeafe,stroke:#2563eb,color:#172554
  classDef direct fill:#dcfce7,stroke:#15803d,color:#14532d
  classDef copy fill:#fef3c7,stroke:#b45309,color:#78350f
  class A,B,G route
  class C,E,H direct
  class D,F,I copy
```

绿色路径上，`ArrayList.sort` → `sortRange` → `Arrays.sort(elementData, 0, size, c)`，不会把预留的空槽混进排序数据。`sortRange` 进入排序前保存计数，回来后核对，外层 `sort` 成功返回前再递增。直接在后备数组上排，不代表排序算法内部完全不分配临时空间。

黄色路径上，普通 `LinkedList` 使用 [List.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/List.java) 第 505 行 的默认实现，先 `toArray()`，排序结束后用同一个 `ListIterator` 重复 `next()` 和 `set()`，是修改节点承载的元素而不是重新串起节点。这样不会对链表按中点反复随机访问。比较器抛错时两条路径的写入时点也不同：默认实现尚未进入写回循环，直接排序的数组则可能已经部分重排。这里假设比较器本身没有修改原列表，接口没有提供失败回滚保证。

[Arrays.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Arrays.java) 第 1295 行 还要看比较器与配置。传 `null` 时对象数组走自然序重载，默认分支是 `ComparableTimSort`；传实际的比较器，即便它是 `Comparator.naturalOrder()`，默认分支也是 `TimSort`。本版源码仍检查 `java.util.Arrays.useLegacyMergeSort`。这些路径既不描述基本类型数组排序，也不描述 `parallelSort`。

### 13.2 四个元素已经足够看见稳定性的来源

输入四个任务 `A(2), B(1), C(2), D(1)`，括号中是比较器唯一读取的优先级。结果要满足两个条件：1 在 2 之前，且同一个级别内保留原来的先后。正确次序为 `B, D, A, C`。

[TimSort.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TimSort.java) 第 210 行 对少于两个元素直接返回，少于 `MIN_MERGE = 32` 时先识别一个自然有序段（run），再以二分插入补齐。第 347 行 `countRunAndMakeAscending` 对降序要求**严格下降**，对升序允许相等。开头的 `A(2), B(1)` 会翻转成 `B, A`。如果下降段允许相等，翻转就可能颠倒同级任务。

接下来插入 `C(2)`；第 296 行附近的二分查找只在新元素严格更小时缩小右界，否则越过中点，等值新元素放在旧元素之后。插入 `D(1)` 时同理，放到 `B` 后面、`A` 前面。二分查找节约的是比较次数，要腾出位置仍然需要搬动元素。这一组小输入不会进入合并逻辑。

### 13.3 两段 `0…31` 如何进入 `mergeAt`

把输入换成两遍 `0…31`，共 64 项。`minRunLength`（第 400 行）右移时累积低位，64 依次变成 32、16，丢弃位全为 0，得到 16。这个数是短段需要补齐时使用的长度，不是强制把每个长段切成 16。第一次从 31 回到 0 时，第一段在 32 项结束；第二段也有 32 项。

每段的起点与长度压入 `runBase`、`runLen`。`mergeCollapse`（第 438 行）会检查栈顶相邻长度以及再往下的长度关系，必要时合并相邻段，最后还有 `mergeForceCollapse` 收尾。本例只有两段，前段长度并不大于后段，所以在扫描期间就触发 `mergeAt(0)`。第 15 节断点记录了入参对应的两段长度。

`mergeAt`（[TimSort.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/TimSort.java) 第 472 行）先用 `gallopRight` 跳过左段中不必移动的前缀，再用 `gallopLeft` 排除右段中已经就位的后缀。对这组输入，左段第一个 0 保持在右段的 0 之前，右段最后一个 31 保持在左段的 31 之后，剩余长度各为 31。第 517 行的 `len1 <= len2` 选择 `mergeLo`，复制左边剩余段并从前向后合并；相反的大小关系会走 `mergeHi`，从后向前填。前向相等时先取左侧，后向相等时先填右侧，两种方向保护的是同一件事：先出现的等值元素最终仍在前面。

### 13.4 同一工具类的另一个分派点

`Collections.binarySearch` 对已按相同比较规则排好序的输入工作。第 215 行看的是 `list instanceof RandomAccess || list.size() < BINARYSEARCH_THRESHOLD`。本版阈值为 5000。数组表和小列表直接 `get(mid)`，大的非随机访问列表转 `iteratorBinarySearch`，复用一个迭代器在各个中点间移动。中点之间的移动距离逐步缩小，比较次数仍为对数级，链上的移动总量却可达线性。这个 5000 是实现开关，不是实测哪一种容器在 5000 项时更快。

## 14 不可修改视图、固定长度与独立副本

### 14.1 先问哪一层仍然共享

给一个方法传递列表，有三层问题：能否通过这个引用增删或替换；另一个引用修改原容器后是否反映过来；同一元素对象内部的变化能否被看见。不同方法在这三层的选择并不相同。

`Arrays.asList(arr)` 返回 [Arrays.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Arrays.java) 第 4187 行 的内部类 `Arrays.ArrayList`。它持有原数组，`set` 写回同一个槽。长度固定，所以添加元素不能成功，但替换、排序并未一并禁止。它不是前面能 `grow` 的 `java.util.ArrayList`。

`Collections.unmodifiableList(base)`（[Collections.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/Collections.java) 第 1475 行）按底层是否支持随机访问选择包装器，读取仍然委托给底层，修改入口则抛 `UnsupportedOperationException`，迭代器也要包一层，不能让调用者从 `remove()` 绕过约束。若另一个引用还能修改 `base`，包装器看到的是修改后的内容。它限制的是这条访问路径。

`List.copyOf(base)` 经 `List` 第 1190 行进入 [ImmutableCollections.java](https://github.com/openjdk/jdk25u/blob/7b65d74bcbd7c3a0b4c1f5c5bd85e64aa2e51b4a/src/java.base/share/classes/java/util/ImmutableCollections.java) 第 185 行 的 `listCopy`。遇到特定的 `List12` 或不允许空元素的 `ListN` 时可以复用对象；其他非空来源通过 `toArray()` 进入工厂，检查空值并固定元素引用。它保证的是原集合后续的结构与槽位替换不再影响结果，不保证一定有新对象，更不会递归克隆元素。

### 14.2 为什么不可修改集合里还能读到另一种散列表

`List.of` 的一、二元素路径可用 `List12` 的字段表示，更多元素可用 `ListN`。不要把这些内部名字当成可依赖的返回类型。`Set.of` 和 `Map.of` 也不只是把通用可变容器包一层。看 `ImmutableCollections.SetN` 第 1145 行和 `MapN` 第 1415 行：对于非空的多元素实现，构造时已经知道要存多少项，直接为探测留出空位。

`SetN.probe`（第 1252 行）以 `floorMod(hashCode, elements.length)` 选初始槽。遇到别的元素就前进一步，越界回到 0；命中相等元素时返回已有下标，遇空槽返回编码过的插入位置 `-idx - 1`。`MapN` 的表把键和值相邻排列，初始位置为偶数，冲突时跨过一个键值对继续探测。它们不需要支持一般的元素删除；这里的空槽能表示探测结束，不能把这种规则原样搬到允许随时挖空槽位的表中。对照第 7 节的链式冲突处理，两边连定位公式都不同。

`Set.of("A", "A")` 拒绝重复入参；`Set.copyOf` 对普通来源在本版第 734 行先经 `HashSet` 去重。两者都不能据此推断固定的迭代次序。`List.of`、`List.copyOf` 拒绝空元素，也不代表所有不可修改视图都拒绝底层已有的 `null`。

### 14.3 把稳定性和共享关系变成可检查的输出

`Job.name` 记录插入身份，比较器只看 `rank`。64 项试验中，排名 `r` 的两个原下标应依次为 `r` 和 `r + 32`。程序逐项检查，不只打印前后两个例子。`Trace` 仅记录 `binarySearch` 实际触及的方法，不做计时。

**`Sorting.java`**

```java
import java.util.*;

class Sorting {
    record Job(int rank, String name) {}
    static final Comparator<Job> BY_RANK = Comparator.comparingInt(Job::rank);
    static class Trace extends LinkedList<Integer> {
        String path;
        public Integer get(int i) { path = "get"; return super.get(i); }
        public ListIterator<Integer> listIterator(int i) {
            path = "iterator";
            return super.listIterator(i);
        }
    }
    static String search(int n) {
        var t = new Trace();
        for (int i = 0; i < n; i++) t.add(i);
        if (Collections.binarySearch(t, n - 1) != n - 1) throw new AssertionError();
        return n + ":" + t.path;
    }
    static int rejects(Class<? extends RuntimeException> kind, Runnable f) {
        try { f.run(); }
        catch (RuntimeException e) { if (kind.isInstance(e)) return 1; throw e; }
        throw new AssertionError(kind);
    }
    public static void main(String[] args) {
        var jobs = new ArrayList<>(List.of(new Job(2, "A"), new Job(1, "B"),
                new Job(2, "C"), new Job(1, "D")));
        Collections.sort(jobs, BY_RANK);
        var order = new StringBuilder();
        jobs.forEach(j -> order.append(j.name()));
        System.out.println("stable=" + order);
        var runs = new LinkedList<Job>();
        for (int i = 0; i < 64; i++) runs.add(new Job(i % 32, "" + i));
        Collections.sort(runs, BY_RANK);
        int i = 0;
        for (Job j : runs) {
            int index = i / 2 + 32 * (i % 2);
            if (j.rank() != i / 2 || !j.name().equals("" + index)) throw new AssertionError(i);
            i++;
        }
        System.out.println("runs=" + runs.get(0).name() + "/" + runs.get(1).name()
                + " " + runs.get(62).name() + "/" + runs.get(63).name());
        System.out.println("binary=" + search(4999) + " " + search(5000));
        var x = new StringBuilder("X");
        var base = new ArrayList<>(List.of(x));
        var view = Collections.unmodifiableList(base);
        var copy = List.copyOf(base);
        x.append('!');
        base.set(0, new StringBuilder("Y")); base.add(new StringBuilder("Z"));
        System.out.println("view=" + view + " copy=" + copy);
        String[] arr = {"A", "B"};
        var fixed = Arrays.asList(arr);
        fixed.set(0, "K");
        int errors = rejects(UnsupportedOperationException.class, () -> view.clear())
                + rejects(UnsupportedOperationException.class, () -> fixed.add("C"))
                + rejects(NullPointerException.class, () -> List.copyOf(Arrays.asList("A", null)))
                + rejects(IllegalArgumentException.class, () -> Set.of("A", "A"));
        System.out.println("fixed=" + Arrays.toString(arr) + " errors=" + errors);
    }
}
```

```bash
javac -g Sorting.java
java Sorting
```

```text
stable=BDAC
runs=0/32 31/63
binary=4999:get 5000:iterator
view=[Y, Z] copy=[X!]
fixed=[K, B] errors=4
```

第四行有两个连续操作：先通过原引用把 `X` 改成 `X!`，再用新对象 `Y` 替换原列表第一个槽并加入 `Z`。包装器跟着底层变成 `[Y, Z]`；副本仍指向原先那个已经变成 `X!` 的对象。最后一行的 `K` 来自通过固定长度列表写回原数组，4 表示程序准确捕获了四个预期异常，而不是有四项实验失败。

## 15 交叉验证：断点、排列检查与版本边界

### 15.1 一次调试，停在三条路径的内部

反射快照看到的是一次调用完成后的状态。要解释“已经接入九个节点，计数却是八”，必须停在方法中间。下面用三个很短的应用方法作为入口。所有键都是小于 65536 的正整数，在本例中扰动后不变；前八个键是 1 至 449、步长 64，第九个是 513。第三段特意给数组表传入非空的自然序比较器，让它进入 `TimSort` 而非 `ComparableTimSort`。

**`Walk.java`**

```java
import java.util.*;

class Walk {
    static void ninth(HashMap<Integer, Integer> m) {
        m.put(513, 9);
    }
    static void third(TreeMap<Integer, Integer> t) {
        t.put(20, 20);
    }
    static void sort(ArrayList<Integer> a) {
        Collections.sort(a, Comparator.naturalOrder());
    }
    public static void main(String[] args) {
        var m = new HashMap<Integer, Integer>(64);
        for (int i = 0; i < 8; i++) m.put(1 + 64 * i, i + 1);
        ninth(m);
        var t = new TreeMap<Integer, Integer>();
        t.put(30, 30); t.put(10, 10);
        third(t);
        var a = new ArrayList<Integer>();
        for (int i = 0; i < 64; i++) a.add(i % 32);
        sort(a);
        if (m.size() != 9 || t.size() != 3 || a.get(1) != 0) throw new AssertionError();
        System.out.println("done");
    }
}
```

```bash
javac -g Walk.java
jdb -J-Duser.language=en -classpath . Walk
```

下面是交互命令，不是 Shell 脚本。每发出一次 `run` 或 `cont`，等下一次断点提示再输入后面的命令。先停在自己的方法里再给 JDK 类加断点，可以避开虚拟机启动和类加载期间不相干的调用。`where` 查看栈，`up` 切换到调用者；`print` 读取的是当前栈帧能访问的名字。

```text
stop in Walk.ninth
run
stop in java.util.HashMap.treeifyBin
cont
where
print this.size
print this.table.length
print hash
print this.table[1].next.next.next.next.next.next.next.next.key
up
print binCount
stop in Walk.third
cont
stop in java.util.TreeMap.rotateLeft
stop in java.util.TreeMap.rotateRight
cont
where
print p.key
cont
where
print p.key
stop in Walk.sort
cont
stop in java.util.TimSort.mergeAt
cont
where
print this.runLen[0]
print this.runLen[1]
cont
```

本机实际命中的栈帧整理如下，从外向内列出，省去提示符和字节码偏移。行号属于主线提交，换构建时优先用方法名定位。

```text
Walk.ninth → HashMap.put:619 → putVal:651 → treeifyBin:764
  this.size = 8    this.table.length = 64    hash = 513
  table[1] 沿 next 前进 8 次 → key = 513
  up → binCount = 7

Walk.third → TreeMap.put:568 → put:862 → addEntry:804
  → fixAfterInsertion:2633 → rotateLeft:2584    p.key = 10
  → fixAfterInsertion:2637 → rotateRight:2603   p.key = 30

Walk.sort → Collections.sort:178 → ArrayList.sort:1810
  → sortRange:1817 → Arrays.sort:1304 → TimSort.sort:245
  → mergeCollapse:448 → mergeAt:473
  runLen[0] = 32    runLen[1] = 32

done
```

第一组断点除了大小、容量、散列与上层计数，还从桶首沿 `next` 走了八步，直接读到了第九个节点的键 513。此时上层帧停在第 651 行，第 668 行以后的记账尚未发生。第二组断点依次命中两次旋转，最终形状由 `Orders` 独立读取。第三组用数组表观察调用路径，`Sorting` 另以链表和带身份的元素校验稳定性，不把两个试验混成一次运行。

`javac -g` 只为自己编译的类保留调试信息，不能替换发行版中已经编译的类。如果另一个 JDK 无法显示 `binCount` 或 `p`，先检查该构建是否含局部变量表；读不到不能记作 0。缺少模块开放参数时，读取私有字段的实验也可能报 `InaccessibleObjectException`。这里的调试和反射都是观测手段，不是业务代码访问这些字段的接口。

### 15.2 不只验证一棵漂亮的树

三个节点的双旋对了，不代表删除也对。让 1 至 5 的所有插入排列与所有删除排列两两组合。每次写完或删完，从 `root` 递归核查父链接、严格上下界、红节点的孩子、左右黑高，以及中序结果与外部位图是否相符。首次进入递归时把假想父节点设为非黑，借同一条“不可连续红”检查强制真实根为黑。空树的空叶黑高统一记为 1。

第二组把同一树桶内的 13 个键分给两侧，低位组长度从 0 到 13。这里不用 `Bins.Key`，而是用 `128*i + 1` 或 `128*i + 65`，所以在容量 64 下均位于桶 1，在容量 128 下正好按预先指定的组拆开。连 0 和 13 两个无需重建另一侧的边界也包括在内。

**`Checks.java`**

```java
import java.util.*;

class Checks {
    static void check(boolean ok) {
        if (!ok) throw new AssertionError();
    }
    static List<List<Integer>> permutations() {
        List<List<Integer>> all = List.of(List.of());
        for (int k = 1; k <= 5; k++) {
            var more = new ArrayList<List<Integer>>();
            for (var p : all) for (int i = 0; i <= p.size(); i++) {
                var q = new ArrayList<>(p);
                q.add(i, k);
                more.add(q);
            }
            all = more;
        }
        return all;
    }
    static int visit(Object x, Object parent, int lo, int hi, boolean parentBlack,
                     List<Integer> seen) throws Exception {
        if (x == null) return 1;
        int k = (int) Bins.field(x, "key");
        boolean black = (boolean) Bins.field(x, "color");
        check(lo < k && k < hi && Bins.field(x, "parent") == parent);
        check(parentBlack || black);
        int l = visit(Bins.field(x, "left"), x, lo, k, black, seen);
        seen.add(k);
        int r = visit(Bins.field(x, "right"), x, k, hi, black, seen);
        check(l == r);
        return l + (black ? 1 : 0);
    }
    static void tree(TreeMap<Integer, Integer> m, int mask) throws Exception {
        var seen = new ArrayList<Integer>();
        visit(Bins.field(m, "root"), null, 0, 6, false, seen);
        var expected = new ArrayList<Integer>();
        for (int k = 1; k <= 5; k++) if ((mask & (1 << k)) != 0) expected.add(k);
        check(seen.equals(expected) && seen.size() == m.size());
    }
    static void side(Object head, int n) throws Exception {
        if (n == 0) check(head == null);
        else check(Bins.bin(head).equals((n <= 6 ? "Node/" : "TreeNode/") + n));
    }
    public static void main(String[] args) throws Exception {
        var all = permutations();
        check(all.size() == 120 && new HashSet<>(all).size() == 120);
        int pairs = 0;
        for (var in : all) for (var out : all) {
            var m = new TreeMap<Integer, Integer>();
            int mask = 0;
            for (int k : in) { m.put(k, k); mask |= 1 << k; tree(m, mask); }
            for (int k : out) { check(m.remove(k) == k); mask &= ~(1 << k); tree(m, mask); }
            pairs++;
        }
        for (int n = 0; n <= 13; n++) {
            var m = new HashMap<Integer, Integer>(64);
            for (int i = 0; i < 13; i++) m.put(128 * i + (i < n ? 1 : 65), i);
            for (int i = 2; i <= 37; i++) m.put(i, i);
            var a = Bins.table(m);
            check(m.size() == 49 && a.length == 128);
            side(a[1], n); side(a[65], 13 - n);
            for (int i = 0; i < 13; i++) check(m.get(128 * i + (i < n ? 1 : 65)) == i);
        }
        System.out.println("pairs=" + pairs + " states=" + 10 * pairs + " splits=14");
    }
}
```

```bash
javac -g Bins.java Checks.java
java --add-opens=java.base/java.util=ALL-UNNAMED Checks
```

```text
pairs=14400 states=144000 splits=14
```

本机完成 `5! × 5! = 14400` 组，每组检查五次插入和五次删除后的状态，共 144000 次状态检查，包含重复状态。14 种树桶分组全部符合预期，原来的 13 个键都能取回对应的值。这是有限输入验证，不是对全部红黑树形态的证明。它也没有验证恶意比较器、内存耗尽、并发修改或业务负载下的性能。

### 15.3 源码演进要逐条核对

**8u 与 25 的数组队列不同，部分树桶分支却仍然相似。** 第 5 节的 8u 构建来自 [Adoptium 8u 合并提交](https://github.com/adoptium/jdk8u/commit/1358e1b273e29392787e6feb32732304befaf1da)，对照的 `ArrayDeque.java` 和 `HashMap.java` 均与本机 8u 的 `src.zip` 逐字节相同。在同一份 [8u HashMap](https://github.com/openjdk/jdk8u/blob/4efe36434f44bafb854e602ccbbe1b5696fce1a2/jdk/src/share/classes/java/util/HashMap.java) 中，第 644、1140 行已经能分别看到 `putVal` 和 `computeIfAbsent` 的树化判断，第 2190 行能看到拆分退化判断。本章只在 8u 运行了 `Ring`，没有把 25 的树桶实测结果当成 8u 的运行日志。

**21 引入的顺序接口改变了入口。** [JEP 431](https://openjdk.org/jeps/431) 对应 JDK 21。对照 [OpenJDK 的 jdk-21-ga List](https://github.com/openjdk/jdk/blob/890adb6410dab4606a4f26a942aed02fb2f55387/src/java.base/share/classes/java/util/List.java)，提交 `890adb6410dab4606a4f26a942aed02fb2f55387`，第 141 行已有 `List extends SequencedCollection`，第 903 行已有 `reversed()` 默认方法。主线 25 的对应行是 141、901。这里只做静态对照，未运行 21。第 2 节的反向视图、第 11 节的显式重排都不能当成 Java 8 接口直接使用。

### 15.4 回到最初的调用

如果只记住 `8、6、64`，就很难解释第八次和第九次都能树化、两项的桶仍能保留树节点。沿着 `putVal`、`computeIfAbsent`、`split` 和 `removeTreeNode` 逐条走，才能看出这些数字分别比较的是跨过的边、访问过的节点、迁移后单侧的数量，还是当前数组长度。删除又有自己的结构条件。

同一种读法也适用于其他集合。`ArrayList` 的关键是腾出的槽在哪，`LinkedList` 的关键是调用者是否已持有目标附近的游标，`ArrayDeque` 的关键是逻辑顺序怎样映射到物理下标；`PriorityQueue` 维护父子关系，`TreeMap` 维护整张表的比较顺序，稳定排序还要保留等值元素的身份顺序。需要复习底层不变量时，可分别回到 [[数组、链表与哈希表]]、[[树与堆]] 与 [[排序与查找]]。

一个可以继续验证的改动是把 `Walk` 中的 `Comparator.naturalOrder()` 换成 `null`。先预测 `java.util.TimSort.mergeAt` 还会不会命中，再到 `ComparableTimSort` 设置相应断点。最终列表的前两个值仍可以一样，但相同的结果并不证明执行了相同的代码。
