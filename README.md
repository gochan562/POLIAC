# POLIAC

**A programmable computer built from shapes.**

POLIAC is a visual programming environment where programs are built by connecting nodes on a 2D canvas. Each node represents a value, operation, memory access, control instruction, or output. Together, they form a small computer that can execute programs, interact with input devices, draw graphics, and work with its own virtual filesystem.

The name combines **Polygon** and **ENIAC**.

**[Open POLIAC](https://gochan562.github.io/POLIAC/)** · **[Source code](https://github.com/gochan562/POLIAC)**

## How it works

Instead of writing lines of code, you build a program as a network.

- Add nodes to the canvas.
- Connect their ports to pass values between them.
- Use operators and control nodes to define what the machine does.
- Run the program and watch nodes and connections activate as it executes.

The connections are part of the program itself. A saved program preserves its nodes, wiring, configuration, and canvas positions, so it can be reopened and edited.

## What you can build

POLIAC has more than arithmetic and printed output. Its instruction set includes:

| Part of the machine | What it does |
|---|---|
| Values | Integers, decimals, strings, and lists |
| Operators | Addition, subtraction, multiplication, division, and comparisons |
| State | Read and write variables or memory cells |
| Control flow | Labels, jumps, conditional jumps, and value selection |
| Input | Keyboard, key events, mouse, and clock channels |
| Graphics | Draw pixels, rectangles, lines, circles, and text |
| Filesystem | Create, read, write, rename, delete, and list files |

Programs can run once, step through execution, or run continuously at adjustable speeds. The execution view shows which nodes and connections are active, making it possible to inspect how values move through a program.

## Programs and files

POLIAC uses its own `.pol` file format.

A `.pol` file stores the actual editable program, not a screenshot or flattened representation. It includes:

- Node types and configuration
- Values and operation settings
- Connections and port references
- Canvas positions
- Program metadata

The format is binary, versioned, and includes a CRC32 checksum for integrity checking.

There are two ways to work with programs:

- **Built-in library:** Open example programs included with POLIAC. These are read-only; use Save As to make an editable copy.
- **My Programs:** Save your own programs locally in the browser using IndexedDB.

You can also export `.pol` files and open them again later.

## Getting started

The easiest way to try POLIAC is to open the [live version](https://gochan562.github.io/POLIAC/).

Open the application library and choose a program to explore. Start with a small example, inspect its connections, and run it. Then change a value, move a node, or connect something differently to see what happens.

## Run locally

You'll need [Bun](https://bun.sh/) and a recent version of Node.js.

```bash
git clone https://github.com/gochan562/POLIAC.git
cd POLIAC
bun install
bun run dev
```

Open `http://localhost:3000` in your browser.

To create a production build:

```bash
bun run build
```

## Built with

- **Next.js**
- **React**
- **TypeScript**
- **SVG** for the visual programming canvas
- **IndexedDB** for local program storage

The execution engine, instruction set, and `.pol` serializer are implemented as separate modules from the editor.

## Contributing

Issues, ideas, and experiments are welcome. If you build something interesting with POLIAC, I'd love to see it.

