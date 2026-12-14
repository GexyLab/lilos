# 3D bars

`p3d.bars` · Charts · [3D charts](logicstudio-plot3d) · version 1

A **table of numbers** as bars in a row, one per cell (rows × columns), in a box that turns with the mouse. Like MATLAB's `bar3`. The bars start at 0 and go up (or down, when the value is negative).

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 360 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They do not show in the window editor. |
| **Colours** (`colormap`) | Viridis, Turbo, Cividis, Magma, Cool–warm, Hot, Grey | Viridis | The colour map. |
| **Colour bar** (`colorbar`) | yes/no | yes | The bar with the colour scale, on the right. |
| **Minimum z (empty: automatic)** (`min`), **Maximum z (empty: automatic)** (`max`) | numbers | empty | The ends of the z axis and of the colours. Values beyond them are cut at the edge of the box. |
| **Name of the x axis** (`xLabel`), **Name of the y axis** (`yLabel`), **Name of the z axis** (`zLabel`) | text (translatable) | `x`, `y`, `z` | Written beside the axes. |
| **Unit of x** (`xUnit`), **Unit of y** (`yUnit`), **Unit of z** (`unit`) | text | empty | After the axis name and after the values in the box. |
| **Decimals** (`decimals`) | 0 to 10 | empty | Digits after the point in the box and in the table. |
| **Grid on the walls** (`grid`) | yes/no | yes | The light lines on the three walls at the back. |
| **Height of the box (against its side)** (`boxHeight`) | 0.2 to 2 | 0.75 | How tall the box is compared with its side. |
| **Turn with the mouse** (`rotate`) | yes/no | yes | No: the view stays fixed (from the keyboard too). It is off in the window editor. |
| **First view: azimuth (degrees)** (`az`) | −180 to 180 | −37.5 | How far the box is turned round the vertical axis at the start, and after a double click. |
| **First view: elevation (degrees)** (`el`) | 0 to 90 | 30 | How high the eye is: 0 from the side, 90 from above. |
| **Colour of the bars** (`barColor`) | By height, Gradient along the bar, One colour per row | By height | By height: each bar has the colour of its value. Gradient: the colours of the map from 0 to the value, along the bar. One colour per row: the row's tint (there is no colour bar). |
| **Width of the bars (0.1 to 1)** (`barWidth`) | 0.1 to 1 | 0.8 | The width of a bar against its place: 1 makes them touch. |
| **Write the values on the bars** (`barValues`) | yes/no | no | The value above each bar. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **table of numbers (matrix or grid)** (`data`) | any | Replaces the table. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **view { az, el, zoom }** (`view`) | object | Turns the view: `az` and `el` in degrees, `zoom` from 0.5 to 4; what is missing stays as it is. Hidden by default. |
| **first view** (`whole`) | pulse | Goes back to the first view (the one of **First view**, zoom 1). Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The bar chosen with a click: `row` and `col` (from 0), `rowName`, `colName` and `value`. |
| **view after a turn** (`view`) | object | `{ az, el, zoom }`, when you finish turning or zooming the view (drag, wheel, keyboard). Hidden by default. |

## What to send to the chart

A **matrix** (a list of rows of numbers), a **grid** `{ x, y, z }` or `{ rows, cols, z }` with the **names** of the rows and columns. An empty (`null`) or non-numeric cell has no bar. With a matrix the rows and columns are numbered from 1; with a grid the numbers on the axes are the values of `x` and `y`. If several tables arrive, only the first is drawn.

For example:

```
{ "rows": ["A", "B"], "cols": ["Jan", "Feb", "Mar"], "z": [[3, 5, 7], [4, 6, 9]] }
```

## How it works

- **View.** It turns by dragging, zooms with the wheel or two fingers, and a double click goes back to the first view. While you turn, the box does not show.
- **z axis.** It always includes 0, even if all the values are positive; **Minimum z** and **Maximum z** change it.
- **Large tables.** Beyond **60** rows or columns, every k-th one is drawn, and a note at the top left says "Many points: some rows and columns are left out".
- **Box.** Over a bar: the title "row · column" (the names, or the values of the axes) and the value.
- **Picked point.** A click on a bar sends to **picked point**: `row` and `col` (from 0), `rowName`, `colName` and `value`.

## How to read it

The comparison is in the height: neighbouring bars are compared by row or by column by turning the box. With **One colour per row** the rows read as series; with **By height** the colour repeats the height and the maximum shows even from afar. A bar hidden behind a taller one turns up when you turn the view.

## Examples

### 1. Sales by month and by department

```
[Table: { rows, cols, z }] ──▶ data [3D bars]
```

### 2. A computed grid

```
[Grid z = f(x, y)] grid { x, y, z } ──▶ data [3D bars]
```

With few nodes (for example 10 × 10) each cell becomes a bar.

## Accessibility and keyboard

**Tab** to reach it; the **arrows** turn the view by 5° (15° with **Shift**), **+** and **−** zoom in and out, **0** goes back to the first view (with **Turn with the mouse** off the view stays fixed).  On an older lilOS the chart says "Needs lilOS 1.67.0 or later". **Show as a table**: a matrix (rows and columns, with their names); PNG and CSV hold the same data. A bar is chosen with the mouse.

## See also

- [3D surface](p3d.surface), [3D line](p3d.line) and [Waterfall](p3d.waterfall)
- [3D charts](logicstudio-plot3d)
