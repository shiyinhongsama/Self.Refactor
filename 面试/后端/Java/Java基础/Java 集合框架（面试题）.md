---
uid: 2026-12-11-0002
title: Java 集合框架（面试题）
type: interview
domain: 面试
stack: java
topic: 语言基础/集合
status: seed
created: 2026-12-11
updated: 2026-12-11
source:
  - 用户指派：根据学习笔记《Java 集合框架》（后端/Java/Java基础/）生成面试题与标准答案，按 AGENTS.md §2.3 通道一、§3.5 目录镜像规则产出
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedHashSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashSet.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayList.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayDeque.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeMap.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/EnumSet.html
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
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Hashtable.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html
  - https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Comparable.html
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/HashMap.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/HashSet.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/LinkedHashMap.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/ArrayList.java
  - https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/java.base/share/classes/java/util/concurrent/ConcurrentHashMap.java
  - https://github.com/openjdk-mirror/jdk7u-jdk/blob/master/src/share/classes/java/util/HashMap.java
  - https://openjdk.org/jeps/431
  - https://openjdk.org/jeps/180
  - https://bugs.openjdk.org/browse/JDK-7027300
  - https://bugs.openjdk.org/browse/JDK-8023463
related:
  - "[[Java 集合框架]]"
  - "[[面试准备自检清单]]"
covers:
  - "[[Java 集合框架]]"
tags:
  - domain/面试
  - stack/java
  - type/interview
  - status/seed
---

# Java 集合框架（面试题）

配套学习笔记：[[Java 集合框架]]（covers 关系：本篇 → 学习笔记）。

使用方式：先脱稿回答，再对照标准答案；代码题先预测输出，再写最小程序验证。题目按学习笔记章节组织，追问用于模拟连环深入。「实战复盘」段由本人在真实面试后补充。

## 1 集合框架的整体图景

**Q1. `Collection` 和 `Map` 为什么不放在同一棵接口树里？**

标准答案：因为两者的基本单位不同。`Collection` 表达「一组元素」，`Map` 表达「键到值的映射」，`Map` 的基本单位是键值对而不是单个元素。强行让 `Map` 继承 `Collection` 会迫使它回答「你的元素是什么」这类没有意义的问题。框架因此把 `Map` 作为独立的接口，配套的 `keySet()`、`values()`、`entrySet()` 三个视图才把它接回 `Collection` 世界。

追问：那 `Map` 的三种视图分别是什么语义？——`keySet()` 返回键的 `Set`、`values()` 返回值的 `Collection`（因为值可重复）、`entrySet()` 返回键值对的 `Set`，都是**视图**，对视图的修改会写回原映射（`entrySet()` 的迭代器支持 `setValue`）。

**Q2. 为什么建议「声明类型用接口，构造时选实现」？**

标准答案：因为接口只规定契约，不规定代价。`List.get(int)` 在 `ArrayList` 上是常数时间，在 `LinkedList` 上与下标成正比。用接口声明，调用方只依赖契约，实现可以随数据特征替换而不必改所有调用点；如果方法签名直接写 `ArrayList<Order>`，就把实现细节泄漏给了每一个调用方。

追问：这样做的边界在哪？——不是「永远不能出现具体类型」。返回给调用方且需要依赖具体能力（如 `ListIterator`）时可以声明更具体的接口，但不要把 `ArrayList` 这种实现类放进公共签名。

**Q3. JDK 21 的 `SequencedCollection` 解决了什么问题？`reversed()` 返回的是副本吗？**

标准答案：它补上了「有顺序的集合却缺少统一的首尾操作与反向遍历」这个缺口，提供 `getFirst`/`getLast`/`addFirst`/`addLast`/`removeFirst`/`removeLast`/`reversed`。`reversed()` 返回的是**反向视图**，不是副本：文档写明如果实现允许修改该视图，修改会写回底层集合，反过来底层集合的修改也会反映到视图中。

追问：首尾操作对所有实现都可用吗？——不一定，它们是可选操作。`TreeMap` 的 `putFirst`/`putLast` 恒抛 `UnsupportedOperationException`，因为红黑树的顺序由键的比较关系决定，无法在任意位置插入。`LinkedHashSet` 的 `addFirst`/`addLast` 若元素已存在，会把它**重定位**到首部或尾部，而不是忽略。

## 2 迭代、Iterator 与 fail-fast

**Q4. `Iterator.remove` 的约束是什么？连续调用两次会怎样？**

标准答案：`remove()` 移除的是上一次 `next()` 返回的元素，每次 `next()` 之后只能调用一次。没调 `next()` 就 `remove()`，或连续 `remove()` 两次，都抛 `IllegalStateException`。`Iterator` 的默认 `remove` 实现直接抛 `UnsupportedOperationException`，所以不可变集合的迭代器不提供删除能力。

追问：为什么遍历删除要用迭代器而不是 `list.remove(x)`？——循环里直接 `list.remove` 会改变列表结构并使迭代器失效，抛 `ConcurrentModificationException`；用迭代器自己的 `remove` 则与迭代器状态同步，是被允许的修改。

**Q5. fail-fast 能当作并发安全的保证吗？**

标准答案：不能。官方文档明确说 fail-fast 迭代器是**尽力而为**抛 `ConcurrentModificationException`，并写明「依赖这个异常来保证正确性是错误的，fail-fast 行为只应用于检测 bug」。它依赖内部维护的修改计数，在没有同步的并发修改下无法给出硬保证。把 `catch (ConcurrentModificationException)` 写成正常控制流是误用。

追问：那并发场景该用什么？——换用弱一致或快照语义的迭代器，见下一题。

**Q6. fail-fast、弱一致、快照三种迭代语义分别对应哪些实现？**

标准答案：fail-fast 对应 `ArrayList`、`HashMap`、`HashSet`、`TreeMap` 等，迭代期间被结构性修改会尽力而为抛 CME。弱一致对应 `ConcurrentHashMap`、`ConcurrentLinkedQueue`、`EnumSet`，可以与其它操作并发执行、永不抛 CME、保证创建时已存在的元素恰好被遍历一次、可能但不保证反映之后的修改。快照对应 `CopyOnWriteArrayList`，迭代器持有创建那一刻的数组引用，不抛 CME，也不反映之后的增删改。

追问：弱一致的迭代器可以 `remove` 吗？——可以，弱一致只约束「并发修改时看到什么」，不禁止迭代器自身的操作；这一点与 `CopyOnWriteArrayList` 的快照迭代器不同，后者的 `remove`/`set`/`add` 一律抛 `UnsupportedOperationException`。

## 3 List：ArrayList 与 LinkedList

**Q7. `new ArrayList<>()` 会立刻分配 10 个元素的数组吗？**

标准答案：不会。文档说无参构造器「构造一个初始容量为 10 的空列表」，但源码显示无参构造把内部数组指向一个共享的空数组常量，并注明「任何 `elementData == DEFAULTCAPACITY_EMPTY_ELEMENTDATA` 的空 `ArrayList`，在第一次添加元素时会被扩展到 `DEFAULT_CAPACITY`（10）」。所以存储是**延迟分配**的，这与文档描述并不矛盾：10 是首次扩容后的容量，不是构造时分配的容量。

追问：怎样避免多次扩容？——用 `ensureCapacity` 提前扩容，或用带初始容量的构造器；JDK 19 之后 `List` 侧有 `List.of` 系列不可变工厂，`ArrayList` 本身仍用 `ensureCapacity`/`trimToSize` 控制容量。

**Q8. `ArrayList` 的扩容是 1.5 倍吗？能依赖这个数字吗？**

标准答案：源码里 `grow()` 调用 `ArraysSupport.newLength(oldCapacity, minCapacity - oldCapacity, oldCapacity >> 1)`，即优先按「旧容量 + 旧容量右移一位」增长，也就是 1.5 倍。**但这不是官方承诺**：`ArrayList` 文档明确说，除「添加一个元素具有常数均摊时间代价」之外，增长策略的细节不作规定。依赖 1.5 倍推算内存占用的代码是脆弱的。

追问：`add` 的复杂度是多少？——文档说 `add` 与 `addLast` 是均摊常数时间，即添加 n 个元素总共需要 O(n) 时间。

**Q9. 「链表插入一定比数组快」对吗？中间插入谁更快？**

标准答案：不对。中间插入对两者都是 O(n)：`ArrayList` 需要搬移元素，`LinkedList` 需要先遍历定位再改指针。`LinkedList` 省下的只是搬移元素的常数，代价是多一次遍历。所以只有在**两端**插入删除、且不需要按下标访问时，`LinkedList` 才明显占优。

追问：`LinkedList` 的节点开销有多大？——源码中每个节点含元素本身、`next` 与 `prev` 两个引用，也就是每个元素多两个引用加一个节点对象。官方文档没有给出具体的内存数字，只能定性说「开销更大」。

## 4 队列与双端队列

**Q10. `ArrayDeque` 为什么推荐用来替代 `Stack` 和 `LinkedList`？**

标准答案：`ArrayDeque` 是 `Deque` 的可伸缩数组实现，文档明确写明**禁止 null 元素**，并给出两条建议：用作栈时很可能比 `Stack` 快，用作队列时很可能比 `LinkedList` 快。原因是它内部用数组加循环移动的下标，两端操作不需要像链表那样分配节点，也不像 `Stack` 那样带同步开销。

追问：「环形数组」是官方说法吗？——不是，它来自源码注释：内部用 `head` 与 `tail` 两个下标在数组上循环移动。官方文档只说「可伸缩数组实现」。

**Q11. `PriorityQueue` 保证遍历顺序有序吗？**

标准答案：不保证。它是基于优先堆的无界队列，只保证每次 `poll`/`peek` 取到的是当前最小（或比较器定义的最优先）的元素；遍历得到的是堆的内部顺序，不是排序结果。复杂度上 `offer`/`poll`/`remove()`/`add` 是 O(log n)，`peek`/`element`/`size` 是常数，`remove(Object)` 与 `contains(Object)` 是线性。默认初始容量 11，**不允许 null**，且**不是线程安全的**，文档建议改用 `PriorityBlockingQueue`。

追问：需要线程安全的优先级队列怎么办？——用 `PriorityBlockingQueue`，它逻辑无界、不允许 null、迭代器不保证有序。

## 5 Set

**Q12. `HashSet` 的底层是什么？它的性能特征由谁决定？**

标准答案：底层就是一个 `HashMap`。源码里有一个 `static final Object PRESENT = new Object();`，`add(e)` 的实现是 `map.put(e, PRESENT) == null`。因此 `HashSet` 的全部性能特征、扩容行为、允许 `null` 元素这些性质都与 `HashMap` 完全一致。

追问：`HashSet(int initialCapacity)` 的参数是期望元素个数吗？——不是，传的是**桶数**，与 `HashMap` 相同。JDK 19 起提供了 `HashSet.newHashSet(int numElements)`，才按期望元素个数建表。

**Q13. `LinkedHashSet` 相比 `HashSet` 的真正优势是什么？**

标准答案：两点。一是**顺序可预期**：它在哈希表之上维护一条贯穿所有元素的双向链表，迭代顺序就是插入顺序；注意对已存在的元素再次 `add` **不会**改变它的位置。二是**迭代开销与元素个数成正比、与容量无关**；而 `HashSet` 的迭代开销与容量成正比。所以当容量可能远大于元素个数时，`LinkedHashSet` 对「初始容量设得过大」的惩罚更轻。

追问：文档给出的 `LinkedHashSet` 典型用法是什么？——把任意 `Set` 复制成 `LinkedHashSet`，得到一个顺序与原集合一致的副本，代价远低于 `TreeSet`。

**Q14. `EnumSet` 为什么这么快？它有什么限制？**

标准答案：它要求所有元素来自**同一个枚举类型**，内部用**位向量**表示，文档称这种表示「极其紧凑且高效」，所有基本操作都是常数时间，集合运算（并集、交集、差集）在位向量上是逐位操作。限制是：元素必须同源、**不允许 null**、迭代器是弱一致的。

追问：`EnumMap` 的限制一样吗？——键必须来自同一枚举类型，内部用**数组**表示，不允许 `null` 键但允许 `null` 值，基本操作同样是常数时间。

## 6 HashMap 的结构

**Q15. `HashMap` 的哈希值是怎么算的？为什么要扰动？**

标准答案：JDK 25 源码的 `hash` 方法是 `return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);`——把哈希值的高 16 位右移到低位再与原值异或，让高位也参与桶定位，减少因哈希值高位分布不均造成的碰撞。JDK 7 的扰动函数更复杂（多轮右移异或），JDK 8 起简化为现在这个形式。

追问：`null` 键会落在哪个桶？——`null` 的哈希值恒为 0，因此永远落在 0 号桶。

**Q16. 为什么 `HashMap` 的容量必须是 2 的幂？**

标准答案：源码注释在两处明确要求：默认初始容量常量旁写着「MUST be a power of two」，桶数组字段旁写着「When allocated, length is always a power of two」；用户传入的初始容量会被 `tableSizeFor` 向上取整到最近的 2 的幂。好处有两个：`hash & (n - 1)` 可以取代取模运算；扩容时节点要么留在原位、要么移到「原位 + 旧容量」，不需要重新计算哈希。

追问：`new HashMap(100)` 的实际容量是多少？——`tableSizeFor(100)` 向上取整到 128。

**Q17. 负载因子 0.75 是怎么来的？调大调小分别有什么代价？**

标准答案：默认值 0.75 在时间与空间之间提供较好折中。阈值等于容量乘以负载因子，元素个数超过阈值就触发扩容。调大负载因子降低空间开销但增加查找成本；调小则相反。文档还提醒：迭代集合视图的耗时与「容量 + 元素个数」成正比，因此重视迭代性能时不应把初始容量设得过高、或把负载因子设得过低。

追问：`HashMap` 的六个关键常量取值是多少？——默认初始容量 16、容量上限 2^30、默认负载因子 0.75、树化阈值 8、退化阈值 6、最小树化容量 64。

## 7 HashMap 的扩容与树化

**Q18. 扩容在什么时候触发？是「达到阈值」还是「超过阈值」？**

标准答案：超过阈值。源码在 `putVal` 末尾写的是 `if (++size > threshold) resize();`——先插入、再自增、再比较。扩容时容量翻倍（`newCap = oldCap << 1`），阈值同样翻倍，到达 `MAXIMUM_CAPACITY` 后不再扩容。

追问：为什么顺序很重要？——因为判断发生在插入之后，所以扩容后的 `size` 一定严格大于阈值，不会出现「刚好等于阈值」的边界。

**Q19. 扩容时旧桶里的节点怎么重新分布？为什么要这样设计？**

标准答案：判定依据不是重新算哈希，而是 `if ((e.hash & oldCap) == 0)`：为 0 留在原位 `newTab[j]`，否则移到 `newTab[j + oldCap]`。原因是容量翻倍后 `newCap - 1` 比 `oldCap - 1` 多出一个高位比特，节点在新表中的下标只取决于这一位是 0 还是 1。因此一次扩容的拆分代价与**元素个数**成正比，而不是与「容量 × 元素个数」成正比。

追问：拆分时节点顺序会乱吗？——不会。JDK 25 源码在单节点那条分支上写着 `// preserve order`，说明拆分保持了节点在原链表中的相对顺序，即尾插。

**Q20. 树化的完整条件是什么？「链表到 8 就转红黑树」准确吗？**

标准答案：不够准确。源码的判断是 `if (binCount >= TREEIFY_THRESHOLD - 1) treeifyBin(tab, hash);`——`binCount` 是新节点在桶内链表中的位置下标，条件成立时桶里**已经有 8 个节点、正在插入第 9 个**。紧接着 `treeifyBin` 还有前置检查：`if (tab == null || (n = tab.length) < MIN_TREEIFY_CAPACITY) resize();`——表长度小于 64 时**不树化，只扩容**。

追问：为什么要加这个「表长 64」的条件？——因为桶内节点变多更可能是容量不足造成的，扩容能直接摊薄碰撞；此时建树既昂贵又解决不了根本问题。只有表已经足够大、碰撞仍然严重时，才值得付出红黑树的代价。

**Q21. 红黑树内部怎么比较两个键？`hashCode` 相同、`equals` 为 false 的两个键怎么办？**

标准答案：先用 `comparableClassFor` 与 `compareComparables`——如果键实现了 `Comparable` 且类型可比，就用比较顺序打破平局（文档表述为「当键是 `Comparable` 时，本类可能使用键之间的比较顺序来帮助打破平局」）。如果比较结果仍为 0，才进入 `tieBreakOrder`：先比较 `getClass().getName()`，仍相同则比较 `System.identityHashCode`。这样保证两个不相等的键在树里总有确定的先后，红黑树结构才能维持。

追问：树会一直保持吗？——不会。扩容拆分后若子树节点数不超过退化阈值 6，源码会调用 `untreeify` 退化成链表；删除节点使树过小时同样退化。

**Q22. JDK 7 的 `HashMap` 在并发下有什么问题？成环机制的依据是什么？**

标准答案：JDK 7 扩容搬运节点时用**头插法**（`e.next = newTable[i]; newTable[i] = e;`），JDK 8 起改为尾插并保持顺序；JDK 7 的扰动函数也与 JDK 8 之后不同——这些都能在两版源码中直接看到。并发方面，OpenJDK 的 bug 库有官方记录 **JDK-7027300「Unsynchronized HashMap access causes endless loop」**（fixVersion 为 8），Oracle 工程师在其中评论自己在其他场合也见过 `HashMap` 并发更新时的无限循环；另有 **JDK-6423457「(coll) High cpu usage in HashMap.get()」**。

追问：「头插法 → 并发扩容 → 环形链表 → 死循环」这条因果链有官方依据吗？——没有。JBS 全文检索、源码注释与 JEP 中都没有明确表述，网上流传的都是二手资料。可以确定的是 JDK 7 源码确为头插、并发导致的死循环有官方 bug 记录，两者之间的机制细节属于推断。树化改动的一手依据是 JEP 180 与 JDK-8023463。

## 8 LinkedHashMap 与 LRU

**Q23. `LinkedHashMap` 的插入序和访问序有什么区别？重复 `put` 会改变顺序吗？**

标准答案：默认是**插入顺序**：`head` 指向最老的条目、`tail` 指向最新的条目，对已存在的键再次 `put` **不会**改变它的位置。用带 `accessOrder` 参数的构造器时切换为**访问顺序**，最近访问的条目移到表尾。

追问：哪些方法算「一次访问」？——`put`、`putIfAbsent`、`get`、`getOrDefault`、`compute`、`computeIfAbsent`、`computeIfPresent`、`merge`；`replace` 只在值确实被替换时算一次；`putAll` 对每个映射算一次；**其余方法不产生访问**。

**Q24. access-order 模式下，在迭代过程中调用 `get` 会怎样？为什么？**

标准答案：会抛 `ConcurrentModificationException`。因为在 access-order 模式下，**仅仅调用 `get` 就是一次结构修改**——源码在 `afterNodeAccess` 中把节点移到表尾并递增修改计数，而该模式的迭代器是 fail-fast 的。

追问：这个设计带来了什么不便？——access-order 的 `LinkedHashMap` 不能在迭代遍历的同时做读取，任何读取都会破坏迭代器状态。要边遍历边读，得先复制一份快照再遍历副本。

**Q25. 用 `LinkedHashMap` 实现 LRU 缓存要靠哪几个机制？**

标准答案：三条规则组合：

1. `accessOrder=true` 让 `get`/`put` 把条目移到表尾，于是链表头部永远是**最久未使用**的条目；
2. `removeEldestEntry(Map.Entry eldest)` 在 `put` 与 `putAll` 插入新条目之后被调用，传入的正是链表头部那个最老的条目；
3. 覆写它让它在 `size() > maxEntries` 时返回 `true`，该条目即被移除。默认实现返回 `false`，不淘汰。

```java
public final class LruCache<K, V> extends LinkedHashMap<K, V> {
    private final int maxEntries;
    public LruCache(int maxEntries) {
        super(16, 0.75f, true);
        this.maxEntries = maxEntries;
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > maxEntries;
    }
}
```

追问：为什么不能只在 `get` 里手动 `remove` 再 `put` 来模拟访问序？——因为那会触发两次结构修改并破坏迭代器状态，而且 access-order 已经由实现保证，手工模拟只会引入额外风险。

## 9 TreeMap 与 NavigableMap

**Q26. `TreeMap` 保证什么复杂度？它的范围视图是副本吗？**

标准答案：文档保证 `containsKey`、`get`、`put`、`remove` 的时间代价为 log(n)，因为它基于红黑树。范围视图 `headMap`、`tailMap`、`subMap` 返回的是**原映射的视图**，不是副本。首尾操作有 `firstEntry`/`lastEntry`/`pollFirstEntry`/`pollLastEntry`，邻近查询有 `lowerEntry`（严格小于）、`floorEntry`（不大于）、`ceilingEntry`（不小于）、`higherEntry`（严格大于）。

追问：这些方法返回的 `Map.Entry` 能 `setValue` 吗？——不能，它们返回的是**快照**，不支持 `setValue`。

**Q27. 比较器与 `equals` 不一致时，`TreeMap` 会怎样？**

标准答案：行为仍然是良定义的，但它不再遵守 `Map` 接口的一般契约。文档原文是：树映射维持的顺序必须与 `equals` **一致**才能正确实现 `Map` 接口；如果顺序与 `equals` 不一致，其行为**仍然是有良好定义的**，只是不再遵守 `Map` 的一般契约。实际后果是：比较器认为相等（`compare` 返回 0）的两个键会被当成同一个键，即使它们的 `equals` 返回 `false`。

追问：`TreeMap` 接受 `null` 键吗？——自然排序下不接受：使用自然排序、或比较器不允许 `null` 键时，`get`/`put`/`containsKey` 对 `null` 键抛 `NullPointerException`，因为 `null` 无法参与比较。

## 10 相等、哈希与键

**Q28. 重写 `equals` 不重写 `hashCode` 会发生什么？**

标准答案：两个 `equals` 为 `true` 的对象会被哈希集合当成不同元素，去重与查找全部失效。`Object` 文档的约束是「如果两个对象按 `equals` 相等，则两者的 `hashCode` 必须产生相同的整数结果」；`HashMap` 用哈希值定位桶、用 `equals` 确认键，`HashSet` 用 `equals` 判重——`hashCode` 不一致时对象散落到不同桶，根本走不到 `equals` 比较那一步。

追问：`hashCode` 的第二条约束是什么？——「在 `equals` 比较所用的信息未被修改的前提下，必须一致地返回同一个整数」，这条约束直接引出下一题的「可变键」问题。

**Q29. 为什么可变对象不能做 `HashMap` 的键？**

标准答案：`Map` 文档明确警告，使用可变对象作键时必须格外小心——如果对象在作为键期间被修改了影响 `equals` 比较的值，映射的行为是**未指定的**。原因是：对象放进去之后，若参与 `equals`/`hashCode` 的字段被修改，它的哈希值随之改变，但条目仍留在**原来的桶**里；后续用同一个对象查找时算出的桶下标已经不同，于是「明明放进去过，却查不到」。

追问：那 `record` 作键是不是就安全了？——`record` 的 `equals`/`hashCode` 由组件自动生成，组件字段是 `private final`，天然满足「参与相等性的状态不变」。但 `record` 只是**浅不可变**：如果组件是可变集合或数组，内部状态仍可能被改写，这时仍需防御性复制。

**Q30. 大量 `hashCode` 相同的键会怎样？树化能解决问题吗？**

标准答案：`HashMap` 文档指出，使用大量 `hashCode()` 相同的键必然会拖慢任何哈希表的性能。正常情况下 `get`/`put` 是常数时间，前提是哈希函数把元素均匀分散到桶中；大量碰撞时桶内链表变长，极端情况下退化为线性扫描。树化把最坏情况从 O(n) 降到 O(log n)，是**缓解**而不是消除——而且它还受「表长 ≥ 64」条件限制。

追问：工程上怎么避免？——保证键的 `hashCode` 分布均匀；对 `String` 之外的自定义键，重写 `hashCode` 时用 `Objects.hash` 或等价方式混合多个字段，避免只用单一易撞字段。

## 11 Comparable 与 Comparator

**Q31. 什么叫「自然序与 `equals` 一致」？不一致会怎样？**

标准答案：`Comparable` 文档强烈建议（但不强制）自然序与 `equals` 一致，理由是「不带显式比较器的有序集合（和有序映射）在元素（或键）的自然序与 `equals` 不一致时会表现得很奇怪」。`Comparator` 把「一致」定义得很精确：`c.compare(e1, e2) == 0` 与 `e1.equals(e2)` 的布尔值相同。文档同样警告，用与 `equals` 不一致的比较器去排序有序集合或有序映射时要格外小心。

追问：「表现得很奇怪」具体指什么？——`compare` 返回 0 的一对元素会被 `TreeSet`/`TreeMap` 当成同一个元素，尽管它们的 `equals` 返回 `false`；这会让 `contains`、`add` 的结果与调用方按 `equals` 的直觉不符。

**Q32. `List.sort` 是稳定排序吗？它的默认实现怎么做的？**

标准答案：必须是**稳定**的，不得重排相等的元素。默认实现是先把元素取出到数组、排序、再用 `ListIterator` 逐个写回——文档说明这样做是为了避免对链表原地排序导致的 n² log(n) 代价。

追问：`Comparator` 的组合工厂有哪些？——`comparing` 按一个键函数提取比较依据，`thenComparing` 在前一个比较结果为 0 时追加下一级依据，`nullsFirst` 与 `nullsLast` 分别把 `null` 视为小于或大于非 null 值；它们都从 JDK 8 起可用。

## 12 不可变集合与不可修改视图

**Q33. `List.of` 与 `List.copyOf` 分别从哪个版本开始提供？**

标准答案：`List.of`/`Set.of`/`Map.of` 从 **JDK 9** 起提供；`List.copyOf`/`Set.copyOf`/`Map.copyOf` 从 **JDK 10** 起提供。共同契约是：不允许 `null` 元素（传入 `null` 抛 `NullPointerException`），任何修改方法抛 `UnsupportedOperationException`，`Set.of`/`Map.of` 遇到重复元素或重复键抛 `IllegalArgumentException`。

追问：它们是引用透明的副本吗？——`List.copyOf` 按原集合的迭代顺序返回不可修改列表；`Set.copyOf`/`Map.copyOf` 的文档说明原集合之后的修改不会反映到返回值上，但实现注记指出**如果传入的已经是不可修改集合，`copyOf` 一般不会真的复制**。所以不要指望靠 `copyOf` 得到一个与原对象隔离的副本。

**Q34. `Collections.unmodifiableList` 与 `List.copyOf` 的本质区别是什么？**

标准答案：前者是**不可修改视图**，后者是**独立副本**。`Collections.unmodifiableList` 的文档写明它返回指定列表的不可修改**视图**，查询操作会「穿透」到指定列表，直接或通过迭代器修改返回列表的尝试都会抛 `UnsupportedOperationException`——但底层列表仍可被持有其引用的一方修改，改动对视图可见。

追问：什么时候会因此踩坑？——把内部可变列表包一层视图返回给外部时，外部确实无法修改；但内部如果继续持有原列表并修改，外部看到的内容会意外变化。要真正的不可变，就得用 `List.of`/`copyOf` 这类值语义集合。

**Q35. 可以依赖 `Set.of` 或 `Map.of` 的遍历顺序吗？**

标准答案：不可以。文档明确写明「集合元素的迭代顺序是**未指定的**，且可能发生变化」。需要确定顺序时用 `LinkedHashSet` / `LinkedHashMap`，或显式排序。

追问：那 `List.of` 的顺序呢？——`List.of` 是有序列表，顺序就是传入的顺序；只有 `Set.of` 与 `Map.of` 的迭代顺序不确定。

## 13 并发集合

**Q36. `ConcurrentHashMap` 为什么不允许 `null` 键和值？**

标准答案：官方给出的理由是：因为映射中的键和值永不为 `null`，`null` 可以作为「当前没有任何结果」的**可靠原子指示**。源码里 `putVal` 的第一行就是 `if (key == null || value == null) throw new NullPointerException();`。

追问：常见说法「并发下无法区分键不存在与键存在但值为 null」对吗？——这与官方表述方向一致，但**不是官方措辞**。官方原话是「`null` 可以作为当前没有任何结果的可靠原子指示」。回答时按官方表述说更稳妥。

**Q37. `ConcurrentHashMap` 的同步粒度是什么？读取需要加锁吗？**

标准答案：从源码可以读到：桶为空时用 `casTabAt` 做 CAS 插入，源码注释写着 `// no lock when adding to empty bin`；桶非空时进入 `synchronized (f)`，锁的是**桶的首节点**，不是整张表。`Segment` 类仍然存在，但源码注释写明它只在序列化时以最小形式实例化，已不参与并发控制。文档印证：读取操作不需要加锁，并且**不支持**以阻止所有访问的方式锁住整张表。

追问：「整表锁 vs 桶头锁」这个对比有官方对照表吗？——没有。官方文档能确认的是 `Hashtable` 是同步的、`ConcurrentHashMap` 的读操作不需要加锁且不支持整表加锁；「桶头锁」的依据来自源码。

**Q38. `compute` 系列方法对传入的函数有什么约束？**

标准答案：约束有三条：

1. 函数**不得**在计算过程中修改本映射（`compute`/`computeIfPresent`/`computeIfAbsent` 都有此声明，`merge` 要求不得尝试更新本映射的其他映射项）；
2. 递归更新会抛 `IllegalStateException`——文档说明这是「计算过程可检测地尝试了递归更新，且该更新否则永远无法完成」；
3. 文档提醒计算期间其它线程的更新可能被阻塞，因此**计算函数应当短而简单**。

追问：批量操作的 `parallelismThreshold` 怎么用？——当前映射规模小于阈值时顺序执行；传 `Long.MAX_VALUE` 抑制全部并行；传 `1` 获得最大并行度。

**Q39. `ConcurrentHashMap` 的迭代器会抛 CME 吗？`size()` 可以用于程序控制吗？**

标准答案：迭代器、`Spliterator` 与枚举都不抛 `ConcurrentModificationException`，它们返回的元素反映「迭代器创建时或之后某一时刻」哈希表的状态；`keySet()`/`values()`/`entrySet()` 视图的迭代器与 `Spliterator` 是弱一致的。`size()` **不能用于程序控制**——文档说 `size`、`isEmpty`、`containsValue` 这类聚合方法只有在其它线程没有并发更新时才通常有用，否则它们反映的是瞬时状态，「可能足以用于监控或估算，但不适合用于程序控制」。

追问：那「判断映射是否为空」该怎么写？——不能依赖 `size() == 0`；要么用单线程下的 `isEmpty()`，要么用 `get(key) == null` 这类针对具体键的判断，或改用 `putIfAbsent`/`computeIfAbsent` 这类原子操作把「检查 + 创建」合并成一步。

**Q40. `CopyOnWriteArrayList` 的适用场景是什么？它的迭代器有什么限制？**

标准答案：所有修改操作都**复制一份新的底层数组**后替换，文档说「这通常代价高昂，但当遍历操作远多于修改时可能比替代方案更高效」。迭代器是快照式的：使用创建迭代器那一刻的数组引用，保证不抛 CME，也**不会反映**创建之后的任何增删改；迭代器上的 `remove`、`set`、`add` 一律抛 `UnsupportedOperationException`。它允许 `null` 元素。

追问：写多会怎样？——每次修改都要复制整个数组，代价不可接受。写多的场景应该用 `ConcurrentLinkedQueue`、锁保护的 `ArrayList` 或其它并发结构。

**Q41. `BlockingQueue` 家族为什么都不接受 `null`？各实现的容量特性是什么？**

标准答案：因为 `null` 被用作 `poll` 操作失败的**哨兵值**，所以实现一律抛 `NullPointerException`。容量特性：

| 实现 | 容量 | 备注 |
|---|---|---|
| `ArrayBlockingQueue` | 有界，创建后不可变 | 可选公平策略，默认不保证 FIFO |
| `LinkedBlockingQueue` | 可选有界，未指定时为 `Integer.MAX_VALUE` | 无公平策略 |
| `SynchronousQueue` | 无内部容量，连 1 个都不缓存 | 插入必须等待一个线程取走 |
| `PriorityBlockingQueue` | 逻辑无界 | 迭代器不保证有序；可能因资源耗尽而 OOM |
| `DelayQueue` | 无界 | 元素到期（`getDelay` ≤ 0）才可移除 |

追问：`PriorityBlockingQueue` 既然无界，`put` 会不会阻塞？——不会因为容量阻塞，它是逻辑无界的；代价是元素堆积可能导致 `OutOfMemoryError`。

## 14 选型与综合实践

**Q42. 需要「按插入顺序输出 + 按范围查询」时，该选 `TreeMap` 还是 `LinkedHashMap`？**

标准答案：两者都不能同时满足。`LinkedHashMap` 提供插入顺序但没有按键有序，无法做范围查询；`TreeMap` 提供按键有序和范围查询，但遍历顺序由比较器决定，不是插入顺序。必须取舍：若范围查询是硬需求，选 `TreeMap` 并接受遍历顺序不是插入顺序；若插入顺序是硬需求，选 `LinkedHashMap` 并接受范围查询要自己实现（或额外维护一份有序索引）。

追问：有没有折中方案？——把两者组合：主存储用 `LinkedHashMap` 保持插入序，另建一个 `TreeMap<String, Order>` 作为索引承担范围查询。代价是两份存储要保持一致，写入路径需要同时更新。

**Q43. 给你一个「多线程共享的键值缓存」，你会怎么选实现并保证安全？**

标准答案：选 `ConcurrentHashMap`，并注意四件事：

1. 键必须不可变（参与 `equals`/`hashCode` 的字段不能改），否则查找会失效；
2. 读用 `get`，不需要额外同步；写优先用 `putIfAbsent`/`computeIfAbsent`/`merge` 把「检查 + 写入」合并成原子操作，避免先查后写的竞态；
3. 需要过期淘汰时，在 `computeIfAbsent` 的 mapping function 里做**短而简单**的计算，不要在里面修改同一个映射（会抛 `IllegalStateException`），也不要长时间阻塞（会阻塞其它线程的更新）；
4. 不要用 `size()` 做程序控制，只把它当监控指标。

追问：如果还要「限制容量 + 最近最少使用淘汰」呢？——`ConcurrentHashMap` 没有内置的淘汰机制。可以在 `computeIfAbsent` 里顺手维护一个访问时间戳，配合定时任务清理；或者直接用成熟的缓存库（如 Caffeine），不要自己用 `LinkedHashMap` 包装同步——access-order 下 `get` 就是结构修改，与并发需求直接冲突。

## 实战复盘

> 本段由本人在真实面试后补充：记录被问到的题目、当时答不上来的点、以及需要回到学习笔记补强的位置。

（暂无。）
