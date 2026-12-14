# 3D line

`p3d.line` · Charts · [3D charts](logicstudio-plot3d) · version 1

One or more **paths in space**, points `{ x, y, z }` joined by a line, in a box that turns with the mouse. Like MATLAB's `plot3` and `scatter3`. You can send the whole path at once, or **one point at a time** (in real time: the path grows).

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
| **Colour** (`colorBy`) | One per path, By time (order of the points), By height (z) | One per path | One per path: a colour per series. By time: the line changes colour from the first point to the last. By height: the colour follows z (there is a colour bar). |
| **Points** (`markers`) | yes/no | no | A dot on every point (at most about 400 per path). A path of one point only always shows as a dot. |
| **Shadow on the floor** (`shadow`) | yes/no | yes | The projection of the path on the bottom of the box. |
| **Same scale on x, y and z** (`equal`) | yes/no | no | One unit is as long on the three axes: the box becomes a cube and a sphere stays a sphere. |
| **Points kept per path** (`maxPoints`) | 10 to 100000 | 5000 | Beyond it, the point that arrived first goes (the administrator's limit applies too). |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **paths (all of them)** (`data`) | any | Replaces all the paths. |
| one port for each **path** (added inputs, up to 8) | any | A list of points replaces the path; one point `{ x, y, z }` or `[x, y, z]` is added at its end; `null` or the empty text empties it. The port's name is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **view { az, el, zoom }** (`view`) | object | Turns the view: `az` and `el` in degrees, `zoom` from 0.5 to 4; what is missing stays as it is. Hidden by default. |
| **first view** (`whole`) | pulse | Goes back to the first view (the one of **First view**, zoom 1). Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click (within 12 pixels): `x`, `y`, `z` and `series`. |
| **view after a turn** (`view`) | object | `{ az, el, zoom }`, when you finish turning or zooming the view (drag, wheel, keyboard). Hidden by default. |

## What to send to the chart

- **A list of points**: `[{ x, y, z }]`, `[[x, y, z]]` or `{ x: [], y: [], z: [] }` (also as a JSON text). It replaces the path of that port.
- **A single point**, as an object `{ x, y, z }`: it is added at the end of the path. This draws a path in real time, one point at a time, and the box grows with it. A list of three numbers `[x, y, z]` also counts; a list of three points `[[x, y, z], …]` stays a whole path.
- **Several paths**: one added port for each (up to 8), or a list on the **paths (all of them)** port.

Points with a non-numeric value are left out.

## How it works

- **View.** It turns by dragging, zooms with the wheel or two fingers, and a double click goes back to the first view. While you turn, the box does not show.
- **Box.** The axes include all the points (z between Minimum z and Maximum z, if you write them). With **Same scale** the box is a cube.
- **Colour by time.** The colour bar goes from 0 to 100 ("time %"): the first point of each path is at the start, the last at the end.
- **Points kept.** When points arrive one at a time, the path keeps at most **Points kept per path**; the oldest go.
- **Box (tooltip).** Near a point (within 12 pixels): x, y and z, with the name of the path.
- **Picked point.** A click on a point sends it to **picked point**: `x`, `y`, `z` and `series`.

## How to read it

The line shows the **route**: where it passes, where it stops, where it winds. Its shadow on the floor is the view from above, useful to tell a movement in x and y from one in z. With the colour by time you see the **direction** of the route; with the colour by height you see the high and low stretches even from afar.

## Examples

### 1. A path in real time

```
[Robot position { x, y, z }] ──▶ path [3D line]
```

Each new point lengthens the line.

### 2. Two paths compared

Press **Add input** twice ("planned" and "measured"):

```
[Planned route: list of points] ──▶ planned [3D line]
[Measured route: list of points] ──▶ measured [3D line]
```

## Accessibility and keyboard

**Tab** to reach it; the **arrows** turn the view by 5° (15° with **Shift**), **+** and **−** zoom in and out, **0** goes back to the first view (with **Turn with the mouse** off the view stays fixed).  On an older lilOS the chart says "Needs lilOS 1.67.0 or later". **Show as a table**: a row per point with path, x, y and z; PNG and CSV hold the same data. A point is chosen with the mouse.

## See also

- [3D surface](p3d.surface), [3D bars](p3d.bars) and [Waterfall](p3d.waterfall)
- [3D charts](logicstudio-plot3d)
