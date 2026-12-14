# Cartesian plane

`cart.plane` · Charts · [Cartesian charts](logicstudio-cartesian) · version 1

Points (x, y) on a cartesian plane with the origin 0: on all four quadrants or only on a part. Each axis goes from 0 to its **maximum** (and, in the negative quadrants, down to −maximum). The scale can be **locked** (the axes stay still, points beyond go out of the chart) or **automatic** (the axes grow and shrink to show every point). Each **stream** (an added port) has its own style: points only, points and line, interpolated line, uniform colour or a gradient. Each axis can also be **logarithmic** (see "Logarithmic axes").

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** | yes/no | yes | Shows the legend (from two streams up). A stream with a gradient has a bar with its two colours. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Quadrants** | All four, I, I and II, I and IV, Automatic | All four | Which parts of the plane are shown (see below). |
| **Locked scale** | yes/no | no | Yes: the axes go to Maximum x and Maximum y. No: they fit the points. |
| **Maximum x** | number above 0 | 10 | The maximum of the x axis (the same both ways: from −10 to 10). Active only with the scale locked. |
| **Maximum y** | number above 0 | 10 | The maximum of the y axis. Active only with the scale locked. |
| **Mark the points out of the scale** | yes/no | no | With the scale locked: a small triangle on the edge, in the stream's colour, on the side where a point went out. |
| **Same scale on both axes (1:1)** | yes/no | no | A unit is as long on x as on y: a circle stays a circle. The axis with less room gets wider. It does not apply if an axis is logarithmic. |
| **Scale of the x axis**, **Scale of the y axis** | Linear, Logarithmic | Linear | A logarithmic axis: equal steps are equal ratios (×10 for each decade). See "Logarithmic axes". |
| **Minimum x (log axis)**, **Minimum y (log axis)** | number above 0 | empty | The start of a logarithmic axis with the scale locked. Active only with the scale of the axis on Logarithmic. |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the logarithmic axes are written. |
| **Name of the x axis**, **Name of the y axis** | text (translatable) | `x`, `y` | Written beside the tips of the axes. |
| **Unit of x**, **Unit of y** | text | empty | After the name of the axis, in brackets, and after the values in the box. |
| **Decimals** | 0 to 10 | empty | Digits after the decimal point in the box and in the table. |
| **Grid** | yes/no | yes | The light lines of the grid. |
| **Zoom with the mouse** | yes/no | yes | Wheel, drag and double click (see below). No: the wheel scrolls the window as usual. |
| **Points kept per stream** | 10 to 100000 | 1000 | Beyond, the point that arrived first goes away (the administrator's limit also applies). |

### The settings of a stream (⚙ beside its port)

| Setting | Values | Default | Description |
|---|---|---|---|
| **Points** | yes/no | yes | Draws the points. |
| **Size of the points (px)** | 1 to 12 | 3 | The radius of a point. |
| **Line** | None, Straight, Interpolated | Straight | None: points only. Straight: segments from one point to the next. Interpolated: a smooth curve through every point (centripetal Catmull-Rom: no loops, fine for paths too). |
| **Thickness of the line (px)** | 0.5 to 12 | 2 | |
| **Order of the line** | As the points arrive, By x | As they arrive | As they arrive: a path. By x: a function (y of x). |
| **Colour** | Uniform, Gradient on the value, Gradient on the position | Uniform | See below. |
| **Colour (empty: the palette's)** | colour | empty | With Uniform: the colour of points and line. Empty: the stream's colour in the charts' palette. |
| **Value** | Distance from the origin, \|x\|, \|y\|, z of the point, Age of the point | Distance | With Gradient on the value: the number that decides the colour. |
| **Maximum (empty: the largest)** | number | empty | With Gradient on the value: the value that takes the colour "at the maximum". Empty: the largest among the stream's points. |
| **Shape** | Circle from 0, Horizontal from the axes, Vertical from the axes, Horizontal edge to edge, Vertical edge to edge | Circle | With Gradient on the position: the shape of the colour field. |
| **Colour at 0**, **Colour at the maximum** | colour | blue, red | The two colours of the gradient. |
| **Gradient on** | Points, Line, Both | Both | Where the gradient goes; the other part takes the uniform colour of the palette. |
| **Show it in the background** | yes/no | no | With Gradient on the position: the field shows faintly behind the points (when several streams turn it on, the first one's counts). |

Properties shows only the settings that matter: for example **Shape** appears only with Gradient on the position, and **Maximum x** is grey when the scale is not locked.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **data (all the streams)** (`data`) | any | Replaces all the points of all the streams (the same shapes as [Scatter](charts.scatter)). A stream named like a port takes its style. |
| **clear** (`clear`) | pulse | Removes all the points (the streams stay, empty). |
| **locked scale** (`locked`) | yes/no | Locks or unlocks the scale while the project runs. |
| **maximum x** (`maxX`), **maximum y** (`maxY`) | number | Changes the maximum of the axis (it must be above 0). |
| **whole view** (`whole`) | pulse | Takes the zoom away. |
| one port for each **stream** | any | See "What to send to a stream". |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click (within 24 pixels), or the one reached with the arrows and **Enter**: `series` (the stream), `x`, `y`, `z` (when the point has it), `index`. |
| **Exception** (`error`) | object | As every block; nothing goes through it today. |

## How it works

**Quadrants.** All four: the origin in the middle, x and y from −maximum to +maximum. **I**: only x ≥ 0 and y ≥ 0, the origin at the bottom left. **I and II**: y ≥ 0 (a parabola, a throw). **I and IV**: x ≥ 0 (time, a distance). **Automatic**: the smallest quadrants holding every point; a point with a negative x arrives and the chart goes from I to I and II. Points in the hidden quadrants are not shown and do not count for the automatic scale.

**Locked scale.** The axes go from −Maximum (or 0) to +Maximum and do not move: a point beyond goes out of the chart, a line is cut at the edge. With **Mark the points out of the scale** a triangle on the edge tells on which side it went.

**Automatic scale.** Maximum x and Maximum y do not count (Properties shows them grey, and they count again when you lock it): each axis reaches the farthest point, rounded up to 1, 2 or 5 × 10ⁿ (for example 7.3 → 10; 0.42 → 0.5), so the axes do not change at every point. When the farthest points go away, the scale shrinks. Without points the axes use Maximum x and Maximum y. Infinite or non-numeric values do not count and are not shown: the line breaks there.

**Logarithmic axes.** With **Scale of the x axis** or **Scale of the y axis** on Logarithmic that axis has no 0 and shows **only its positive half**: only the points whose value on that axis is above 0 are drawn, and a note at the top right says how many were left out ("2 values ≤ 0 not shown"). The other axis keeps the chosen quadrants (for example with a logarithmic x and **All four**: I and IV, that is x ≥ 0 and y from −maximum to +maximum); with both logarithmic there is only quadrant I. The axis starts from the bottom or the left, with no 0 in the middle.

- **Locked scale**: the axis goes from **Minimum x** (or **Minimum y**) to the **Maximum** (Maximum x or Maximum y). If the minimum is empty, or not smaller than the maximum, it starts at a thousandth of the maximum (three decades under).
- **Automatic scale**: the axis covers the **whole decades** around the points above 0 (for example from 1 to 1000); without points it works as the locked scale.
- **Same scale (1:1)** and the colour field of the **background** (gradient on the position) do not apply with a logarithmic axis.
- **Zoom**: wheel, drag and **Shift + drag** work on ratios, not on differences.
- **Labels of the log axes**: Prefixes (1, 10, 100, 1k, 10k, 1M) or Powers (10⁰, 10³…); with less than two decades 2 and 5 get a label too.
- It needs lilOS 1.66.0 (SDK 0.50.0); on an older lilOS the axes are linear.

**What to send to a stream.**

| Value | What happens |
|---|---|
| `{"x": 3, "y": 4}` or `[3, 4]` | adds a point |
| `{"x": 3, "y": 4, "z": 21.5}` or `[3, 4, 21.5]` | adds a point with a third value (for the gradient on z) |
| a number, `5` | adds a point with that y and the x after the last one |
| a list of points, `[[0, 0], [1, 2], [2, 3]]` | **replaces** the points of the stream |
| `[]` or `null` | empties the stream |

Numbers written as text count (`["2,5", "1"]`).

**Gradient on the value.** Each point takes a colour between **Colour at 0** and **Colour at the maximum**, by its value: the **distance from the origin** (√(x² + y²)), **|x|**, **|y|**, its **z**, or its **age** (the oldest points have the colour at 0, the last one the colour at the maximum: a trail). The maximum is the one you write or, empty, the largest among the stream's points.

**Gradient on the position.** The colour does not come from the point but from **where it is on the plane**: as if under the chart there were a fixed colour field, tied to the axes (from 0 to their maxima, not to the data), and each point or piece of line takes the colour found there.

| Shape | Colour at 0 | Colour at the maximum |
|---|---|---|
| Circle from 0 | at the origin | where the axes end (an ellipse touching Maximum x and Maximum y; a circle with the same scale on both axes) |
| Horizontal from the axes | on the y axis (x = 0) | at ±Maximum x |
| Vertical from the axes | on the x axis (y = 0) | at ±Maximum y |
| Horizontal edge to edge | at −Maximum x (or at 0 when the quadrants start from 0) | at +Maximum x |
| Vertical edge to edge | at −Maximum y (or at 0) | at +Maximum y |

On the line the colour changes along the stroke. With the automatic scale the field follows the maxima of the moment; with the zoom it stays tied to the axes, so a point keeps its colour. Points out of the scale take the colour of the edge.

**Zoom with the mouse.** **Wheel**: zooms in or out around the pointer. **Drag**: moves the view. **Shift + drag**: zooms into the rectangle drawn. **Double click** or the **Whole view** button of the "Zoom ×…" label: back to the whole chart. On touch: two fingers. From the keyboard (with the chart selected): **+** and **−**, **0** for the whole view. The zoom is only a view: it does not change Properties. While it is on, the automatic scale stands still, so the view does not jump when points arrive.

## Examples

### 1. The path of an arm

```
Window "Test bench"
└ Column (root)
  └ Cartesian plane  cp1  Title "Arm"  Locked scale  Maximum x 10  Maximum y 8  Unit mm
    ports: arm (Line Interpolated, Gradient on the value: distance, maximum 10)
```

```
[Interval (setInterval): 100 ms] pulse ──▶ read [readFile: ~/arm.json, JSON] content ──▶ arm [Cartesian plane: Arm]
```

At each read the file holds `{"x": …, "y": …}`: the position is added to the path, blue near the origin and red towards 10 mm. After 1000 points the oldest ones go away.

### 2. A target

Stream **shots** with **Line** None, **Gradient on the position**, **Shape** Circle from 0, from green to red, **Show it in the background**: shots near the centre are green, far ones red, and the background shows the zones.

### 3. A function

```
[Sample f: x * sin(x), from −8 to 8] points {x, y} ──▶ curve [Cartesian plane: Function]
```

[Sample f](num.sample) sends the list of points; the stream **curve** has **Line** Interpolated, **Order** By x and **Points** no. Each list that arrives replaces the curve before; where the function has no value (y `null`) the line breaks.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one point to the next in order of x (the box appears), **Home** and **End** go to the first and the last, **Enter** sends the point to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: a row per point with stream, x, y (and z when there is one). PNG and CSV hold the points too.

## See also

- [Scatter](charts.scatter) and [Lines](charts.line) for simpler charts
- [Sample f](num.sample) to draw a function
- [Cartesian charts](logicstudio-cartesian)
