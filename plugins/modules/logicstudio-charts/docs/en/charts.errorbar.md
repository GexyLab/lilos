# Error bars

`charts.errorbar` · Charts · [Charts](logicstudio-charts) · version 1

A dot for each measure, with a **vertical bar** saying how uncertain it is: from the lowest to the highest value the measure may have. It is for repeated measures, averages with their deviation, values with a tolerance. It needs lilOS 1.66.0 or later.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 200 | The height of the drawing, in pixels. |
| **Legend** | yes/no | yes | Shows the legend (only from two series up). |
| **Unit** | text | empty | Written above the axis and after every value. |
| **Decimals** | 0 to 10 | empty | The digits after the decimal point in the values box and in the table. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the axis. With the logarithmic scale it counts only when greater than 0. |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the axis. With the logarithmic scale it counts only when greater than 0. |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale". |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axis are written with the logarithmic scale. |
| **Join the points** | yes/no | no | A line through the dots, in x order. |
| **Caps at the ends** | yes/no | yes | A small horizontal dash at the top and bottom of each bar. |
| **Name of the x axis** | text (translatable) | empty | Written on the x axis and in the table. |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **points {x, y, err}** (`data`) | any | Replaces all the data. Accepted shapes: see below. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point the viewer clicks or presses **Enter** on: `series`, `x`, `y`, `lo` and `hi`. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## How it works

**The uncertainty of a point** is given in one of these ways; for each end the first one present counts, in the order of the table:

| Fields | What it means | The bar goes from… to… |
|---|---|---|
| `lo` and `hi` (or `yMin` and `yMax`) | the ends, as values | `lo` … `hi` |
| `errLow` and `errHigh` (or `errMinus` and `errPlus`) | how much below and how much above | `y − errLow` … `y + errHigh` |
| `err` (or `error`, `e`) | a single value, both ways | `y − err` … `y + err` |
| `[x, y, err]` | as `err`, in a list | as above |
| nothing | no uncertainty | only the dot |

**The shapes of the data**:

| Data | Result |
|---|---|
| `[{"x": "Jan", "y": 12, "err": 1.5}, {"x": "Feb", "y": 15, "err": 2}]` | one series |
| `[[1, 12, 1.5], [2, 15, 2]]` | one series, as `[x, y, err]` lists |
| `{"A": [{"x": 1, "y": 12, "err": 1}], "B": [ … ]}` | one series per key |
| `[{"name": "A", "data": [ … ]}]` | one series per element (also with `color`) |
| a JSON text of one of these | as the shape it contains |

- The **x** may be a number or a text (a **category**, in the order it arrives). The y is looked for in `y`, `value` or `mean`. Numbers written as text count.
- If one end comes before the other (for example `lo` above `hi`), the chart swaps them; with a negative `err` the value without its sign counts.
- The points are drawn in x order. With several series the bars stand **side by side** around the same x.
- A point without a valid y is not drawn. The value axis always includes the whole bars.
- In the table each point has series, x, value, **From** (the low end) and **To** (the high end).

**Picked point** sends `series`, `x`, `y`, `lo` and `hi`. Moving the mouse over it, a box shows the x, the value, "From" and "To".

**Logarithmic scale.** With **Scale of the values** on Logarithmic the axis covers the whole decades around the values, and **Minimum** and **Maximum** count only when greater than 0. Points with y ≤ 0 are not drawn and a note at the top right says how many ("2 values ≤ 0 not shown"). A bar going down to 0 or below starts from the **bottom of the axis**. It needs lilOS 1.66.0.

**Zoom with the mouse.** Wheel, drag, **Shift + drag**, double click for the whole view, two fingers on touch, **+**, **−** and **0** from the keyboard: as in the [Cartesian plane](cart.plane).

## Zoom, linked charts and cursors

**Zoom with the mouse** (property **Zoom with the mouse**, on by default):

- The **wheel** and **drag** change only the x: the wheel zooms around the pointer, drag moves the view.
- **Double click** or the **0** key: the whole view. The **+** and **−** keys zoom in and out.

**Link the x with.** Write the same name in several charts of the same window: they share the zoom and pan of x and the cursor under the mouse, and their plot boxes line up. Only charts whose x has the same kind link (time with time, numbers with numbers). It works between Lines, Areas, Scatter, Real time, Steps, Stems, Error bars, Spectrogram, [Bode diagram](ctlc.bode) and [Time response](ctlc.time).

**Cursors A and B.** With **Cursors A and B** on, a click on the chart places cursor A, the next click cursor B; a third click starts again from A. **Esc** removes them. A box shows **Δx**, **1/Δx** and the **Δ** of each series. The cursor under the mouse shows the nearest sample.

**Hidden ports.** They appear in the block only when you link them: the input **x view** (changes the part of x shown) and the outputs **x view** (when the viewer zooms or pans), **cursor** and **difference** (see the port tables).

> It needs **lilOS 1.68.0** (SDK 0.52.0). An older lilOS ignores these settings.

## Examples

### 1. Sensor measures, with the tolerance

```
Window "Tests"
└ Column (root)
  └ Error bars  eb1  Title "Temperature"  Unit "°C"  Join the points
```

```
[Constant · Variable (JSON): [{"x": "Mon", "y": 21, "err": 0.5}, {"x": "Tue", "y": 23, "err": 1}, {"x": "Wed", "y": 22, "err": 0.8}]] value ──▶ data [Error bars: Temperature]
```

Three points with their bars: Tuesday goes from 22 to 24 °C. A click on the second sends `{"series": "", "x": "Tue", "y": 23, "lo": 22, "hi": 24}`.

### 2. Different ends above and below

```
[Constant · Variable (JSON): [{"x": 1, "y": 10, "errLow": 2, "errHigh": 6}, {"x": 2, "y": 14, "lo": 12, "hi": 15}]] value ──▶ data [Error bars: Estimate]
```

The first point goes from 8 to 16 (2 below, 6 above); the second from 12 to 15, with the ends given as values.

### 3. Two instruments compared

```
[Constant · Variable (JSON): {"Instrument A": [[1, 5, 0.4], [2, 7, 0.5]], "Instrument B": [[1, 5.3, 0.2], [2, 6.8, 0.3]]}] value ──▶ data [Error bars: Comparison]
```

Two series with the legend: for each x the two bars stand side by side.

## Accessibility and keyboard

You reach the chart with **Tab**; the arrows go from one point to the next, **Home** and **End** go to the first and the last, **Enter** sends the point to **picked point**, **Esc** clears the choice. **Show as a table** gives a row per point.

## See also

- [Lines](charts.line) and [Scatter](charts.scatter) for points without uncertainty
- [Box plot](charts.box) for the distribution of many values
- [Stems](charts.stem) for discrete signals
- [Charts](logicstudio-charts): the shapes of the data, the limits, the keyboard
