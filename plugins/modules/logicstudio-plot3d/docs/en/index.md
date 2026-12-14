# 3D charts

`logicstudio-plot3d` · needs the engine (`logicstudio-engine`) and the [Standard UI components](logicstudio-ui) (`logicstudio-ui`) · lilOS 1.67.0 or later

The **three-dimensional** charts for the windows (`.lsui`) of your projects: a surface, bars, a line in space and a waterfall of curves, in a box that **turns with the mouse**. They are **UI components**: they sit in a window, and a schema talks to them through their **object** (see [UI component](core.component)).

| Component | Type | What it is for |
|---|---|---|
| [3D surface](p3d.surface) | `p3d.surface` | z = f(x, y) on a grid: faces coloured by height, net, level lines on the floor, light, measured points over it. Up to 8 surfaces or sets of points. |
| [3D bars](p3d.bars) | `p3d.bars` | A table of numbers as bars in a row (rows × columns), with the names of rows and columns. |
| [3D line](p3d.line) | `p3d.line` | Paths in space, whole or one point at a time (real time), coloured by path, by time or by height. Up to 8. |
| [Waterfall](p3d.waterfall) | `p3d.waterfall` | Curves one behind the other (spectra over time), with new columns added at the back. |

The data come from the blocks of other packages. Which block goes to which chart:

| Chart | Block | Output |
|---|---|---|
| 3D surface | [Grid z = f(x, y)](fn.grid) (`logicstudio-functions`) | **grid { x, y, z }** (`grid`) |
| 3D surface | [Scattered points to a grid (griddata)](num.griddata) (`logicstudio-numeric`) | **grid { x, y, z }** (`grid`) |
| 3D surface | [Interpolation on a grid (interp2)](num.interpolate2) (`logicstudio-numeric`) | **grid (new)** (`grid`) |
| 3D bars | the same blocks, or a table you write | a matrix, a grid or `{ rows, cols, z }` |
| 3D line | a list of points `{ x, y, z }` | a list, or one point at a time |
| Waterfall | [Spectrogram (STFT)](sig.spectrogram) (`logicstudio-signals`) | **spectrogram** (`spectrogram`) |

## The view

The box turns by **dragging** with the mouse, zooms with the **wheel** or two fingers, and a **double click** goes back to the first view. From the keyboard: the **arrows** turn by 5° (15° with **Shift**), **+** and **−** zoom in and out, **0** goes back to the first view. With the **Turn with the mouse** property off the view stays fixed. The first view is chosen with **First view: azimuth** and **elevation**.

A schema can drive the view: the hidden output **view after a turn** sends `{ az, el, zoom }` when you finish turning; the hidden input **view** turns it (to keep two charts turned together, for example) and **first view** brings it back to the start.

Colour maps: Viridis (default), Turbo, Cividis, Magma, Cool–warm, Hot, Grey. A grid larger than 250 × 250 nodes is drawn with every k-th row and column (a note says so); while the view turns, a large surface is drawn coarser.

The drawing is done by lilOS's chart library (lilOS 1.67.0 or later, SDK 0.51.0): on a 2D canvas with its own projection, with no external library. It follows the light or dark theme and the viewer's language, and has the box on mouse-over, the table view and the PNG and CSV buttons. On an older lilOS the chart says "Needs lilOS 1.67.0 or later".

## How to install it

The package does **not** come with Logic Studio IDE: an administrator installs it from **AppStore → Kernel** ("3D charts"). The AppStore installs the engine and the Standard UI components with it. To have data to draw you also need the packages of the blocks that produce them ([Functions and derivatives](logicstudio-functions), [Numerical analysis](logicstudio-numeric), [Signals](logicstudio-signals)). After the installation the four charts show in the **Components** tab of the window editor, in the **Charts** group.

## How to use it

1. Open a window of the project in **Design**, choose a chart in the **Components** tab and put it in a container (for example a [Column](ui.column)).
2. In the **Properties** choose the colours, the names and units of the axes, the first view.
3. To show **several surfaces** (or paths) on the same chart, press **Add input** in the **Ports** section once for each (up to 8): the port's name is the name in the legend. The bars and the waterfall draw only one.
4. **Objects in the schemas** section → **Create its object**, and link the data to show to the ports.

A complete example, from the formula to the surface:

```
[Grid z = f(x, y): x * exp(-x^2 - y^2)] grid { x, y, z } ──▶ data [3D surface]
```

In the window editor the chart shows **made-up data** (a surface, a table of bars, a spiral, a sliding peak); in **Preview**, in a **Test** and in the real window it starts empty and shows only what reaches it. In the editor the view does not turn.

## See also

- [Functions and derivatives](logicstudio-functions), [Numerical analysis](logicstudio-numeric) and [Signals](logicstudio-signals): the blocks that compute the data
- [Cartesian charts](logicstudio-cartesian): the same grid seen from above (contour plot, colour map, fields)
- [Charts](logicstudio-charts) and [Control charts](logicstudio-controlcharts)
- [Standard UI components](logicstudio-ui)
