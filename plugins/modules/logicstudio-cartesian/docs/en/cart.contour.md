# Contour plot

`cart.contour` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

The **lines of constant value** of a quantity of two variables, seen from above: the levels of a surface, like the contour lines of a map. Like MATLAB's `contour` and `contourf`: **lines**, **filled bands** between one level and the next and the **values written** on the lines. The axes can be logarithmic and you zoom with the mouse as in the [Cartesian plane](cart.plane).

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
| **Levels (a number of them, or the values)** (`levels`) | a number, or values separated by spaces or semicolons | 10 | One number: how many round levels (1 to 60). Several numbers: exactly those values. |
| **Lines** (`lines`) | yes/no | yes | Draws the level lines, in the colour of their level (dark over the filled bands). |
| **Filled bands (contourf)** (`filled`) | yes/no | no | Fills the space between two levels with the colour of the band. |
| **Values on the lines** (`labels`) | yes/no | no | Writes the value of the level on each line (up to three times per level, never too close). |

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
- **A field** `{ x, y, u, v }` (see [Vector field](cart.vector)), together with a grid: it is drawn over it, as dark arrows. So "levels and arrows" is one chart with two series.
- **Several series**: one added port for each (up to 8), or a list on **grids (and fields)**. The levels and the colours are the same for all, between **Value of the first colour** and **Value of the last colour**.

Which block goes to this chart:

| Block | Output |
|---|---|
| [Grid z = f(x, y)](fn.grid) (`logicstudio-functions`) | **grid { x, y, z }** (`grid`) |
| [Scattered points to a grid (griddata)](num.griddata) (`logicstudio-numeric`) | **grid { x, y, z }** (`grid`) |
| [Interpolation on a grid (interp2)](num.interpolate2) (`logicstudio-numeric`) | **grid (new)** (`grid`) |
| [Vector field (u, v)](fn.field) (`logicstudio-functions`), as a grid of colours | **strength \|F\| (grid)** (`magnitude`, hidden) |

## How it works

- **Levels.** They are the round values between the smallest and the largest of the grid (or between the two colour values, if you write them). A cell with a hole draws nothing.
- **Colours.** A line has the colour of its level in the map; with the filled bands, each band has the colour of its middle value and the lines turn dark.
- **Box.** Over the chart: x and y of the pointer, the value of each grid (with the series name) and, if there is a field, `u`, `v` and the magnitude of the nearest arrow (within 20 pixels) or of the field at the point.
- **Zoom with the mouse.** Wheel, drag, Shift + drag (a rectangle), double click, two fingers; **+**, **−**, **0** from the keyboard. The whole view also comes back with **whole view**.
- **Large grids.** A grid with more than 1000 nodes a side is drawn with every k-th row and column, and a note above the chart says "Many points: some rows and columns are left out".

## How to read it

Where the lines are **close** the value changes fast (a steep slope), where they are **wide apart** it is nearly flat. Closed lines around a point mean a peak or a valley (the colour tells which); two lines of the same level that come close mean a saddle. The filled bands show the high and low zones at a glance.

## Examples

### 1. The levels of a function

```
[Grid z = f(x, y): x * exp(-x^2 - y^2)] grid { x, y, z } ──▶ data [Contour plot]
```

With **Filled bands** on and **Values on the lines** on, you read the value of each zone.

### 2. Levels and flow together

Press **Add input** twice ("potential" and "field"):

```
[Grid z = f(x, y)] grid { x, y, z } ──▶ potential [Contour plot]
[Vector field (u, v)] field { x, y, u, v } ──▶ field [Contour plot]
```

## Accessibility and keyboard

**Tab** to reach it; **+**, **−** and **0** for the zoom. A point is chosen with the mouse (the box and the picked point cannot be reached with the arrows). **Show as a table**: with one grid, a matrix (rows y, columns x); otherwise a row per node or arrow with series, x, y, z, u and v. PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## See also

- [Colour map](cart.colormap), [Vector field](cart.vector) and [Field lines](cart.streamlines)
- [3D surface](p3d.surface): the same grid in three dimensions
- [Grid z = f(x, y)](fn.grid) and [Vector field (u, v)](fn.field)
- [Cartesian charts](logicstudio-cartesian)
