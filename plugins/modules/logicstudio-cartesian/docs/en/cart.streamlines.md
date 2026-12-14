# Field lines

`cart.streamlines` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

The **lines that follow a field** of vectors (u, v): where a particle dropped at a point would go, like the streamlines of a fluid or the lines of force of an electric field. Like MATLAB's `streamline`. The lines start from points you choose (**seeds**) or from automatic points. Under them you can put a grid of colours. The axes can be logarithmic and you zoom with the mouse as in the [Cartesian plane](cart.plane).

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 320 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They do not show in the window editor. |
| **Colours** (`colormap`) | Viridis, Turbo, Cividis, Magma, Cool–warm, Hot, Grey | Viridis | The colour map. |
| **Colour bar** (`colorbar`) | yes/no | yes | The bar with the colour scale, on the right. |
| **Value of the first colour (empty: the smallest)** (`min`), **Value of the last colour (empty: the largest)** (`max`) | numbers | empty | The ends of the colour scale. |
| **Name of the x axis** (`xLabel`), **Name of the y axis** (`yLabel`) | text (translatable) | `x`, `y` | Written beside the axes. |
| **Unit of x** (`xUnit`), **Unit of y** (`yUnit`), **Unit of the values** (`unit`) | text | empty | After the axis name and after the values in the box; the last one also goes with the colour bar. |
| **Decimals** (`decimals`) | 0 to 10 | empty | Digits after the point in the box and in the table. |
| **Scale of the x axis** (`xScale`), **Scale of the y axis** (`yScale`) | Linear, Logarithmic | Linear | A logarithmic axis: nodes with that value ≤ 0 do not count for the range. |
| **Labels of the log axes** (`logLabels`) | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the logarithmic axes are written. |
| **Same scale on both axes (1:1)** (`square`) | yes/no | no | One unit is as long on x as on y. |
| **Grid** (`grid`) | yes/no | no | The light grid lines. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Length of the arrows (× automatic)** (`arrowScale`) | 0.1 to 10 | 1 | Counts only for a field as a list of arrows. |
| **Space between arrows (px)** (`spacing`) | 8 to 200 | 28 | Counts only for a field as a list of arrows. |
| **Colour of the arrows and lines** (`colorBy`) | Automatic, The series' colour, By the strength (magnitude) | Automatic | By the strength: the colour of the map gives the magnitude (from 0 to the largest). Automatic: the series' colour. |
| **Density of the lines (1 to 10)** (`density`) | 1 to 10 | 5 | How close the lines are: higher, more lines and nearer to each other. |
| **Seeds (x y; x y; …, empty: automatic)** (`seeds`) | pairs x y separated by semicolons | empty | The points the lines start from; each goes on on both sides. Empty: the chart chooses the points. |
| **Colours of the grids under the lines** (`background`) | yes/no | no | Shows, faint, the colours of the grids behind the lines. |

**Length of the arrows** and **Space between arrows** count only if you send the field as a list of scattered arrows (see below): a field on a grid is drawn with lines, which have their own density.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **fields (and grids under them)** (`data`) | any | Replaces everything: a grid, a field, a list (also `{ name, data }`) or an object name → data; a JSON text works too. |
| one port for each **field or grid** (added inputs, up to 8) | any | A field or a grid under it; the port's name is the name in the legend. The empty text removes the data. |
| **seeds [{ x, y }] (where lines start)** (`seeds`) | any | The starting points, as a list `[{ x, y }]` or `[[x, y]]` (also as a JSON text or as the text "x y; x y"). It replaces the **Seeds** of the Properties. An empty list (or one without valid points) goes back to the automatic points. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Removes the zoom. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point under the click: `x`, `y`, `u`, `v` and `magnitude` (the field at the point), with a grid also `z`. |

## What to send to the chart

- **A field on a grid** `{ x, y, u, v }`: `x` and `y` as in the grid, `u` and `v` are two matrices of m rows and n columns (the components of the vector at each node). The lines are computed by interpolating between the nodes.
- **A grid** `{ x, y, z }` (or a matrix): the colours under the lines.
- **Several series**: one added port for each (up to 8), or a list on **fields (and grids under them)**.
- A field as a **list of arrows** `[{ x, y, u, v }]` has no lines to follow: it is drawn as arrows, as in the [Vector field](cart.vector).

Which block goes to this chart:

| Block | Output |
|---|---|
| [Vector field (u, v)](fn.field) (`logicstudio-functions`) | **field { x, y, u, v }** (`field`); its hidden output **strength \|F\| (grid)** (`magnitude`) goes as a grid of colours under the arrows |

## How it works

- **The lines.** Each line starts from a seed (or an automatic point) and goes forward and backward along the field. It stops at the edge of the chart, where the field is zero or has a hole, when it gets too close to another line, or when it closes on itself. In the middle there is an arrow that gives the direction. Lines shorter than about 15 pixels are dropped.
- **Density.** Lines do not come closer than about 120 pixels divided by (density + 1): with 5, about 20 pixels.
- **Colours.** With **Automatic** (and **The series' colour**) the lines have the colour of the series; **By the strength** colours them with the map, from 0 to the largest magnitude, and the colour bar says so.
- **Box.** Over the chart: x and y of the pointer, the value of each grid (with the series name) and, if there is a field, `u`, `v` and the magnitude of the nearest arrow of the field at the point (or of the nearest arrow, for a list of arrows).
- **Zoom with the mouse.** Wheel, drag, Shift + drag (a rectangle), double click, two fingers; **+**, **−**, **0** from the keyboard. The whole view also comes back with **whole view**.
- **Large grids.** A grid with more than 1000 nodes a side is drawn with every k-th row and column, and a note above the chart says "Many points: some rows and columns are left out".

## How to read it

The lines show **where the flow goes**: a line is the path of a particle carried by the field. Close, parallel lines are a regular flow; lines that fan out start from a source, lines that gather go to a sink; lines closed on themselves are vortices. Lines never cross (except at the points where the field is zero), and where they are closer the field is stronger.

## Examples

### 1. The lines of a field

```
[Vector field (u, v)] field { x, y, u, v } ──▶ data [Field lines]
```

### 2. Lines that start where you choose

```
[Vector field (u, v)] field { x, y, u, v } ──▶ data [Field lines]
[List of points [{ x, y }]] ──▶ seeds [Field lines]
```

Each point of the list is a seed: the line passes through it, in both directions.

## Accessibility and keyboard

**Tab** to reach it; **+**, **−** and **0** for the zoom. A point is chosen with the mouse (the box and the picked point cannot be reached with the arrows). **Show as a table**: with one grid, a matrix (rows y, columns x); otherwise a row per node or arrow with series, x, y, z, u and v. PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## See also

- [Vector field](cart.vector): the arrows of the same field
- [Contour plot](cart.contour) and [Colour map](cart.colormap)
- [Vector field (u, v)](fn.field)
- [Cartesian charts](logicstudio-cartesian)
