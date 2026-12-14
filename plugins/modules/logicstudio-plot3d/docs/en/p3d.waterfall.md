# Waterfall

`p3d.waterfall` · Charts · [3D charts](logicstudio-plot3d) · version 1

**Curves one behind the other**: each column of a grid is a curve, and the curves are set in a row in the depth of the box, each hiding a little of those behind it. It suits **spectra over time**: made for the output of [Spectrogram (STFT)](sig.spectrogram), like MATLAB's `waterfall`. New columns can be added **at the back** as they arrive.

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
| **Colour of the curves** (`lineColor`) | By value, One per curve (by time), Uniform | By value | By value: each stretch has the colour of its height. One per curve: each curve has a colour, from the first to the last (the colour bar shows the position). Uniform: all in the colour of the series (no bar). |
| **Curves kept when columns arrive** (`slices`) | 2 to 1000 | 60 | How many curves stay when columns are added with **new columns**; the oldest go. |

The axis names follow the data of the grid: **Name of the y axis** (and **Unit of y**) is the axis along each curve (the frequency, in a spectrum), **Name of the x axis** (and **Unit of x**) is the axis in depth, from one curve to the next (the time).

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **grid (a curve per column: Spectrogram)** (`data`) | any | Replaces all the curves. |
| **new columns (added at the back)** (`slice`) | any | Adds one or more columns at the back, keeping **Curves kept**. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **view { az, el, zoom }** (`view`) | object | Turns the view: `az` and `el` in degrees, `zoom` from 0.5 to 4; what is missing stays as it is. Hidden by default. |
| **first view** (`whole`) | pulse | Goes back to the first view (the one of **First view**, zoom 1). Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click (within 12 pixels): `x` (the curve), `y` and `z`. |
| **view after a turn** (`view`) | object | `{ az, el, zoom }`, when you finish turning or zooming the view (drag, wheel, keyboard). Hidden by default. |

## What to send to the chart

A **grid** `{ x, y, z }` in which each **column** (a value of `x`, for example an instant) is a curve along `y` (for example the frequency), with `z[j][i]` at (`x[i]`, `y[j]`). The **spectrogram** output (`spectrogram`) of [Spectrogram (STFT)](sig.spectrogram) (package [Signals](logicstudio-signals)) goes straight in. An empty or non-numeric value breaks the curve. If several grids arrive, only the first is drawn.

To add curves as they arrive, send to **new columns** a grid with the new columns (even a single one): its `x` values must be **greater** than the last one already there (the others are skipped) and it must have the same `y` points; if the number of `y` points differs, the new grid **replaces** everything.

## How it works

- **View.** It turns by dragging, zooms with the wheel or two fingers, and a double click goes back to the first view. While you turn, the box does not show.
- **Order.** The farthest curves are drawn first; each has under it a band filled with the background colour, which hides those behind.
- **Limits.** At most **200 curves** (one every k columns, keeping the last) and **1000 points** per curve are drawn; if something is left out a note says "Many points: some rows and columns are left out".
- **Columns arriving.** With **new columns** the chart keeps the last **Curves kept** columns; the rest go.
- **Box (tooltip).** Near a point of a curve (within 12 pixels): the x value of the curve as the title, then y and z.
- **Picked point.** A click on a point sends it to **picked point**: `x` (the curve), `y` and `z`.

## How to read it

Each curve is a snapshot of an instant: along the curve you see how z changes with y (for example how the energy is spread over the frequency), and from one curve to the next you see how this changes in time. A crest that moves from curve to curve is a sound going up or down; a still crest is a constant tone. Turning the box to the top (elevation 90) gives the coloured spectrogram.

## Examples

### 1. The spectrogram of a signal

```
[A signal: list of samples] ──▶ signal [Spectrogram (STFT)] spectrogram ──▶ data [Waterfall]
```

### 2. A spectrum that arrives in pieces

```
[Spectrum of a window of samples: a grid with one column] ──▶ new columns [Waterfall]
```

Each arriving column becomes the last curve; after 60 curves (or as many as you choose) the oldest go.

## Accessibility and keyboard

**Tab** to reach it; the **arrows** turn the view by 5° (15° with **Shift**), **+** and **−** zoom in and out, **0** goes back to the first view (with **Turn with the mouse** off the view stays fixed).  On an older lilOS the chart says "Needs lilOS 1.67.0 or later". **Show as a table**: a row per curve (the value of x) and a column for each value of y; PNG and CSV hold the same data. A point is chosen with the mouse.

## See also

- [Spectrogram (STFT)](sig.spectrogram) of the package [Signals](logicstudio-signals)
- [3D surface](p3d.surface), [3D bars](p3d.bars) and [3D line](p3d.line)
- [3D charts](logicstudio-plot3d)
