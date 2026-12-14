# Scatter

`charts.scatter` · Charts · [Charts](logicstudio-charts) · version 1

One point for each pair of values (x, y), without lines: to see whether two measures go together (more sun, more growth; more hours, more errors). Every series has its own colour.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 200 | The height of the drawing. |
| **Legend** | yes/no | yes | Shows the legend (from two series up). |
| **Unit** | text | empty | The unit of the **y**: above the vertical axis and after the y values. |
| **Decimals** | 0 to 10 | empty | Digits after the decimal point of the y in the box and in the table. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the vertical axis (y). |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the vertical axis (y). |
| **Points kept per series** | 10 to 100000 | 1000 | Beyond it, the point that arrived first goes away (the administrator's limit also applies). |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Scale of the x axis (numbers)** | Linear, Logarithmic | Linear | See "Logarithmic scale" below. Only with numeric x. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale" below. |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axes are written with the logarithmic scale. |
| **Name of the values axis** | text (translatable) | empty | Written on axis 1 (the one inside, on the left). |
| **Value axes** | 1, 2, 3, 4 | 1 | How many value axes. See "Several value axes"; with more than one, the settings of axes 2–4 appear. |
| **Line up the ticks of the axes** | yes/no | yes | With 2 or more axes: the ticks of the other axes follow those of axis 1. |
| **Axis 2 (right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 2 is inside, on the right. Only with 2 or more axes. |
| **Axis 3 (outer left)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 3 is outside, on the left. Only with 3 or more axes. |
| **Axis 4 (outer right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 4 is outside, on the right. Only with 4 axes. |
| **Zoom with the mouse** | yes/no | yes | Wheel, drag and double click (see "Zoom, linked charts and cursors"). |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

**Minimum** and **Maximum** apply only to the y: the x axis always adapts to the points.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **points {x, y}** (`data`) | any | All the points. Replaces the ones that were there. |
| **add point** (`add`) | any | Adds a point. |
| **clear** (`clear`) | pulse | Removes all the points. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click (within 24 pixels), or the one reached with the arrows and **Enter**. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## How it works

**The data shapes**:

| Data | Result |
|---|---|
| `[{"x": 10, "y": 21}, {"x": 12, "y": 24.5}]` | one series of points |
| `[[10, 21], [12, 24.5]]` | the same, as pairs |
| `{"Greenhouse 1": [[10, 21], [12, 24.5]], "Greenhouse 2": [[11, 18], [14, 20]]}` | one series per greenhouse |
| `[{"name": "Greenhouse 1", "data": [[10, 21]]}, {"name": "Greenhouse 2", "data": [[11, 18]]}]` | the same, as a list of series |
| `[21, 24.5, 19]` | x = position (0, 1, 2) |

Rules:

- **The x must be a number or a date** (an ISO date like `"2026-11-11T08:00:00Z"`, and then the x axis is time). X values in words (`"North"`) have no place on the axis: those points are not seen and, if they are all like that, the chart says "No data".
- A point without an x or without a valid y is not seen (but stays in the table if it has the y).
- Numbers written as text count: `["10", "21,5"]` is the point (10; 21.5).
- The axes leave some space around the points, so that no point sits on an edge. The y axis does not necessarily include zero.
- The points are not joined and not sorted: the order matters only for **Points kept per series** (the point that arrived first goes away).

**Add point**: `{"x": 15, "y": 30}` or `[15, 30]` adds to the first series; `{"x": 15, "y": 30, "series": "Greenhouse 2"}` to the series "Greenhouse 2" (created if it is not there). A number alone uses as x the one after the last point of the series.

**Picked point** sends:

| Field | Content |
|---|---|
| `series` | the name of the series (empty if the series has no name) |
| `x`, `y` | the values of the point (on the time axis, x in milliseconds) |
| `index` | the position of the point among all the visible ones, sorted by x, from 0 |

The box shows the name of the series (or "Point"), the x and the y with unit and decimals.

**Logarithmic scale.** With **Scale of the values** on Logarithmic the y axis is logarithmic: equal steps are equal ratios (×10 for each decade) and 0 does not exist. **Scale of the x axis (numbers)** does the same for the x axis, but only when the x are **numbers** (not dates). A point with x or y ≤ 0 on a logarithmic axis is not drawn. Only values above 0 are drawn: the others are not shown and a note at the top right says how many ("N values ≤ 0 not shown"). The axis covers whole decades (1, 10, 100…); **Minimum** and **Maximum**, if above 0, fix the ends. **Labels of the log axes** chooses how to write the numbers: Prefixes (1, 10, 100, 1k, 10k, 1M) or Powers (10⁰, 10³…). It needs lilOS 1.66.0 (Charts 1.3.0); on an older lilOS the axis stays linear. See [Charts](logicstudio-charts).

## Several value axes

With **Value axes** from 2 to 4 the chart has several axes, for measures with different units or sizes (degrees and percent, voltage and current):

- **Axis 1**: inside, on the left. These are the usual properties (name, **Unit**, **Minimum**, **Maximum**, **Scale of the values**, **Decimals**): a project saved before looks the same.
- **Axis 2**: inside, on the right. **Axis 3**: outside, on the left. **Axis 4**: outside, on the right. Name, unit, minimum, maximum, scale and decimals of each one are in the properties of the axis.
- **Which series goes on which axis**: in the data, the `axis` field of the series, for example `[{ "name": "pressure", "axis": 2, "data": [...] }]`. A series with no indication goes on axis 1.
- An axis with **a single series** takes the colour of that series.
- The grid is only that of axis 1. The ticks of the other axes are lined up with those of axis 1 (same number of divisions, round ends), unless **Line up the ticks of the axes** is off; an axis with a minimum or a maximum set by hand is not lined up.

## Zoom, linked charts and cursors

**Zoom with the mouse** (property **Zoom with the mouse**, on by default):

- The **wheel** and **drag** change only the x: the wheel zooms around the pointer, drag moves the view.
- **Shift + drag** a rectangle: zooms the x and all the value axes.
- The **wheel over an axis** zooms only that axis.
- **Double click** or the **0** key: the whole view. The **+** and **−** keys zoom in and out.

**Link the x with.** Write the same name in several charts of the same window: they share the zoom and pan of x and the cursor under the mouse, and their plot boxes line up. Only charts whose x has the same kind link (time with time, numbers with numbers). It works between Lines, Areas, Scatter, Real time, Steps, Stems, Error bars, Spectrogram, [Bode diagram](ctlc.bode) and [Time response](ctlc.time).

**Cursors A and B.** With **Cursors A and B** on, a click on the chart places cursor A, the next click cursor B; a third click starts again from A. **Esc** removes them. A box shows **Δx**, **1/Δx** and the **Δ** of each series. The cursor under the mouse shows the nearest sample.

**Hidden ports.** They appear in the block only when you link them: the input **x view** (changes the part of x shown) and the outputs **x view** (when the viewer zooms or pans), **cursor** and **difference** (see the port tables).

> It needs **lilOS 1.68.0** (SDK 0.52.0). An older lilOS ignores these settings.

## Examples

### 1. Hours of sun and growth

```
Window "Growth"
└ Column (root)
  └ Scatter  sc1  Title "Sun and growth"  Unit "cm"
```

```
[Constant · Variable (JSON): [[4, 1.2], [6, 1.9], [7, 2.4], [9, 3.1], [5, 1.5]]] value ──▶ points {x, y} [Scatter: Sun and growth]
```

Five points rising from left to right: more hours of sun (x), more centimetres (y). The box on the rightmost point says "x 9", "y 3.1 cm".

### 2. One point for each measure

```
[Interval (setInterval): 60 s] pulse ──▶ read [readFile: ~/humidity.json, JSON] content ──▶ add point [Scatter: Humidity and temperature]
```

Each time the file contains an object like `{"x": 22.5, "y": 61}` (temperature and humidity right now). At every reading a point is added; after **Points kept per series** readings, the oldest ones disappear.

### 3. The picked point in a table

```
[Scatter: Sun and growth] picked point ──▶ add [Accumulate (bounded push): max 10] list ──▶ rows [Table: Picked points]
```

Every click on a point adds a row to the [Table](ui.table) with the `series`, `x`, `y` and `index` of that point.

## Accessibility and keyboard

**Tab** to reach it; the arrows go from one point to the next in x order (the point gets bigger and the box appears), **Home** and **End** go to the first and the last, **Enter** sends the point to **picked point**, **Esc** clears the choice. **Show as a table**: one row per point with Series, x and y.

## See also

- [Lines](charts.line) for points joined in x order
- [Histogram](charts.histogram) for a single measure
- [Accumulate (bounded push)](coll.accumulate), [Table](ui.table)
- [Charts](logicstudio-charts): the data shapes, the limits, the keyboard
