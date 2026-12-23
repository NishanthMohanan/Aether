/** Binary min-heap of node ids ordered by cost. */
class MinHeap {
  private ids: number[] = [];
  private costs: number[] = [];

  get size() {
    return this.ids.length;
  }

  push(id: number, cost: number) {
    let i = this.ids.length;
    this.ids.push(id);
    this.costs.push(cost);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.costs[parent] <= this.costs[i]) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  pop(): [number, number] {
    const top: [number, number] = [this.ids[0], this.costs[0]];
    const id = this.ids.pop()!;
    const cost = this.costs.pop()!;
    if (this.ids.length > 0) {
      this.ids[0] = id;
      this.costs[0] = cost;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let min = i;
        if (l < this.ids.length && this.costs[l] < this.costs[min]) min = l;
        if (r < this.ids.length && this.costs[r] < this.costs[min]) min = r;
        if (min === i) break;
        this.swap(i, min);
        i = min;
      }
    }
    return top;
  }

  private swap(a: number, b: number) {
    [this.ids[a], this.ids[b]] = [this.ids[b], this.ids[a]];
    [this.costs[a], this.costs[b]] = [this.costs[b], this.costs[a]];
  }
}

export class Graph {
  private edges: { to: number; cost: number }[][];

  constructor(readonly nodeCount: number) {
    this.edges = Array.from({ length: nodeCount }, () => []);
  }

  connect(a: number, b: number, cost: number) {
    this.edges[a].push({ to: b, cost });
    this.edges[b].push({ to: a, cost });
  }

  /** Dijkstra's shortest path. Nodes in `blocked` are never used. */
  shortestPath(from: number, to: number, blocked?: Set<number>): { path: number[]; cost: number } | null {
    const best = new Float64Array(this.nodeCount).fill(Infinity);
    const previous = new Int32Array(this.nodeCount).fill(-1);
    const heap = new MinHeap();
    best[from] = 0;
    heap.push(from, 0);

    while (heap.size > 0) {
      const [node, cost] = heap.pop();
      if (node === to) break;
      if (cost > best[node]) continue;
      for (const edge of this.edges[node]) {
        if (blocked?.has(edge.to)) continue;
        const next = cost + edge.cost;
        if (next < best[edge.to]) {
          best[edge.to] = next;
          previous[edge.to] = node;
          heap.push(edge.to, next);
        }
      }
    }

    if (best[to] === Infinity) return null;
    const path: number[] = [];
    for (let n = to; n !== -1; n = previous[n]) path.push(n);
    return { path: path.reverse(), cost: best[to] };
  }
}
