# Lines

`charts.line` · Charts · [Charts](logicstudio-charts) · version 1

One or more series of values, each drawn as a line joining its points. It suits a trend: sales month by month, a temperature over time, a repeated measure.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 200 | The height of the drawing, in pixels. The width is that of the container. |
| **Legend** | yes/no | yes | Shows the legend (only from two series up). |
| **Unit** | text | empty | Written above the axis and after every value, for example `°C` or `k€`. |
| **Decimals** | 0 to 10 | empty | The digits after the decimal point in the values box and in the table. Empty: up to 3, as many as needed. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the axis. |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the axis. |
| **Points kept per series** | 10 to 100000 | 1000 | Beyond it, the oldest point goes away. The administrator's limit also applies (see below). |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Scale of the x axis (numbers)** | Linear, Logarithmic | Linear | See "Logarithmic scale" below. Only with numeric x. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale" below. |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axes are written with the logarithmic scale. |
| **Name of the values axis** | text (translatable) | empty | Written on axis 1 (the one inside, on the left). |
| **Value axes** | 1, 2, 3, 4 | 1 | How many value axes. See "Several value axes"; with more than one, the settings of axes 2–4 appear. |
| **Line up the ticks of the axes** | yes/no | yes | With 2 or more axes: the ticks of the other axes follow those of axis 1. |
| **Layout of the axes** | Overlaid, Stacked panels (one per axis) | Overlaid | With 2 or more axes: all in the same box, or one panel per axis, all with the same x. |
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
| **data (list or object)** (`data`) | any | Replaces all the data. Accepted shapes: see below. |
| **add point** (`add`) | any | Adds a point at the end of a series (or one point per series). |
| **clear** (`clear`) | pulse | Removes all the points; the series stay, empty. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off (no click, values box, keyboard). |
| **visible** (`visible`) | yes/no | `false` hides it. |
| *added series* | any | One per series (see below): every number that arrives is a point of that series, now. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point the viewer clicks or presses **Enter** on. |
| **Exception** (`error`) | object | Like every block; for this component nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## Added ports

Besides **data** and **add point**, you can give the chart one input for each series, up to **8**. You add them from the **Properties** with **Add input**: in the window editor with the chart selected, or in the schema with its object selected. They are called "series 1", "series 2"... and **the name of the port is the name of the series** (legend, box, table, **picked point**). See [The object of a component](ide/components).

- A **number** (also written as text, `"21,5"`) is a point of that series at the **moment it arrives in the window**. A text that is not a number is ignored.
- `[x, y]` or `{"x": …, "y": …}` put the point at that x.
- With at least one added port **the x axis is always time**: on **data** and **add point** too, use ISO dates (or milliseconds). The series start empty, in the order of the ports.
- Unlike [Real time](charts.live) the chart does not scroll: it keeps the points (up to **Points kept per series**) and the axis goes from the first to the last.

Every added port has a **Value axis** setting (1 to 4, default 1): it picks the axis of the series. See "Several value axes".

## How it works

The chart starts empty ("No data"). Every value on **data** redraws it from scratch with that data; every value on **add point** adds a point to the ones that are there.

**The x axis** is chosen from the data (see [Charts](logicstudio-charts) for all the shapes):

- **numbers** (`[3, 5, 4]` uses the positions 0, 1, 2; `[[1, 2.5], [4, 3]]` uses 1 and 4): the points are put in x order, even if they arrive in disorder;
- **ISO dates** (`"2026-11-11"`, `"2026-11-11T08:30:00Z"`): the axis is time, with labels like "08:30" or "Nov 11";
- **categories** (texts like `"Jan"`): they stay in the order they arrive, at equal distance.

**The values** (the y) are numbers; `"21,5"` is 21.5. A point without a value (or with a text that is not a number) **breaks the line**: the line starts again at the next point.

**More series**: every series has its own line and colour. Use an object name → list (`{"North": [3, 4], "South": [5, 6]}`), a list of series (`[{"name": "North", "data": […]}]`), an object category → series (`{"Jan": {"North": 3, "South": 5}}`) or table rows (`[{"month": "Jan", "North": 3, "South": 5}]`).

**The dots** on the points are seen only when there is room: with many points only the line is left.

**Add point**:

- a number goes at the end of the first series. If the series has numeric x values, the new x is the one after the last (0, 1, 2...); if the axis is time, it is the time the point arrives in the window; if there are categories, the point becomes a new category, named with a number;
- `{"x": "Apr", "y": 7}` or `[x, y]` put the point at the given x (on the number or time axis, in the right place in order);
- `{"North": 3, "South": 5}` adds a point to each series with that name, creating the missing series; `{"x": "Apr", "North": 3, "South": 5}` puts them all at the x "Apr";
- `{"y": 5, "series": "South"}` chooses the series by name.

**How many points**: every series keeps at most the smaller of **Points kept per series** and the administrator's limit **Points kept per chart series** (1000 by default). Beyond it, the oldest point goes away (with numeric or time x values: the one with the smallest x).

**Picked point**: a click near an x (or **Enter** after reaching it with the arrows) sends an object with:

| Field | Content |
|---|---|
| `x` | the x: the number, the category (text) or, on the time axis, the milliseconds |
| `time` | only on the time axis: the ISO date, for example `"2026-11-11T08:30:00.000Z"` |
| `values` | the values of every visible series at that x: `{"North": 3, "South": 5}` (a series without a name is called "Value") |
| `index` | the position of that x among the ones with a value, from 0 |
| `series`, `y` | only with a mouse click and more series: the series nearest to the click point and its value |

**Logarithmic scale.** With **Scale of the values** on Logarithmic the y axis is logarithmic: equal steps are equal ratios (×10 for each decade) and 0 does not exist. **Scale of the x axis (numbers)** does the same for the x axis, but only when the x are **numbers**: with dates or categories it does not count. Only values above 0 are drawn: the others are not shown and a note at the top right says how many ("N values ≤ 0 not shown"). The axis covers whole decades (1, 10, 100…); **Minimum** and **Maximum**, if above 0, fix the ends. **Labels of the log axes** chooses how to write the numbers: Prefixes (1, 10, 100, 1k, 10k, 1M) or Powers (10⁰, 10³…). It needs lilOS 1.66.0 (Charts 1.3.0); on an older lilOS the axis stays linear. See [Charts](logicstudio-charts).

## Several value axes

With **Value axes** from 2 to 4 the chart has several axes, for measures with different units or sizes (degrees and percent, voltage and current):

- **Axis 1**: inside, on the left. These are the usual properties (name, **Unit**, **Minimum**, **Maximum**, **Scale of the values**, **Decimals**): a project saved before looks the same.
- **Axis 2**: inside, on the right. **Axis 3**: outside, on the left. **Axis 4**: outside, on the right. Name, unit, minimum, maximum, scale and decimals of each one are in the properties of the axis.
- **Which series goes on which axis**: with added ports, the **Value axis** setting of the port (the gear next to the port, in the **Properties**); in the data, the `axis` field of the series, for example `[{ "name": "pressure", "axis": 2, "data": [...] }]`. A series with no indication goes on axis 1.
- An axis with **a single series** takes the colour of that series.
- The grid is only that of axis 1. The ticks of the other axes are lined up with those of axis 1 (same number of divisions, round ends), unless **Line up the ticks of the axes** is off; an axis with a minimum or a maximum set by hand is not lined up.
- **Layout of the axes**: **Overlaid** (the default) draws everything in the same box; **Stacked panels, one per axis** makes one panel per axis, all of the same height and with the same x.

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

### 1. Rain by month, two cities

```
Window "Weather"
└ Column (root)
  └ Lines  line1  Title "Rain"  Unit "mm"
```

```
[Constant · Variable (JSON): {"Jan": {"Rome": 80, "Milan": 58}, "Feb": {"Rome": 72, "Milan": 49}, "Mar": {"Rome": 61, "Milan": 70}}] value ──▶ data [Lines: Rain]
```

An object whose values are all objects is read as **category → series**: the axis has Jan, Feb, Mar and there are two lines, Rome and Milan, with the legend. The box on "Feb" says "Rome 72 mm", "Milan 49 mm".

> Mind the order of the keys: with `{"Rome": {"Jan": 80, …}, "Milan": {…}}` the categories would be Rome and Milan and the series the months. If your data is made like that, use the name → list shape: `{"Rome": [80, 72, 61], "Milan": [58, 49, 70]}` (x = 0, 1, 2) or `{"Rome": [["Jan", 80], ["Feb", 72], ["Mar", 61]], "Milan": [["Jan", 58], ["Feb", 49], ["Mar", 70]]}`.

### 2. Measures with the date, read from a file

The file `~/measures.json` contains:

```
[{"t": "2026-11-11T08:00:00Z", "v": 18.5}, {"t": "2026-11-11T09:00:00Z", "v": 19.2}, {"t": "2026-11-11T10:00:00Z", "v": 21}]
```

```
[On start (main)] pulse ──▶ read [readFile: ~/measures.json, JSON] content ──▶ data [Lines: Greenhouse]
```

The x values are ISO dates: the axis is time, with the hours in the local time of the viewer. A click on the second point sends `{"x": 1794387600000, "time": "2026-11-11T09:00:00.000Z", "values": {"Value": 19.2}, "index": 1}`.

### 3. A counter that grows, one point at a time

```
[Interval (setInterval): 2 s] pulse ──▶ up [Increment (++)] count ──▶ add point [Lines: Counter]
[Button: Start again] pressed ──▶ clear [Lines: Counter]
```

Every 2 seconds a number arrives (1, 2, 3...): the first point has x = 0, the second x = 1, and so on. The [Button](ui.button) empties the chart; the next point starts again from x = 0 (the [Increment (++)](core.increment) block instead goes on: link **pressed** also to its **reset** if you want to start from the beginning). If you close and reopen the window you see only one point, the last one: to keep the history use [Accumulate (bounded push)](coll.accumulate) and **data** (see [Charts](logicstudio-charts)).

## Accessibility and keyboard

You reach the chart with **Tab**; the arrows go from one x to the next and show the values box, **Home** and **End** go to the first and the last, **Enter** sends the point to **picked point**, **Esc** clears the choice. A screen reader reads the summary ("Rain, Line chart, 2 series (Rome, Milan), 6 points, values from 49 mm to 80 mm") and announces every x reached. **Show as a table** gives the same data in a table: one row per x, one column per series.

## See also

- [Areas](charts.area) for the area under the line, [Real time](charts.live) for scrolling values, [Sparkline](charts.spark)
- [Accumulate (bounded push)](coll.accumulate), [Increment (++)](core.increment), [Now (date and time)](core.now)
- [Charts](logicstudio-charts): the data shapes, the limits, the keyboard
