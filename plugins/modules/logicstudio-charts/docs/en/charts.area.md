# Areas

`charts.area` · Charts · [Charts](logicstudio-charts) · version 1

Like [Lines](charts.line), with the space between the line and zero coloured. Areas can also be **stacked** (each series on top of the previous one, to see the total) or shown **at 100%** (each series as a part of the total at that point).

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 200 | The height of the drawing. |
| **Legend** | yes/no | yes | Shows the legend (from two series up). |
| **Unit** | text | empty | Above the axis and after every value. |
| **Decimals** | 0 to 10 | empty | Digits after the decimal point in the box and in the table. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the axis. |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the axis. |
| **Points kept per series** | 10 to 100000 | 1000 | Beyond it, the oldest point goes away (the administrator's limit also applies). |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale" below. |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axes are written with the logarithmic scale. |
| **Stacking** | `none`, `stacked`, `percent` | `none` | `none`: areas one in front of the other; `stacked`: stacked; `percent`: stacked and brought to 100%. |
| **Name of the values axis** | text (translatable) | empty | Written on axis 1 (the one inside, on the left). |
| **Value axes** | 1, 2, 3, 4 | 1 | How many value axes (only with areas that are not stacked). See "Several value axes"; with more than one, the settings of axes 2–4 appear. |
| **Line up the ticks of the axes** | yes/no | yes | With 2 or more axes: the ticks of the other axes follow those of axis 1. |
| **Axis 2 (right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 2 is inside, on the right. Only with 2 or more axes. |
| **Axis 3 (outer left)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 3 is outside, on the left. Only with 3 or more axes. |
| **Axis 4 (outer right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 4 is outside, on the right. Only with 4 axes. |
| **Zoom with the mouse** | yes/no | yes | Wheel, drag and double click (see "Zoom, linked charts and cursors"). |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **data (list or object)** (`data`) | any | Replaces all the data. The shapes are those of [Lines](charts.line). |
| **add point** (`add`) | any | Adds a point (or one point per series). |
| **clear** (`clear`) | pulse | Removes all the points. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The x chosen with a click or **Enter**: `{ x, time?, values, index }`, as in [Lines](charts.line). |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## How it works

The data, the x axis (numbers, ISO dates or categories), **add point**, the number of points kept and **picked point** work as in [Lines](charts.line). The differences:

- **The value axis always includes zero**: the areas start from there. With values between 50 and 60 the axis goes from 0 to 60 (unless you choose a **Minimum**).
- **Without stacking** (`none`) every series is a transparent area above zero, with its line. A point without a value breaks the area.
- **Stacked** (`stacked`): every series sits on top of the previous one, in the order of the series; the top of the last one is the total. For each x only the **positive** values are added: a negative value counts as 0. A series that has no value at an x counts 0 at that x.
- **At 100%** (`percent`): like stacked, but at each x the values become their part of the total; the axis goes from 0 to 100. If the total at an x is 0, all the series are 0 there.
- With stacked areas the values box and **picked point** give the **real values** of every series (not the summed ones, nor the percentages).
- The series turned off with the legend also leave the stack: the others go down again.

**Logarithmic scale.** With **Scale of the values** on Logarithmic the value axis is logarithmic (there is no 0): the area goes down to the bottom of the axis. Only values above 0 are drawn: the others are not shown and a note at the top right says how many ("N values ≤ 0 not shown"). The axis covers whole decades (1, 10, 100…); **Minimum** and **Maximum**, if above 0, fix the ends. **Labels of the log axes** chooses how to write the numbers: Prefixes (1, 10, 100, 1k, 10k, 1M) or Powers (10⁰, 10³…). It needs lilOS 1.66.0 (Charts 1.3.0); on an older lilOS the axis stays linear. See [Charts](logicstudio-charts).

## Several value axes

With **Value axes** from 2 to 4 the chart has several axes, for measures with different units or sizes (degrees and percent, voltage and current):

- **Axis 1**: inside, on the left. These are the usual properties (name, **Unit**, **Minimum**, **Maximum**, **Scale of the values**, **Decimals**): a project saved before looks the same.
- **Axis 2**: inside, on the right. **Axis 3**: outside, on the left. **Axis 4**: outside, on the right. Name, unit, minimum, maximum, scale and decimals of each one are in the properties of the axis.
- **Which series goes on which axis**: in the data, the `axis` field of the series, for example `[{ "name": "pressure", "axis": 2, "data": [...] }]`. A series with no indication goes on axis 1.
- An axis with **a single series** takes the colour of that series.
- The grid is only that of axis 1. The ticks of the other axes are lined up with those of axis 1 (same number of divisions, round ends), unless **Line up the ticks of the axes** is off; an axis with a minimum or a maximum set by hand is not lined up.
- With **stacked** (or 100%) areas there is a single axis: **Value axes** does not count.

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

### 1. Greenhouse consumption, stacked

```
Window "Consumption"
└ Column (root)
  └ Areas  area1  Title "Consumption"  Unit "€"  Stacking stacked
```

```
[Constant · Variable (JSON): {"Jan": {"Water": 30, "Fertiliser": 10, "Energy": 25}, "Feb": {"Water": 28, "Fertiliser": 12, "Energy": 22}, "Mar": {"Water": 35, "Fertiliser": 15, "Energy": 18}}] value ──▶ data [Areas: Consumption]
```

Three bands one on top of the other; the top in January is 65 €, in February 62 €, in March 68 €. The box on "Feb" says "Water 28 €", "Fertiliser 12 €", "Energy 22 €".

### 2. The same thing in percentage

Change **Stacking** to `percent`: every month reaches 100. In January water takes about 46% (30 out of 65), fertiliser 15%, energy 38%. The box always shows the values in euros.

### 3. Two measures that grow, one point at a time

```
[Interval (setInterval): 60 s] pulse ──▶ read [readFile: ~/meters.json, JSON] content ──▶ add point [Areas: Litres]
```

Each time the file contains an object like `{"Well": 120, "Mains": 45}`: at every reading the two series receive one point each, at the next x (0, 1, 2...). To have the time on the axis, write the date in the file too: `{"x": "2026-11-11T10:00:00Z", "Well": 120, "Mains": 45}`.

## Accessibility and keyboard

As in [Lines](charts.line): **Tab** to reach it, arrows to go from one x to the next, **Enter** to send the point, **Esc** to clear the choice. **Show as a table** has one row per x and one column per series, with the real values.

## See also

- [Lines](charts.line), [Columns](charts.column) (also stackable)
- [Pie · Donut](charts.pie) for the parts of a total at a single moment
- [Charts](logicstudio-charts): the data shapes, the limits, the keyboard
