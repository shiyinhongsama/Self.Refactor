---
uid: 2026-12-11-0001
title: Java 集合框架
type: concept
domain: 后端
stack: java
topic: 语言基础/集合
status: seed
created: 2026-12-11
updated: 2026-12-11
source:
  - 用户指派：《面试准备自检清单》阶段一 P0「集合：List / Set / Map 体系、HashMap 底层与扩容、ConcurrentHashMap」；按 AGENTS.md §2.3 通道一、§5.2 与 §5.3 产出
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayList.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedList.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayDeque.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/List.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Set.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Map.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Collections.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Arrays.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Iterator.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ListIterator.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Comparator.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedCollection.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/SequencedMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/package-summary.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/CopyOnWriteArrayList.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/BlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ArrayBlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/LinkedBlockingQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Hashtable.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/HashMap.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/HashSet.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/LinkedHashMap.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/ArrayList.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/ArrayDeque.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java
  - https://github.com/openjdk-mirror/jdk7u-jdk/blob/master/src/share/classes/java/util/HashMap.java
  - https://openjdk.org/jeps/431
  - https://openjdk.org/jeps/180
  - https://bugs.openjdk.org/browse/JDK-7027300
  - https://bugs.openjdk.org/browse/JDK-8023463
  - https://docs.oracle.com/en/java/javase/27/docs/api/java.base/java/util/List.html
  - https://www.infoq.cn/article/e2DdycRSttfZvU2ZkauH
related:
  - "[[Java 基本语法与基本数据结构]]"
  - "[[Java 面向对象核心机制]]"
  - "[[Java 集合框架（面试题）]]"
  - "[[面试准备自检清单]]"
tags:
  - domain/后端
  - stack/java
  - type/concept
  - status/seed
---

# Java 集合框架

集合框架解决的是同一个问题：**把一组对象组织起来，并让「怎么组织」和「怎么访问」分开表达**。接口决定调用方能看到什么能力，实现决定这些能力付出什么代价；选错实现不会让程序编译失败，只会让它在数据量或并发量上来之后变慢、变脆。

本章以 Java SE 25 为基准（当前最新的 LTS 版本）。JDK 27 已于 2026 年 9 月发布，但属于非 LTS 版本，下一个 LTS 计划在 2027 年 9 月，因此本章的实现细节与 API 描述都以 Java SE 25 的官方文档和 OpenJDK `jdk-25+36` 源码为准，涉及 JDK 21、19、10、9、8 的差异会单独标注。

## 1 集合框架的整体图景

### 1.1 两棵接口树：Collection 与 Map

`java.util` 的集合框架由两棵互不相交的接口树组成。`Collection` 表达「一组元素」，`Map` 表达「键到值的映射」；`Map` 不继承 `Collection`，因为它的基本单位是键值对而不是单个元素。

```mermaid
flowchart TD
    I[Iterable] --> C[Collection]
    C --> L[List<br/>有位置、可重复]
    C --> S[Set<br/>不重复]
    C --> Q[Queue<br/>按规则取元素]
    L --> AL[ArrayList]
    L --> LL[LinkedList]
    Q --> D[Deque<br/>两端可操作]
    D --> LL
    D --> AD[ArrayDeque]
    S --> HS[HashSet]
    HS --> LHS[LinkedHashSet]
    S --> TS[TreeSet]
    S --> ES[EnumSet]
    M[Map<br/>键值映射] --> HM[HashMap]
    HM --> LHM[LinkedHashMap]
    M --> TM[TreeMap]
    M --> EM[EnumMap]
    classDef iface fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef impl fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef maproot fill:#fef3c7,stroke:#d97706,color:#78350f
    class I,C,L,S,Q,D iface
    class AL,LL,AD,HS,LHS,TS,ES,HM,LHM,TM,EM impl
    class M maproot
```

`List` 承诺位置：元素有下标，允许重复。`Set` 承诺唯一：不允许重复元素，但「重复」由 `equals` 判定。`Queue` 承诺取出规则：通常从队首取，具体顺序由实现决定。`Deque` 在队列两端都开放操作，因此既能当队列也能当栈。

`Map` 一侧则是另一组取舍：`HashMap` 用哈希换时间，不保证顺序；`LinkedHashMap` 在哈希之上加一条链表，换来可预期的顺序；`TreeMap` 用红黑树换来按键有序，代价是每次操作退化到对数时间。

### 1.2 接口表达能力，实现表达代价

接口只规定契约，不规定代价。`List.get(int)` 在 `ArrayList` 上是常数时间，在 `LinkedList` 上与下标成正比；《List》文档对此的表述是：对某些实现，按下标访问的操作耗时可能与下标值成正比，因此在不知道实现时，遍历通常比按下标逐个访问更可靠。

这带来一条实用规则：**声明类型用接口，构造时选实现**。

```java
List<Order> orders = new ArrayList<>();      // 调用方只依赖 List
Map<String, User> users = new HashMap<>();   // 调用方只依赖 Map
```

这样做的收益不是「面向接口编程」这句口号，而是让实现可以随数据特征替换，而不必改动所有调用点。反过来，如果方法签名直接写 `ArrayList<Order>`，就把实现细节泄漏给了每一个调用方。

### 1.3 SequencedCollection 与 SequencedMap（JDK 21）

JDK 21 通过 JEP 431 引入了 `SequencedCollection`、`SequencedSet` 与 `SequencedMap`，补上了长期存在的一个缺口：框架里「有顺序」的类型很多，但「取第一个」「取最后一个」「反向遍历」这些操作此前要靠实现特有的方法或手动转换。

`SequencedCollection` 提供 `getFirst()`、`getLast()`、`addFirst(E)`、`addLast(E)`、`removeFirst()`、`removeLast()` 与 `reversed()`；`SequencedMap` 提供 `firstEntry()`、`lastEntry()`、`pollFirstEntry()`、`pollLastEntry()`、`putFirst(K, V)`、`putLast(K, V)` 以及 `sequencedKeySet()`、`sequencedValues()`、`sequencedEntrySet()`。

两个关键语义需要记住：

- `reversed()` 返回的是**反向视图**，不是副本。文档明确写明，如果实现允许修改该视图，修改会「写回」底层集合；对 `LinkedHashSet` 而言，对视图的修改会传播到原集合，对原集合的修改也会反映到视图中。
- 首尾操作是**可选操作**，实现可以拒绝。`TreeMap` 的 `putFirst` 与 `putLast` 恒抛 `UnsupportedOperationException`，因为红黑树的顺序由键的比较关系决定，无法在任意位置插入。

`LinkedHashSet` 的 `addFirst` / `addLast` 还有一个容易忽略的行为：如果集合中已存在该元素，会把它**重定位**到首部或尾部，而不是忽略这次调用。

## 2 迭代：Iterator、ListIterator 与 fail-fast

### 2.1 Iterator 的最小契约与 remove 的状态机

`Iterator` 只有三个方法：`hasNext()`、`next()`、`remove()`。`remove()` 移除的是**上一次 `next()` 返回的元素**，并且每次 `next()` 之后只能调用一次：没有调用 `next()` 就 `remove()`，或者连续调用两次 `remove()`，都会抛 `IllegalStateException`。`Iterator` 的默认 `remove` 实现直接抛 `UnsupportedOperationException`，所以不可变集合的迭代器不提供删除能力。

### 2.2 ListIterator：双向遍历与迭代期修改

`ListIterator` 是 `List` 专有的迭代器，可以双向遍历（`hasPrevious()`、`previous()`）、查询当前位置（`nextIndex()`、`previousIndex()`），并在迭代过程中修改列表（`set(E)`、`add(E)`）。`List` 接口的 `sort`、`replaceAll` 等默认方法，底层就是通过 `ListIterator` 实现的。

### 2.3 fail-fast 是尽力而为的诊断机制

`ArrayList`、`HashMap`、`HashSet`、`LinkedHashSet`、`TreeMap` 等类的迭代器都是 fail-fast：迭代器创建之后，如果集合被结构性修改（除了迭代器自己的 `remove`），迭代器会抛 `ConcurrentModificationException`。

但这个机制**不能当作正确性保证**。官方文档的措辞非常直接：

> Fail-fast iterators throw `ConcurrentModificationException` on a best-effort basis. Therefore, it would be wrong to write a program that depended on this exception for its correctness: *the fail-fast behavior of iterators should be used only to detect bugs.*

也就是说，fail-fast 的定位是「尽早暴露 bug」，不是「并发安全」。它依赖内部维护的修改计数，在没有同步的并发修改下无法给出硬保证；把 `catch (ConcurrentModificationException)` 写成正常的控制流，是误用。

### 2.4 三种迭代语义

框架里的迭代器其实分三类，混用会直接导致线上问题：

| 语义 | 典型实现 | 迭代期间并发修改 | 抛 CME |
|---|---|---|---|
| fail-fast | `ArrayList`、`HashMap`、`HashSet`、`TreeMap` | 行为未定义 | 尽力而为抛出 |
| 弱一致 | `ConcurrentHashMap`、`ConcurrentLinkedQueue`、`EnumSet` | 可与其它操作并发 | 永不抛出 |
| 快照 | `CopyOnWriteArrayList` | 看到创建迭代器那一刻的状态 | 永不抛出 |

弱一致的官方定义（`java.util.concurrent` 包文档）是：迭代器可以与其它操作并发执行，永不抛 `ConcurrentModificationException`，保证在迭代器创建时已存在的元素恰好被遍历一次，并且可能（但不保证）反映创建之后的修改。

## 3 List：ArrayList 与 LinkedList

### 3.1 ArrayList 的延迟初始化与扩容

`ArrayList` 是基于数组的列表。文档说无参构造器「构造一个初始容量为 10 的空列表」，但源码显示这 10 个槽位并不是立刻分配的：无参构造把内部数组指向一个共享的空数组常量，源码注释写明「任何 `elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA` 的空 `ArrayList`，在第一次添加元素时会被扩展到 `DEFAULT_CAPACITY`（10）」。所以 `new ArrayList<>()` 本身不分配存储，第一次 `add` 才分配。

扩容策略在源码里是「旧容量 + 旧容量右移一位」，即优先按 1.5 倍增长。**但这不是官方承诺**：`ArrayList` 文档明确说，除「添加一个元素具有常数均摊时间代价」这一点之外，增长策略的细节不作规定。因此依赖「一定是 1.5 倍」来推算内存占用的代码是脆弱的。

`add` 与 `addLast` 是均摊常数时间：添加 n 个元素总共需要 O(n) 时间。如果能预估元素数量，可以用 `ensureCapacity` 提前扩容，用 `trimToSize` 在大量删除后归还空间。

### 3.2 LinkedList 的双向链表

`LinkedList` 是 `List` 与 `Deque` 的双向链表实现，允许包括 `null` 在内的所有元素。它的每个节点在源码中包含三部分：元素本身、`next` 与 `prev` 引用，因此每个元素都要额外付出两个引用和一个节点对象的开销。

`LinkedList` 的价值不在「随机访问慢」这个反面结论，而在它同时是 `Deque`：需要频繁在两端插入删除、且不需要按下标访问时，它是合理选择。

### 3.3 按下标访问与按位置插入的代价

| 操作 | `ArrayList` | `LinkedList` |
|---|---|---|
| `get(int)` | O(1) | O(n) |
| 末尾 `add` | 均摊 O(1) | O(1) |
| 中间 `add(int, E)` | O(n)，需要搬移元素 | 定位 O(n) + 改指针 O(1) |
| `contains` / `indexOf` | O(n) | O(n) |

关键点：中间插入对两者都是 O(n)。`LinkedList` 省下的只是搬移元素的常数，代价是多一次遍历定位；因此「链表插入一定比数组快」是常见误解。

### 3.4 Arrays.asList 的固定长度列表

`Arrays.asList` 返回的是**固定长度**的列表，由传入的数组支撑：数组的改动会反映到列表中。列表本身可以修改（`set` 可用），但所有会改变长度的方法（`add`、`remove`、`clear`）都会抛 `UnsupportedOperationException`，文档的原话是「这些方法让列表保持不变并抛出 `UnsupportedOperationException`」。

```java
List<String> names = Arrays.asList("a", "b", "c");
names.set(0, "z");     // 可以
names.add("d");        // UnsupportedOperationException
```

需要可变列表时应当显式复制：`new ArrayList<>(Arrays.asList(...))`。

## 4 队列与双端队列

### 4.1 Queue 与 Deque 的契约

`Queue` 定义了两种风格的方法：抛异常的 `add`/`remove`/`element`，以及返回特殊值的 `offer`/`poll`/`peek`。`Deque` 在两端都提供这两组方法，并额外支持栈语义（`push`、`pop`、`peek`）。

### 4.2 ArrayDeque：环形数组与禁止 null

`ArrayDeque` 是 `Deque` 的可伸缩数组实现，文档明确写明**禁止 null 元素**，并给出两条选型建议：用作栈时很可能比 `Stack` 快，用作队列时很可能比 `LinkedList` 快。无参构造器的初始容量足以容纳 16 个元素。

「环形数组」这个说法在官方文档里没有出现，它来自源码注释——内部用 `head` 与 `tail` 两个下标在数组上循环移动，下标按模递增。这也是它不需要搬移元素就能在两端操作的原因。

### 4.3 PriorityQueue：优先堆与比较器

`PriorityQueue` 是基于优先堆的无界队列，元素按自然序或构造时提供的 `Comparator` 排序，**不允许 null 元素**，并且**不是线程安全的**——文档建议改用 `PriorityBlockingQueue`。

它的复杂度分布值得记住：`offer`、`poll`、`remove()`、`add` 是 O(log n)；`peek`、`element`、`size` 是常数；`remove(Object)` 与 `contains(Object)` 是线性。默认初始容量为 11。

也就是说，`PriorityQueue` 只保证「每次取到的是当前最小的元素」，**不保证遍历顺序有序**——遍历它得到的是堆的内部顺序，不是排序结果。

## 5 Set：去重与顺序

### 5.1 HashSet：HashMap 加哑元

`HashSet` 内部就是一个 `HashMap`：源码里有一个 `static final Object PRESENT = new Object();`，`add(e)` 的实现是 `map.put(e, PRESENT) == null`。因此 `HashSet` 的全部性能特征、扩容行为与 `HashMap` 完全一致，包括允许 `null` 元素。

构造函数里的 `initialCapacity` 语义与 `HashMap` 相同：传的是桶数，而不是期望元素个数。从 JDK 19 起提供了 `HashSet.newHashSet(int numElements)`，按期望元素个数建表。

### 5.2 LinkedHashSet：插入序与按 size 迭代

`LinkedHashSet` 在哈希表之上维护一条贯穿所有元素的双向链表，这条链表定义了 encounter order（迭代顺序），也就是**插入顺序**：最早插入的元素在最前，最晚插入的在最后。文档特别说明，对已存在的元素再次 `add` **不会改变**它的位置。

它与 `HashSet` 的性能差异有两点：

- 基本操作（`add`、`contains`、`remove`）仍是常数时间，但因为要维护链表，整体略慢于 `HashSet`；
- **迭代开销与元素个数成正比，与容量无关**；而 `HashSet` 的迭代开销与容量成正比。这意味着 `LinkedHashSet` 对「初始容量设得过大」的惩罚比 `HashSet` 轻。

文档还给出了它的典型用途：把任意 `Set` 复制成 `LinkedHashSet`，得到一个顺序与原集合一致的副本，代价远低于 `TreeSet`。

### 5.3 TreeSet：有序集合与 NavigableSet

`TreeSet` 是基于 `TreeMap` 的 `NavigableSet` 实现，`add`、`remove`、`contains` 保证对数时间，并提供 `first()`、`last()`、`floor()`、`ceiling()`、`higher()`、`lower()`、`headSet()`、`tailSet()`、`subSet()` 等导航与视图方法。它与 `TreeMap` 共享同一套排序契约，见第 9 节。

### 5.4 EnumSet：位向量

`EnumSet` 要求所有元素来自**同一个枚举类型**，内部用**位向量**表示，文档称这种表示「极其紧凑且高效」，所有基本操作都是常数时间，且不允许 `null`。枚举类型的集合运算（并集、交集、差集）在位向量上是逐位操作，几乎没有额外开销。

`EnumMap` 是它的映射版本：键必须来自同一枚举类型，内部用**数组**表示，不允许 `null` 键，但允许 `null` 值，基本操作同样是常数时间。

## 6 HashMap 的结构

### 6.1 桶、扰动与下标

`HashMap` 的核心是一个长度为 n 的桶数组，每个桶里是一条链表或一棵红黑树。查找一个键分两步：先算出哈希值，再用它定位桶。

哈希值不是直接用 `key.hashCode()`，而是先做一次**扰动**。JDK 25 源码中的 `hash` 方法是：

```java
static final int hash(Object key) {
    int h;
    return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
}
```

把哈希值的高 16 位右移到低位再与原值异或，目的是让高位也参与桶定位，减少因为哈希值高位分布不均造成的碰撞。JDK 7 的扰动函数更复杂（多轮右移异或），JDK 8 起简化为现在这个形式。

桶下标用 `(n - 1) & hash` 计算，等价于对 n 取模——但只在 n 是 2 的幂时成立。

### 6.2 容量必须是 2 的幂

源码注释在两处明确这一点：默认初始容量常量旁写着「MUST be a power of two」，桶数组字段旁写着「When allocated, length is always a power of two」。用户传入的初始容量会被 `tableSizeFor` 向上取整到最近的 2 的幂。

容量是 2 的幂带来两个直接好处：`hash & (n - 1)` 取代取模运算；扩容时一个节点要么留在原位，要么移到「原位 + 旧容量」，不需要重新计算哈希（见 7.2）。

### 6.3 负载因子与阈值

`HashMap` 有两个影响性能的参数：初始容量（桶数）与负载因子（桶数组允许被填到多满）。默认初始容量是 16，默认负载因子是 0.75。阈值等于容量乘以负载因子，元素个数超过阈值就触发扩容。

文档对此的权衡说明是：默认值 0.75 在时间与空间之间提供了较好的折中；更高的负载因子降低空间开销但增加查找成本；迭代集合视图的耗时与「容量 + 元素个数」成正比，因此在重视迭代性能时不应把初始容量设得过高、或把负载因子设得过低。

源码里的常量取值是：

| 常量 | 取值 | 含义 |
|---|---|---|
| `DEFAULT_INITIAL_CAPACITY` | `1 << 4`（16） | 默认初始容量 |
| `MAXIMUM_CAPACITY` | `1 << 30` | 容量上限 |
| `DEFAULT_LOAD_FACTOR` | `0.75f` | 默认负载因子 |
| `TREEIFY_THRESHOLD` | `8` | 桶内节点数达到该值时考虑树化 |
| `UNTREEIFY_THRESHOLD` | `6` | 树拆分后节点数不超过该值时退化回链表 |
| `MIN_TREEIFY_CAPACITY` | `64` | 表长度低于该值时不树化，只扩容 |

### 6.4 null 键与 null 值

`HashMap` 允许 `null` 键和 `null` 值，这也是它与 `Hashtable`、`ConcurrentHashMap` 的重要差别。从 6.1 的扰动函数可以看到，`null` 键的哈希值恒为 0，因此它永远落在 0 号桶。

因为允许 `null` 值，`get` 返回 `null` 有两种含义：键不存在，或者键存在但映射到 `null`。需要区分时用 `containsKey`。

## 7 HashMap 的扩容与树化

### 7.1 扩容触发：先插入后判断

扩容的判断在 `putVal` 的末尾：

```java
if (++size > threshold)
    resize();
```

注意顺序：先插入、再自增、再比较。这意味着扩容发生在元素个数**超过**阈值的那一刻，而不是达到阈值时。扩容时容量翻倍（`newCap = oldCap << 1`），阈值同样翻倍；到达 `MAXIMUM_CAPACITY` 后不再扩容。

### 7.2 拆分：为什么是原位或原位加旧容量

扩容时旧桶里的节点要重新分布。判定依据不是重新算哈希，而是看哈希值的一个特定位：

```java
if ((e.hash & oldCap) == 0)
    // 留在原位 newTab[j]
else
    // 移到 newTab[j + oldCap]
```

原因很直接：容量翻倍后 `newCap - 1` 比 `oldCap - 1` 多出一个高位比特，节点在新表中的下标只取决于这一位是 0 还是 1。是 0 就留在原位，是 1 就移到「原位 + 旧容量」。因此一次扩容的拆分代价与元素个数成正比，而不是与「容量 × 元素个数」成正比。

JDK 25 源码在拆分单节点的那条分支上写着 `// preserve order`，说明拆分过程保持了节点在原链表中的相对顺序，即尾插。

### 7.3 树化的完整条件

「链表长度到 8 就转红黑树」是通行说法，但不够准确。源码里的判断是：

```java
if (binCount >= TREEIFY_THRESHOLD - 1)
    treeifyBin(tab, hash);
```

`binCount` 是新节点在桶内链表中的位置下标，所以条件成立时，桶里**已经有 8 个节点，正在插入第 9 个**。

紧接着 `treeifyBin` 还有一个前置检查：

```java
if (tab == null || (n = tab.length) < MIN_TREEIFY_CAPACITY)
    resize();
```

也就是说，**表长度小于 64 时不树化，只扩容**。这条规则的意义在于：桶内节点变多更可能是容量不足造成的，扩容能直接摊薄碰撞；此时建树既昂贵又解决不了根本问题。只有表已经足够大、碰撞仍然严重时，才值得付出红黑树的代价。

```mermaid
flowchart TD
    P[put 插入节点] --> B{桶为空?}
    B -->|是| N[直接放入]
    B -->|否| L[遍历桶内链表或树]
    L --> F{找到相等 key?}
    F -->|是| U[覆盖旧值]
    F -->|否| A[追加到末尾]
    A --> T{桶内已有 8 个<br/>且正在插入第 9 个?}
    T -->|否| S[插入完成]
    T -->|是| C{表长度 >= 64?}
    C -->|否| R[resize 扩容<br/>不树化]
    C -->|是| TR[treeifyBin 建红黑树]
    N --> S2[++size]
    U --> S2
    S --> S2
    TR --> S2
    R --> S2
    S2 --> Q{size > threshold?}
    Q -->|否| E[结束]
    Q -->|是| R2[resize 翻倍<br/>按 hash & oldCap 拆分]
    classDef insert fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef grow fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class P,N,L,A,S,S2,U,TR insert
    class B,F,T,C,Q decide
    class R,R2,E grow
```

### 7.4 退化与 Comparable 破平局

树化之后，如果扩容拆分导致某个子树节点数不超过 `UNTREEIFY_THRESHOLD`（6），源码会调用 `untreeify` 把它退化回链表；删除节点时若树变得过小，同样会退化。

红黑树内部比较键时并不只用 `equals`。源码会先尝试 `comparableClassFor` 与 `compareComparables`：如果键实现了 `Comparable` 且类型可比，就用比较顺序打破平局——文档对此的表述是「当键是 `Comparable` 时，本类可能使用键之间的比较顺序来帮助打破平局」。如果比较结果仍为 0，才进入 `tieBreakOrder`：先比较类名（`getClass().getName()`），仍相同则比较 `System.identityHashCode`。这保证了两个不相等的键在树里总有确定的先后，树结构才能维持。

### 7.5 版本差异：JDK 7 头插与并发问题

JDK 7 的 `HashMap` 在扩容搬运节点时使用**头插法**（`e.next = newTable[i]; newTable[i] = e;`），JDK 8 起改为尾插并保持顺序（7.2 提到的 `// preserve order`）。JDK 7 的扰动函数也与 JDK 8 之后不同。这些都可以在两版源码中直接看到。

关于「并发访问导致问题」：OpenJDK 的 bug 库里有官方记录，**JDK-7027300「Unsynchronized HashMap access causes endless loop」**（fixVersion 为 8），Oracle 工程师在其中评论「我在其他场合也见过 HashMap 并发更新时的无限循环」；另有 **JDK-6423457「(coll) High cpu usage in HashMap.get()」**。因此「未同步的并发访问会让 HashMap 陷入死循环或 CPU 打满」有一手依据。

需要说明的是：**「头插法 → 并发扩容 → 形成环形链表 → 死循环」这一具体因果链，我没有找到一手来源**——JBS 全文检索、源码注释与 JEP 中都没有明确表述，网上流传的说法均为二手资料。可以确定的是 JDK 7 源码确为头插、并发导致的死循环有官方 bug 记录，两者之间的机制细节属于推断。树化改动的一手依据是 **JEP 180** 与 **JDK-8023463**。

### 7.6 newHashMap：按期望条目数建表

从 JDK 19 起，`HashMap` 提供了静态工厂 `newHashMap(int numMappings)`。它与 `new HashMap(initialCapacity)` 的区别在于参数含义：前者传的是**期望的映射条数**，内部按 `ceil(numMappings / 0.75)` 折算容量；后者传的是**桶数**，还会被向上取整到 2 的幂。文档在两个带 `initialCapacity` 的构造器旁都加了 API Note，建议改用 `newHashMap`。

知道大概要放多少元素时，用它可以避免多次扩容。

## 8 LinkedHashMap：插入序、访问序与 LRU

### 8.1 双向链表与 encounter order

`LinkedHashMap` 是 `HashMap` 的子类，在哈希表之外维护一条贯穿所有条目的双向链表。源码里每个 `Entry` 多了 `before` 与 `after` 两个引用，`head` 指向最老的条目，`tail` 指向最新的条目。

这条链表定义了 encounter order。默认是**插入顺序**：对已存在的键再次 `put` 不会改变它的位置——文档的原话是「重复插入一个键不会影响其顺序」。

### 8.2 accessOrder 与 get 的结构修改

`LinkedHashMap` 有一个带 `accessOrder` 参数的构造器。`accessOrder` 为 `true` 时，链表按**访问顺序**排列：最近访问的条目移到表尾。文档列出了产生「一次访问」的方法：`put`、`putIfAbsent`、`get`、`getOrDefault`、`compute`、`computeIfAbsent`、`computeIfPresent`、`merge`；`replace` 只在值确实被替换时算一次访问；`putAll` 对每个映射算一次；**其余方法不产生访问**。

这条规则有一个重要后果：在 access-order 模式下，**仅仅调用 `get` 就是一次结构修改**，源码在 `afterNodeAccess` 中会递增修改计数。因此这种模式下的迭代器是 fail-fast 的，迭代过程中调用 `get` 会抛 `ConcurrentModificationException`。

### 8.3 removeEldestEntry 实现 LRU

`LinkedHashMap` 提供了 `removeEldestEntry(Map.Entry<K, V> eldest)` 钩子，默认实现返回 `false`。它在 `put` 与 `putAll` 插入新条目之后被调用，传入的正是链表头部那个最老的条目。把它与 access-order 模式组合，就得到一个固定容量的 LRU 缓存：

```java
public final class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int maxEntries;

    public LruCache(int maxEntries) {
        super(16, 0.75f, true);   // accessOrder = true
        this.maxEntries = maxEntries;
    }

    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > maxEntries;
    }
}
```

这段代码之所以成立，靠的是三条已经核实的规则：`accessOrder=true` 让 `get` 把条目移到表尾；`removeEldestEntry` 在插入后被调用并接收表头条目；返回 `true` 时该条目被移除。

## 9 TreeMap 与 NavigableMap

### 9.1 红黑树与对数时间

`TreeMap` 是基于红黑树的 `NavigableMap` 实现，文档保证 `containsKey`、`get`、`put`、`remove` 的时间代价为 log(n)。

### 9.2 视图与导航方法

`TreeMap` 提供三类能力：

- **范围视图**：`headMap`、`tailMap`、`subMap`，返回的是原映射的视图，不是副本；
- **首尾操作**：`firstEntry`、`lastEntry`、`pollFirstEntry`、`pollLastEntry`；
- **邻近查询**：`lowerEntry`、`floorEntry`、`ceilingEntry`、`higherEntry`，分别返回严格小于、不大于、不小于、严格大于给定键的最近条目。

这些方法返回的 `Map.Entry` 是**快照**，不支持 `setValue`。

### 9.3 排序与 equals 不一致时的行为

`TreeMap` 的键顺序由比较器决定，而 `Map` 的一般契约用 `equals` 判定键相等。文档对此有明确警告：

> the ordering maintained by a tree map... must be *consistent with `equals`* if this sorted map is to correctly implement the `Map` interface... The behavior of a sorted map *is* well-defined even if its ordering is inconsistent with `equals`; it just fails to obey the general contract of the `Map` interface.

也就是说：排序与 `equals` 不一致时，`TreeMap` 的行为仍然是良定义的（它按比较器认为相等来去重），但它不再遵守 `Map` 接口的一般契约。因此自定义比较器时必须想清楚：`compare` 返回 0 的两个键，是否也满足 `equals` 返回 `true`。

### 9.4 null 键

自然排序下 `TreeMap` 不接受 `null` 键：`get`、`put`、`containsKey` 在「使用自然排序，或比较器不允许 null 键」时对 `null` 键抛 `NullPointerException`。原因是 `null` 无法参与比较。

## 10 相等、哈希与键的正确用法

### 10.1 equals/hashCode 契约在哈希集合里的落点

《Object》文档给出的两条核心约束是：

> If two objects are equal according to the `equals` method, then calling the `hashCode` method on each of the two objects must produce the same integer result.

> must consistently return the same integer, provided no information used in `equals` comparisons on the object is modified.

落到哈希集合上：`HashMap` 用哈希值定位桶，用 `equals` 确认键；`HashSet` 用 `equals` 判重。因此「重写 `equals` 却不重写 `hashCode`」会直接导致元素散落到不同桶里，集合去重与查找全部失效——两个 `equals` 为 `true` 的对象被当成不同元素。

### 10.2 可变键为什么破坏 Map

《Map》文档对此有一句直接警告：

> Note: great care must be exercised if mutable objects are used as map keys. The behavior of a map is **not specified** if the value of an object is changed in a manner that affects `equals` comparisons while the object is a key in the map.

原因是：对象作为键放进去之后，如果参与 `equals`/`hashCode` 的字段被修改，它的哈希值随之改变，但条目仍留在**原来的桶**里。后续用同一个对象去查找，算出的桶下标已经不同，于是「明明放进去过，却查不到」。

这不是哈希表出错，而是键破坏了自身契约。因此参与 `equals`/`hashCode` 的字段必须不可变。

### 10.3 哈希碰撞与性能退化

`HashMap` 文档指出：使用大量 `hashCode()` 相同的键，必然会拖慢任何哈希表的性能。正常情况下 `get` 与 `put` 是常数时间，前提是哈希函数能把元素均匀分散到桶中；大量碰撞时，桶内链表会变长，极端情况下退化为线性扫描——树化正是为了缓解这种情况，而不是消除它。

### 10.4 record 作为键

`record` 的 `equals` 与 `hashCode` 由组件自动生成，组件字段是 `private final`，因此它天然满足「参与相等性的状态不变」这一要求，是哈希键的理想选择。但 `record` 只是**浅不可变**：如果组件是可变集合或数组，内部状态仍可能被改写，这时仍需防御性复制。

## 11 Comparable 与 Comparator

### 11.1 自然序与 consistent with equals

`Comparable` 定义类型的自然序。《Comparable》文档强烈建议（但不强制）自然序与 `equals` 一致：

> It is strongly recommended (though not required) that natural orderings be consistent with equals. This is so because sorted sets (and sorted maps) without explicit comparators behave 'strangely' when they are used with elements (or keys) whose natural ordering is inconsistent with equals.

`Comparator` 把「一致」定义得很精确：`c.compare(e1, e2) == 0` 与 `e1.equals(e2)` 的布尔值相同。文档同样警告，用与 `equals` 不一致的比较器去排序有序集合或有序映射时要格外小心。

### 11.2 Comparator 的组合

从 JDK 8 起，`Comparator` 提供了一组可组合的工厂方法：`comparing` 按一个键函数提取比较依据，`thenComparing` 在前一个比较结果为 0 时追加下一级依据，`nullsFirst` 与 `nullsLast` 分别把 `null` 视为小于或大于非 null 值。

```java
Comparator<Order> byStatusThenTime = Comparator
        .comparing(Order::status)
        .thenComparing(Order::createdAt);
```

### 11.3 排序稳定性与 List.sort

`List.sort(Comparator)` 必须是**稳定**的：不得重排相等的元素。它的默认实现是先把元素取出到数组、排序、再逐个写回——文档说明这样做是为了避免对链表原地排序导致的 n² log(n) 代价。

## 12 不可变集合与不可修改视图

### 12.1 不可变工厂

| 工厂 | since | 说明 |
|---|---|---|
| `List.of` / `Set.of` / `Map.of` | 9 | 不可修改，不允许 null |
| `List.copyOf` / `Set.copyOf` / `Map.copyOf` | 10 | 从已有集合复制出不可修改副本 |

它们的共同契约是：

- 不允许 `null` 元素，传入 `null` 抛 `NullPointerException`；
- 任何修改方法都抛 `UnsupportedOperationException`；
- `Set.of` / `Map.of` 遇到重复元素或重复键抛 `IllegalArgumentException`；
- 它们是**值语义**（value-based）的：应把相等的实例视为可互换，不要用它们做同步锁。

`List.copyOf` 按原集合的迭代顺序返回不可修改列表。`Set.copyOf` 与 `Map.copyOf` 的文档说明，如果传入的集合在之后被修改，返回的集合不会反映这些修改；同时实现注记指出，**如果传入的已经是不可修改集合，`copyOf` 一般不会真的复制**——所以不要指望靠 `copyOf` 得到一个与原对象隔离的副本。

### 12.2 不可修改视图与独立副本

`Collections.unmodifiableList` 等方法返回的是**不可修改视图**：

> Returns an unmodifiable **view** of the specified list. Query operations on the returned list 'read through' to the specified list...

视图意味着：查询会穿透到底层集合，底层集合的改动对视图可见。因此「不可修改视图」不等于「不可变集合」——持有底层引用的一方仍然可以改内容。

| 方式 | 是否独立副本 | 底层改动是否可见 |
|---|---|---|
| `Collections.unmodifiableList(list)` | 否，视图 | 可见 |
| `List.copyOf(list)` | 是（对可变原集合而言） | 不可见 |
| `List.of(...)` | 是 | 不适用 |

### 12.3 迭代顺序不确定

`Set.of` 与 `Map.of` 的文档明确写道：

> The iteration order of set elements is unspecified and is subject to change.

也就是说，不要依赖 `Set.of` 或 `Map.of` 的遍历顺序。需要确定顺序时用 `LinkedHashSet` / `LinkedHashMap`，或显式排序。

## 13 并发集合

### 13.1 ConcurrentHashMap 的模型

`ConcurrentHashMap` 的类描述第一句是「与 `Hashtable` 类似但与 `HashMap` 不同，本类不允许 `null` 作为键或值」。文档给出的理由是：因为映射中的键和值永不为 `null`，`null` 可以作为「当前没有任何结果」的可靠原子指示。

实现模型可以从源码直接读到：

- `putVal` 的第一行就是 `if (key == null || value == null) throw new NullPointerException();`
- 桶为空时用 `casTabAt` 做 CAS 插入，源码注释写着 `// no lock when adding to empty bin`；
- 桶非空时进入 `synchronized (f)`，锁的是**桶的首节点**，不是整张表；
- `Segment` 类仍然存在，但源码注释写明它只在序列化时以最小形式实例化，已不参与并发控制。

文档也印证了这一点：读取操作不需要加锁，并且**不支持**以阻止所有访问的方式锁住整张表。

### 13.2 原子方法与 mapping function 的约束

`ConcurrentHashMap` 的 `putIfAbsent`、`remove(k, v)`、`replace(k, v)`、`replace(k, v, v)` 在文档里统一标注「除了动作是原子执行的之外」；`compute` 与 `computeIfPresent` 标注「整个方法调用是原子执行的」。

这些方法对传入的函数有硬约束：

- `compute` / `computeIfPresent`：`The remapping function must not modify this map during computation.`
- `computeIfAbsent`：`The mapping function must not modify this map during computation.`
- `merge`：不得尝试更新本映射的其他映射项。

递归更新会抛 `IllegalStateException`——文档说明这是「计算过程可检测地尝试了递归更新，且该更新否则永远无法完成」。此外文档提醒，计算期间其它线程的更新可能被阻塞，因此**计算函数应当短而简单**。

批量操作 `forEach`、`search`、`reduce` 接受 `parallelismThreshold` 参数：当前映射规模小于阈值时顺序执行；传 `Long.MAX_VALUE` 抑制全部并行；传 `1` 获得最大并行度。

### 13.3 弱一致迭代器与 size 的语义

`ConcurrentHashMap` 的迭代器、`Spliterator` 与枚举返回的元素，反映的是「迭代器创建时或之后某一时刻」哈希表的状态，并且**不抛 `ConcurrentModificationException`**；`keySet()`、`values()`、`entrySet()` 视图的迭代器与 `Spliterator` 是弱一致的。

`size()`、`isEmpty()`、`containsValue()` 这类聚合方法在并发更新下只有近似意义。文档的原话是：

> the results of aggregate status methods including size, isEmpty, and containsValue are typically useful only when a map is not undergoing concurrent updates in other threads. Otherwise the results of these methods reflect transient states that may be adequate for monitoring or estimation purposes, but not for program control.

也就是说，`size()` 可以用于监控和估算，**不能用于程序控制**——不能写 `if (map.size() == 0)` 之后假设没有其它线程在插入。

### 13.4 Hashtable、synchronizedMap 与 ConcurrentHashMap

| | 同步方式 | 允许 null | 迭代器 |
|---|---|---|---|
| `Hashtable` | 方法级同步 | 键值都不允许 | fail-fast |
| `Collections.synchronizedMap` | 包装器，同步在包装对象上 | 取决于被包装的映射 | 取决于被包装的映射 |
| `ConcurrentHashMap` | 空桶 CAS + 锁桶首节点；读不加锁 | 键值都不允许 | 弱一致 |

`Collections.synchronizedMap` 有一条容易踩的约束：遍历返回映射的任何集合视图（通过 `Iterator`、`Spliterator` 或 `Stream`）时，**必须手动在返回的映射上同步**。

需要说明的是，「整表锁 vs 桶头锁」这个对比在官方文档里没有并排的对照表，它的依据来自源码；官方文档能确认的是 `Hashtable` 是同步的、`ConcurrentHashMap` 的读操作不需要加锁且不支持整表加锁。

### 13.5 CopyOnWriteArrayList

`CopyOnWriteArrayList` 的所有修改操作都是**复制一份新的底层数组**后替换。文档对此的评价是：

> This is ordinarily too costly, but may be more efficient than alternatives when traversal operations vastly outnumber mutations.

它的迭代器是快照式的：使用创建迭代器那一刻的数组引用，保证不抛 `ConcurrentModificationException`，也**不会反映**创建之后列表的任何增删改。迭代器上的 `remove`、`set`、`add` 一律抛 `UnsupportedOperationException`。它允许 `null` 元素。

适用场景非常明确：读远多于写。写多时每次修改都要复制整个数组，代价不可接受。

### 13.6 BlockingQueue 家族

`BlockingQueue` 家族用于线程间传递数据。共同约束是**不接受 `null` 元素**：`null` 被用作 `poll` 操作失败的哨兵值。

| 实现 | 容量 | 公平策略 | 备注 |
|---|---|---|---|
| `ArrayBlockingQueue` | 有界，创建后容量不可变 | 可选，默认不保证 FIFO | 传 `fairness=true` 时按 FIFO 授予线程访问权 |
| `LinkedBlockingQueue` | 可选有界，未指定时为 `Integer.MAX_VALUE` | 无 | |
| `SynchronousQueue` | 无内部容量，连 1 个都不缓存 | 可选 | 插入必须等待一个线程取走 |
| `PriorityBlockingQueue` | 逻辑无界 | — | 不允许 null；迭代器不保证有序；可能因资源耗尽而 OOM |
| `DelayQueue` | 无界 | — | 元素到期（`getDelay` ≤ 0）才可移除 |

「`PriorityBlockingQueue` 逻辑无界」意味着它的 `put` 永远不会因为容量而阻塞，代价是元素堆积可能导致 `OutOfMemoryError`。

## 14 选型与综合实践

### 14.1 按访问模式选实现

```mermaid
flowchart TD
    S[要存一组对象] --> Q1{需要按键查找?}
    Q1 -->|是| M{需要按键有序?}
    M -->|是| TM[TreeMap<br/>log n]
    M -->|否| O{需要可预期顺序?}
    O -->|是| LHM[LinkedHashMap<br/>插入序或访问序]
    O -->|否| H{多线程并发写?}
    H -->|是| CHM[ConcurrentHashMap]
    H -->|否| HM[HashMap]
    Q1 -->|否| Q2{需要去重?}
    Q2 -->|是| ST{需要顺序?}
    ST -->|按比较器有序| TS[TreeSet]
    ST -->|插入序| LHS[LinkedHashSet]
    ST -->|不需要| HS[HashSet]
    Q2 -->|否| Q3{主要按下标访问?}
    Q3 -->|是| AL[ArrayList]
    Q3 -->|两端操作| AD[ArrayDeque]
    Q3 -->|按优先级取| PQ[PriorityQueue]
    classDef decide fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef pick fill:#dcfce7,stroke:#16a34a,color:#14532d
    class Q1,M,O,H,Q2,ST,Q3 decide
    class TM,LHM,CHM,HM,TS,LHS,HS,AL,AD,PQ pick
```

选型时按顺序问四个问题：是否需要按键查找、是否需要顺序、是否需要去重、是否并发写入。答案通常能直接指向一个实现；真正需要权衡的只有少数几处：

- **顺序的代价**：`LinkedHashMap` 只多一条链表，`TreeMap` 每次操作退化到对数时间。需要顺序时先考虑 `LinkedHashMap`，只有确实需要按键有序或范围查询时才用 `TreeMap`。
- **迭代的代价**：`HashSet` 的迭代与容量成正比，`LinkedHashSet` 与元素个数成正比。容量可能远大于元素个数时，这个差别会显现出来。
- **并发的代价**：`ConcurrentHashMap` 比 `HashMap` 贵，但远好于整表加锁；`CopyOnWriteArrayList` 只在读远多于写时才划算。

### 14.2 一个综合示例

下面这段代码把本章的几条规则串起来：接口声明类型、用 `newHashMap` 预置容量、用 `LinkedHashMap` 保持顺序、用 `computeIfAbsent` 做分组、用 `List.copyOf` 冻结结果。

```java
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class OrderBook {
    private final Map<String, List<Order>> byCustomer = new LinkedHashMap<>();

    public void add(Order order) {
        // computeIfAbsent 在键不存在时创建列表，避免手工 containsKey + put
        byCustomer.computeIfAbsent(order.customerId(), key -> new ArrayList<>())
                  .add(order);
    }

    public List<Order> ordersOf(String customerId) {
        List<Order> orders = byCustomer.get(customerId);
        // 返回不可修改副本，调用方不能反向修改内部状态
        return orders == null ? List.of() : List.copyOf(orders);
    }

    public Map<String, Integer> countByCustomer() {
        Map<String, Integer> counts = LinkedHashMap.newLinkedHashMap(byCustomer.size());
        byCustomer.forEach((customerId, orders) -> counts.put(customerId, orders.size()));
        return counts;
    }
}
```

这段代码里有三个刻意的选择：

1. `computeIfAbsent` 把「检查是否存在」和「创建并放入」合成一次操作，避免了 `if (!map.containsKey(k)) map.put(k, new ArrayList<>())` 这种先查后写的重复查找；
2. `List.copyOf` 让调用方拿到不可修改副本；注意如果传入的已经是不可修改集合，`copyOf` 一般不会真的复制；
3. `LinkedHashMap` 让 `countByCustomer` 的结果顺序与插入顺序一致，因为结果会被直接展示给用户。

### 14.3 版本演进与预览 API

集合框架的演进有一条清晰的主线：JDK 8 引入树化与 Lambda 友好的默认方法，JDK 9 提供不可变工厂，JDK 10 提供 `copyOf`，JDK 19 提供按期望元素数建表的 `newHashMap` / `newHashSet` / `newLinkedHashSet`，JDK 21 通过 JEP 431 补上首尾操作与反向视图。

JDK 27 的 JEP 531（延迟常量，第三次预览）继续在这条线上推进：Java SE 27 的 `List` 文档中已经可以确认 `List.ofLazy(int size, IntFunction<? extends E> computingFunction)`，并标注为 Preview。InfoQ 的报道称该轮预览为 `List`、`Set`、`Map` 三种集合都提供了 `ofLazy` 工厂；本篇只核实了 `List` 的官方文档，`Set` 与 `Map` 的对应方法未逐一核实。预览 API 需要 `--enable-preview` 才能编译运行，不应写入生产代码。

## 本章小结

集合框架可以收拢为四条主线：

1. **契约与代价分离**：接口表达能力，实现决定代价。声明类型用接口，构造时按访问模式选实现。
2. **哈希换时间**：`HashMap` 用桶数组加扰动换常数时间，代价是必须维护 `equals`/`hashCode` 契约、键必须不可变、容量必须预估。扩容靠「哈希值的一位」拆分，代价与元素个数成正比；树化只在桶内已有 8 个节点再插入第 9 个、且表长已达 64 时发生。
3. **顺序是额外的成本**：`LinkedHashMap` 用一条链表换插入序或访问序，`TreeMap` 用红黑树换按键有序，迭代开销的差异（容量 vs 元素个数）往往比单次操作的差异更早暴露。
4. **并发要换实现**：非并发集合的 fail-fast 只是诊断机制；并发场景要选 `ConcurrentHashMap`、`CopyOnWriteArrayList` 或 `BlockingQueue` 家族，并接受弱一致迭代器与 `size()` 只适合估算。

面对一段陌生代码，可以按这个顺序提问：它用的是哪个实现、这个实现的代价在哪、键是否不可变、顺序是否被依赖、并发是否被正确处理。

## 练习

1. 写一个程序验证 `ArrayList` 的延迟初始化：用一个自定义元素反复 `add`，观察扩容发生的时机，并说明为什么这与「初始容量 10」的文档描述并不矛盾。
2. 构造一组 `hashCode()` 全部相同的键，插入 `HashMap` 并测量 `get` 耗时随规模的变化；再把它们改成 `Comparable`，观察行为差异。
3. 写一段代码把可变对象作为 `HashMap` 的键，放入后修改参与 `equals` 的字段，再尝试查找，解释结果。
4. 用 `LinkedHashMap` 的 access-order 模式实现固定容量的 LRU 缓存，并用测试验证「最近访问的条目不会被淘汰」。
5. 验证 access-order 模式下「迭代过程中调用 `get` 会抛 `ConcurrentModificationException`」，并说明源码里哪一步让它成为结构修改。
6. 分别用 `TreeMap` 与 `LinkedHashMap` 实现「按插入顺序输出、按范围查询」的需求，比较两者能否同时满足，说明取舍。
7. 写一个 `Comparator`，使它与 `equals` 不一致（例如只比较订单状态），然后用 `TreeMap` 存放两个 `equals` 为 `false` 但 `compare` 为 0 的键，观察结果并解释文档中的警告。
8. 比较 `Collections.unmodifiableList` 与 `List.copyOf`：构造一个可变列表，分别用两种方式包装，再修改原列表，观察两种结果并解释原因。
9. 验证 `Arrays.asList` 的 `set` 可用而 `add` 抛 `UnsupportedOperationException`，并说明它与 `List.of` 的差别。
10. 写一个程序说明 `HashSet` 的迭代顺序不可依赖：插入若干元素，打印迭代顺序，再插入一个元素后重新打印。
11. 用 `ConcurrentHashMap` 的 `computeIfAbsent` 实现一个线程安全的懒加载注册表，并验证在 mapping function 里修改同一个映射会发生什么。
12. 写一个生产者-消费者示例，分别用 `ArrayBlockingQueue` 与 `SynchronousQueue`，观察两者在容量与阻塞行为上的差别。
13. 验证 `ConcurrentHashMap` 的迭代器在并发写入下不抛 `ConcurrentModificationException`，并同时验证 `size()` 在并发下不精确。
14. 用 `SequencedCollection` 的 `reversed()` 与 `getFirst`/`getLast` 改写一段原本需要手动取首尾的代码，并验证反向视图的修改会写回原集合。
15. 为一个枚举类型分别用 `EnumSet` 与 `HashSet` 存储一百万个元素，比较内存与基本操作耗时，并解释位向量表示带来的差异。

---

> 本章由 Agent 按用户指派产出（`status: seed`），依据上述 Java SE 25 官方文档、OpenJDK 源码、JEP 与 JBS 记录整理，待用户审阅后自行调整状态。JDK 7 头插与并发死循环的因果链缺少一手来源，已在 7.5 节按「源码可核 / 官方 bug 记录 / 二手推断」分开表述。
