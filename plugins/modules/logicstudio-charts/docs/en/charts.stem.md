# Stems

`charts.stem` · Charts · [Charts](logicstudio-charts) · version 1

A **stalk** (a thin line) for each value, from the base up to the value, with a dot on top. It is for **discrete** signals (the samples of a signal, the response to an impulse, the coefficients of a filter) and for any data where the value of each point matters, not the line joining them. It needs lilOS 1.66.0 or later.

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
| **Base of the stems** | number | 0 | The value the stalks start from. |
| **Name of the x axis** | text (translatable) | empty | Written on the x axis and in the table. |
| **Name of the values axis** | text (translatable) | empty | Written on axis 1 (the one inside, on the left). |
| **Value axes** | 1, 2, 3, 4 | 1 | How many value axes. See "Several value axes"; with more than one, the settings of axes 2–4 appear. |
| **Line up the ticks of the axes** | yes/no | yes | With 2 or more axes: the ticks of the other axes follow those of axis 1. |
| **Axis 2 (right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 2 is inside, on the right. Only with 2 or more axes. |
| **Axis 3 (outer left)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 3 is outside, on the left. Only with 3 or more axes. |
| **Axis 4 (outer right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 4 is outside, on the right. Only with 4 axes. |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

The Stems have no **Points kept per series**.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **values or points {x, y}** (`data`) | any | Replaces all the data. Accepted shapes: see below. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

There is no **add point**: to change a value send the whole list on **data**.

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The stem the viewer clicks or presses **Enter** on: `series`, `x` and `y`. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## How it works

**The shapes of the data**:

| Data | Result |
|---|---|
| `[1, 0.5, 0.25, 0.12]` | one series; x = the position (0, 1, 2…) |
| `[{"x": 0, "y": 1}, {"x": 1, "y": 0.5}]` | one series with its own x |
| `[[0, 1], [1, 0.5]]` | one series, as `[x, y]` pairs |
| `{"A": [1, 0.5], "B": [0.8, 0.2]}` | one series per key |
| `[{"name": "A", "data": [1, 0.5]}]` | one series per element (also with `color`) |
| a JSON text of one of these | as the shape it contains |

- The **x** may be a number or a text (a **category**, in the order it arrives); the y is read from `y`, `value` or `mean`. Numbers written as text count (`"0,5"`).
- With several series the stems stand **side by side** around the same x.
- A value that is not a number is not drawn. A `null` or empty value empties the chart.
- The value axis always includes the **Base**; with values both above and below the base, the stems go both ways.

**Picked point** sends `series` (the name of the series, empty if it has none), `x` (the number or the category) and `y`. Moving the mouse over it, a box shows the x and the value.

**Logarithmic scale.** With **Scale of the values** on Logarithmic the stems start from the **bottom of the axis** (there is no base: 0 does not exist on a logarithmic scale), the axis covers the whole decades around the values, and **Base** does not count (**Minimum** and **Maximum** do, when greater than 0). Values ≤ 0 are not drawn and a note at the top right says how many ("3 values ≤ 0 not shown"). With **Labels** on Prefixes the numbers are 1, 10, 100, 1k, 10k, 1M…; on Powers 10⁰, 10¹, 10³… It needs lilOS 1.66.0.

**Zoom with the mouse.** Wheel, drag, **Shift + drag**, double click for the whole view, two fingers on touch, **+**, **−** and **0** from the keyboard: as in the [Cartesian plane](cart.plane).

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

### 1. The response to an impulse

```
Window "Filter"
└ Column (root)
  └ Stems  st1  Title "Impulse response"  Name of the x axis "n"
```

```
[Constant · Variable (JSON): [1, 0.8, 0.64, 0.51, 0.41, 0.33]] value ──▶ data [Stems: Impulse response]
```

Six stems, at n = 0…5, each as tall as its value and with a dot on top. A click on the third sends `{"series": "", "x": 2, "y": 0.64}`.

### 2. Signals compared

```
[Constant · Variable (JSON): {"Input": [1, 0, 0, 0], "Output": [0.5, 0.25, 0.12, 0.06]}] value ──▶ data [Stems: Comparison]
```

Two series, with the legend: for each x the two stems stand side by side.

### 3. Very different values, on a logarithmic scale

```
[Constant · Variable (JSON): [0.001, 0.1, 10, 0]] value ──▶ data [Stems: Levels]
```

With **Scale of the values** Logarithmic, 0.001, 0.1 and 10 are each two decades from the previous one and you can read them all. The 0 is not drawn and the note at the top right says "One value ≤ 0 not shown".

## Accessibility and keyboard

You reach the chart with **Tab**; the arrows go from one stem to the next and show the box, **Home** and **End** go to the first and the last, **Enter** sends the stem to **picked point**, **Esc** clears the choice. **Show as a table** gives a row per point: series, x and value.

## See also

- [Lines](charts.line) to join the points, [Steps](charts.step) for states
- [Error bars](charts.errorbar) for values with their uncertainty
- [Charts](logicstudio-charts): the shapes of the data, the limits, the keyboard
