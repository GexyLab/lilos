# 3D surface

`p3d.surface` · Charts · [3D charts](logicstudio-plot3d) · version 1

A quantity of two variables, z = f(x, y), on a **grid**: a surface with faces coloured by height, a net, or both, in a box that turns with the mouse. Like MATLAB's `surf` and `mesh` (with `surfc`: **level lines** on the floor). **Measured points** `{ x, y, z }` can be shown over the surface.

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
| **Drawn as** (`faces`) | Faces and net, Faces only, Net only (mesh) | Faces and net | Faces coloured by height, with or without the net; "Net only" draws coloured lines on an empty background. |
| **Light (shading by the slope)** (`light`) | yes/no | no | Darkens the faces according to how they lean. |
| **Level lines on the floor** (`contour`) | yes/no | no | The curves of constant z, projected on the bottom of the box, in the colour of the level. |
| **Levels (a number of them, or the values)** (`levels`) | a number, or values separated by spaces or semicolons | 10 | One number: how many round levels (1 to 60). Several numbers: exactly those values. Active only with the level lines. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **surfaces and points** (`data`) | any | Replaces everything: a grid, points, a list of grids and points (also `{ name, data }`) or an object name → data; a JSON text works too. |
| one port for each **surface or points** (added inputs, up to 8) | any | A surface or a set of points; the port's name is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **view { az, el, zoom }** (`view`) | object | Turns the view: `az` and `el` in degrees, `zoom` from 0.5 to 4; what is missing stays as it is. Hidden by default. |
| **first view** (`whole`) | pulse | Goes back to the first view (the one of **First view**, zoom 1). Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The node or point nearest to the click (within 12 pixels): `x`, `y`, `z` and `series`. |
| **view after a turn** (`view`) | object | `{ az, el, zoom }`, when you finish turning or zooming the view (drag, wheel, keyboard). Hidden by default. |

## What to send to the chart

- **A grid** `{ x, y, z }`: `x` has n values, `y` has m, `z` is a matrix of m rows and n columns, with `z[j][i]` at (`x[i]`, `y[j]`). An empty (`null`) or non-numeric value is a **hole**: the faces next to it are not drawn. A bare **matrix** works too (the axes become 1…n and 1…m).
- **Points** `{ x, y, z }`: a list `[{ x, y, z }]`, `[[x, y, z]]` or `{ x: [], y: [], z: [] }`. They are drawn as dots over the surface: the measures it was made from.
- **Several series**: one added port for each surface or set of points (up to 8), or a list on the **surfaces and points** port. The grids share the axes and the colours.

Which block goes to this chart:

| Block | Output |
|---|---|
| [Grid z = f(x, y)](fn.grid) (`logicstudio-functions`) | **grid { x, y, z }** (`grid`) |
| [Scattered points to a grid (griddata)](num.griddata) (`logicstudio-numeric`) | **grid { x, y, z }** (`grid`) |
| [Interpolation on a grid (interp2)](num.interpolate2) (`logicstudio-numeric`) | **grid (new)** (`grid`) |

## How it works

- **View.** It turns by dragging, zooms with the wheel or two fingers, and a double click goes back to the first view. While you turn, the box does not show.
- **Colours.** Each face takes the colour of its height (the mean of its four corners) between Minimum z and Maximum z. A grid may also carry a matrix `c` of the same shape: then the colour comes from it, not from z.
- **Large grids.** A grid larger than **250 × 250** nodes is drawn with every k-th row and column, and a note at the top left says "Many points: some rows and columns are left out". While the view turns, a surface with more than 5000 faces is drawn even coarser, and whole again when you stop.
- **Box.** Near a node of the surface (within 12 pixels) or a measured point: x, y and z, with the name of the series. When two nodes are close on the screen, the front one wins.
- **Picked point.** A click on a node or a point sends it to **picked point**: `x`, `y`, `z` and `series` (the name of the series).

## How to read it

The surface shows how z changes as x and y change: peaks and valleys show when you turn it, and the colour repeats the height. The **level lines** on the floor are the same thing seen from above: where they are close the surface is steep, where they are wide apart it is flat. The **measured points** over the surface tell how close the model is to the data: a point above the surface is a measure higher than the model, one below it is lower.

## Examples

### 1. A function of two variables

```
[Grid z = f(x, y): x * exp(-x^2 - y^2)] grid { x, y, z } ──▶ data [3D surface]
```

### 2. Measures and surface together

Press **Add input** twice ("surface" and "measures"):

```
[Scattered points to a grid (griddata)] grid { x, y, z } ──▶ surface [3D surface]
[List of points { x, y, z }: the measures] ──▶ measures [3D surface]
```

The surface interpolates the measures, and the points over it show where they are.

## Accessibility and keyboard

**Tab** to reach it; the **arrows** turn the view by 5° (15° with **Shift**), **+** and **−** zoom in and out, **0** goes back to the first view (with **Turn with the mouse** off the view stays fixed).  On an older lilOS the chart says "Needs lilOS 1.67.0 or later". **Show as a table**: with one grid, a matrix (rows y, columns x); otherwise a row per point with series, x, y and z; PNG and CSV hold the same data. A point is chosen with the mouse.

## See also

- [Grid z = f(x, y)](fn.grid), [Scattered points to a grid](num.griddata) and [Interpolation on a grid](num.interpolate2)
- [3D bars](p3d.bars), [3D line](p3d.line) and [Waterfall](p3d.waterfall)
- [Contour plot](cart.contour) and [Colour map](cart.colormap): the same grid seen from above
- [3D charts](logicstudio-plot3d)
