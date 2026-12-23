# Aether

An interactive 3D simulator in the browser of a satellite internet constellation whose satellites pass data to each other with laser links. Built with React, Three.js and Vite.

![Aether routing traffic from Mumbai to New York through a mesh of 440 satellites, with live latency compared against fibre](docs/screenshot.png)

## What it does

- **Shows a constellation orbiting a 3D globe.** You can pick one of three sizes: Sparse (196 satellites), Standard (440) or Dense (768). Orbits are calculated from real physics ([orbits.ts](src/core/orbits.ts)).
- **Links nearby satellites into a laser mesh** ([mesh.ts](src/core/mesh.ts)). It also connects ground stations in 13 cities (Mumbai, New York, London, Tokyo and others) to the satellites they can see overhead.
- **Finds the fastest path between two cities** through the mesh using Dijkstra's algorithm ([routing.ts](src/core/routing.ts)). It recalculates four times a second as the satellites move. It also keeps a backup path that uses none of the same satellites.
- **Compares latency with fibre cable.** The route's delay is measured at the speed of light in space, against light in glass, which is about 1.47× slower. Over long distances such as Mumbai to New York, satellites can beat undersea cables.
- **Lets you break the network:**
  - Click a satellite to destroy it.
  - **Break the route** knocks out a satellite on the current path.
  - **Solar storm** wipes out about 20% of the satellites at random.
  - **Replace lost** brings back every lost satellite.

  Each time, the network reroutes itself and logs what happened ([simulation.ts](src/services/simulation.ts)).
- **Tracks what happens:** a latency graph over time, an event log, handover counts and how many satellites are still online ([Telemetry.tsx](src/ui/Telemetry.tsx), [Timeline.tsx](src/ui/Timeline.tsx)).

## What it can be used for

- **Teaching:** shows how satellite networks route data, how fast light-speed links are, and how the route changes as satellites move.
- **Demos and presentations:** a striking visual for talks on space internet, networking or resilient systems.
- **Exploring resilience:** see how much damage it takes before two cities lose their connection, and how constellation size affects that.
- **Comparing satellite and fibre** for different city pairs.
- **Portfolio piece:** shows 3D graphics, a physics simulation and graph algorithms working together in real time.
- **Starting point for research tools:** you could add real satellite orbit data, more cities, link capacity limits or other routing methods.

The orbits, laser links and failures are simplified, so Aether is meant for learning, demos and quick experiments rather than precise engineering.

## Getting started

```sh
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server and opens the app |
| `npm run typecheck` | Checks types with TypeScript |
| `npm run build` | Type-checks and builds for production |
| `npm run preview` | Serves the production build |
