<div align="center">

# Textwork

**A focused text manipulation workbench for transforming, chaining, and comparing text.**

[![React](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![GitHub](https://img.shields.io/badge/GitHub-AnkitaaPanpatil%2Ftextwork-181717?logo=github)](https://github.com/AnkitaaPanpatil/textwork)

</div>

## Overview

Textwork turns repetitive text cleanup into a fast, visual workflow. Edit once, run transforms, chain operations, compare results, and copy or download the final output.

## Live Demo

[Open Textwork](https://ankitaapanpatil.github.io/textwork/) — hosted free with GitHub Pages.

## Features

- **Text transforms** for case, whitespace, line operations, encoding, extraction, formatting, and sorting
- **Operation chaining** with configurable parameters and live output
- **Input-to-result workflow** for direct editing and transformation
- **Side-by-side comparison** with diff highlighting
- **Pipeline view** for building and rerunning multi-step transformations
- **History and undo/redo** for moving confidently through edits
- **Sample library** for quickly exploring common text-processing tasks
- **Import and export** with text download support
- **Dark mode** and responsive editor layouts

## Interface

Textwork combines a streamlined editor, operation sidebar, parameter controls, pipeline builder, history drawer, and split comparison view in one workspace.

## Tech Stack

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Lucide React

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
npm run preview
```

### Type Check

```bash
npm run lint
```

## Project Structure

```text
src/
  components/      Textwork views and editor controls
  lib/             Transform, diff, and sample logic
  App.tsx          Main application state and layout
  index.css        Global styles and theme variables
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production bundle |
| `npm run preview` | Preview the production bundle |
| `npm run lint` | Run TypeScript checking |

## Repository

Source: [AnkitaaPanpatil/textwork](https://github.com/AnkitaaPanpatil/textwork)

## License

This project is currently distributed without a license. Add a license file before external reuse or redistribution.
