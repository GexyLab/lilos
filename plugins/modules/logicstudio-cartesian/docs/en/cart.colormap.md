# Colour map

`cart.colormap` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

A **colour for each cell** of a grid, seen from above: where the value is high the colour is warm, where it is low it is cold (or as the map chooses). Like MATLAB's `imagesc` and `pcolor`. It suits heat on a plate, an order map, a field of intensity. The axes can be logarithmic and you zoom with the mouse as in the [Cartesian plane](cart.plane).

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
| **Colours** (`shading`) | One per cell, Smooth (interpolated) | One per cell | One per cell: each cell is a rectangle of a single colour. Smooth: the colours pass gently from one node to the next. |

Two properties are called **Colours**: the first (`colormap`) chooses the colour map, the second (`shading`) how the cells are filled.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **grids (and fields)** (`data`) | any | Replaces everything: a grid, a field, a list (also `{ name, data }`) or an object name → data; a JSON text works too. |
| one port for each **grid or field** (added inputs, up to 8) | any | A grid or a field; the port's name is the name in the legend. The empty text removes the data. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Removes the zoom. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point under the click: `x`, `y` and `z` (the grid's value); with a field also `u`, `v` and `magnitude` (the nearest arrow, within 20 pixels, or the field at the point). |

## What to send to the chart

- **A grid** `{ x, y, z }`: `x` has n growing values, `y` has m, `z` is a matrix of m rows and n columns, with `z[j][i]` at (`x[i]`, `y[j]`). An empty (`null`) or non-numeric value is a **hole**. A bare **matrix** works too (the axes become 1…n and 1…m).
- **A field** `{ x, y, u, v }` (see [Vector field](cart.vector)), together with a grid: it is drawn over it, as dark arrows.
- **Several series**: one added port for each (up to 8), or a list on **grids (and fields)**. The colour scale is the same for all.

Which block goes to this chart:

| Block | Output |
|---|---|
| [Grid z = f(x, y)](fn.grid) (`logicstudio-functions`) | **grid { x, y, z }** (`grid`) |
| [Scattered points to a grid (griddata)](num.griddata) (`logicstudio-numeric`) | **grid { x, y, z }** (`grid`) |
| [Interpolation on a grid (interp2)](num.interpolate2) (`logicstudio-numeric`) | **grid (new)** (`grid`) |
| [Vector field (u, v)](fn.field) (`logicstudio-functions`), as a grid of colours | **strength \|F\| (grid)** (`magnitude`, hidden) |

## How it works

- **Cells.** With **One per cell** each node of the grid is the centre of a cell, which goes halfway to the neighbouring nodes; the chart covers half a cell beyond the first and the last node (with **Smooth** only between the first and the last node). A cell with a hole (`null`) stays empty.
- **Colour scale.** From the smallest to the largest value of the grid, or between **Value of the first colour** and **Value of the last colour**; values outside get the same colour as the ends. The bar on the right shows it.
- **Box.** Over the chart: x and y of the pointer, the value of each grid (with the series name) and, if there is a field, `u`, `v` and the magnitude of the nearest arrow (within 20 pixels) or of the field at the point.
- **Zoom with the mouse.** Wheel, drag, Shift + drag (a rectangle), double click, two fingers; **+**, **−**, **0** from the keyboard. The whole view also comes back with **whole view**.
- **Large grids.** A grid with more than 1000 nodes a side is drawn with every k-th row and column, and a note above the chart says "Many points: some rows and columns are left out".

## How to read it

The colour tells the value, the shape of the patches tells where it is: a zone of a single colour is uniform, a sharp change of colour is a jump. To compare two maps use the same ends in **Value of the first colour** and **Value of the last colour**. A map with visible cells (One per cell) tells where the real data are; Smooth looks better but invents the values between the nodes.

## Examples

### 1. The map of a function

```
[Grid z = f(x, y)] grid { x, y, z } ──▶ data [Colour map]
```

### 2. Data measured at scattered points

```
[Scattered points to a grid (griddata)] grid { x, y, z } ──▶ data [Colour map]
```

Outside the measured points the grid has holes, and the map leaves them empty.

## Accessibility and keyboard

**Tab** to reach it; **+**, **−** and **0** for the zoom. A point is chosen with the mouse (the box and the picked point cannot be reached with the arrows). **Show as a table**: with one grid, a matrix (rows y, columns x); otherwise a row per node or arrow with series, x, y, z, u and v. PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## See also

- [Contour plot](cart.contour), [Vector field](cart.vector) and [Field lines](cart.streamlines)
- [3D surface](p3d.surface): the same grid in three dimensions
- [Grid z = f(x, y)](fn.grid)
- [Cartesian charts](logicstudio-cartesian)
