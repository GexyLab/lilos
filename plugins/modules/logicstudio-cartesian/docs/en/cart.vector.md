# Vector field

`cart.vector` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

The **arrows** of a field of vectors (u, v) in the plane: a velocity, a force, a gradient. Like MATLAB's `quiver`. Under the arrows you can put a **grid of colours** (for example the strength of the field). The axes can be logarithmic and you zoom with the mouse as in the [Cartesian plane](cart.plane).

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
| **Length of the arrows (× automatic)** (`arrowScale`) | 0.1 to 10 | 1 | How long the arrows are against the automatic size. |
| **Space between arrows (px)** (`spacing`) | 8 to 200 | 28 | The distance, in pixels, from one arrow to the next. |
| **Colour of the arrows and lines** (`colorBy`) | Automatic, The series' colour, By the strength (magnitude) | Automatic | By the strength: the colour of the map gives the magnitude (from 0 to the largest). Automatic: the series' colour, but by the strength when there are no grids under. |
| **Colours of the grids under the arrows** (`background`) | yes/no | yes | Shows, faint, the colours of the grids behind the arrows. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **fields (and grids under them)** (`data`) | any | Replaces everything: a grid, a field, a list (also `{ name, data }`) or an object name → data; a JSON text works too. |
| one port for each **field or grid** (added inputs, up to 8) | any | A field or a grid under it; the port's name is the name in the legend. The empty text removes the data. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Removes the zoom. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point under the click: `x`, `y` and, with a grid, `z`; with a field also `u`, `v` and `magnitude` (the nearest arrow, within 20 pixels, or the field at the point). |

## What to send to the chart

- **A field on a grid** `{ x, y, u, v }`: `x` and `y` as in the grid, `u` and `v` are two matrices of m rows and n columns (the components of the vector at each node).
- **A list of arrows** `[{ x, y, u, v }]`, or `{ x: [], y: [], u: [], v: [] }` of the same length: vectors at scattered points. Rows with a non-numeric value are left out.
- **A grid** `{ x, y, z }` (or a matrix): the colours under the arrows.
- **Several series**: one added port for each (up to 8), or a list on **fields (and grids under them)**.

Which block goes to this chart:

| Block | Output |
|---|---|
| [Vector field (u, v)](fn.field) (`logicstudio-functions`) | **field { x, y, u, v }** (`field`); its hidden output **strength \|F\| (grid)** (`magnitude`) goes as a grid of colours under the arrows |

## How it works

- **Length of the arrows.** It is not the real size of the vector but its **relative** size: the longest arrow measures 0.9 times the **Space between arrows** (times **Length of the arrows**), the others in proportion. The direction and the comparison between arrows are right; the box gives the number.
- **How many arrows.** On a grid, about one every **Space between arrows** pixels (nodes are skipped if they are closer); in a list, one for each entry. At most 6000.
- **Colours.** With **Automatic** the arrows have the colour of the series; without grids under them they are coloured by the **strength** (magnitude) instead, with the colour bar from 0 to the largest. **By the strength** always does it.
- **Box.** Over the chart: x and y of the pointer, the value of each grid (with the series name) and, if there is a field, `u`, `v` and the magnitude of the nearest arrow (within 20 pixels) or of the field at the point.
- **Zoom with the mouse.** Wheel, drag, Shift + drag (a rectangle), double click, two fingers; **+**, **−**, **0** from the keyboard. The whole view also comes back with **whole view**.
- **Large grids.** A grid with more than 1000 nodes a side is drawn with every k-th row and column, and a note above the chart says "Many points: some rows and columns are left out".

## How to read it

The arrow tells the **direction** of the field at that point, its (relative) length the **strength**. Arrows leaving a point are a source; entering, a sink; turning around, a vortex. With the grid of colours of the strength under them you also see where the arrows are too small to read.

## Examples

### 1. A field and its strength

Press **Add input** twice ("field" and "strength"):

```
[Vector field (u, v)] field { x, y, u, v } ──▶ field [Vector field]
[Vector field (u, v)] strength |F| (grid) ──▶ strength [Vector field]
```

### 2. The gradient of a surface

```
[Vector field (u, v): the gradient of f(x, y)] field { x, y, u, v } ──▶ data [Vector field]
```

The arrows point in the direction in which f grows fastest.

## Accessibility and keyboard

**Tab** to reach it; **+**, **−** and **0** for the zoom. A point is chosen with the mouse (the box and the picked point cannot be reached with the arrows). **Show as a table**: with one grid, a matrix (rows y, columns x); otherwise a row per node or arrow with series, x, y, z, u and v. PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## See also

- [Field lines](cart.streamlines): the lines the field follows
- [Contour plot](cart.contour) and [Colour map](cart.colormap)
- [Vector field (u, v)](fn.field)
- [Cartesian charts](logicstudio-cartesian)
