# Real time

`charts.live` · Charts · [Charts](logicstudio-charts) · version 1

Lines that **scroll**: they show the last seconds (or minutes) of the values that arrive, with the present on the right edge. Every series has its own port: you link to each one the measure to follow (temperature, humidity, load...). It suits watching something while it happens.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 200 | The height of the drawing. |
| **Legend** | yes/no | yes | Shows the legend (from two series up). |
| **Unit** | text | empty | Above the axis and after every value. |
| **Decimals** | 0 to 10 | empty | Digits after the decimal point in the box and in the table. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the axis. Useful to stop the axis from "dancing". |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the axis. |
| **Points kept per series** | 10 to 100000 | 1000 | At most how many points per series (the administrator's limit also applies). |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Time shown (seconds)** | 1 to 86400 | 60 | How far back the chart shows: 60 = the last minute, 3600 = the last hour. |
| **Name of the values axis** | text (translatable) | empty | Written on axis 1 (the one inside, on the left). |
| **Value axes** | 1, 2, 3, 4 | 1 | How many value axes. See "Several value axes"; with more than one, the settings of axes 2–4 appear. |
| **Line up the ticks of the axes** | yes/no | yes | With 2 or more axes: the ticks of the other axes follow those of axis 1. |
| **Layout of the axes** | Overlaid, Stacked panels (one per axis) | Overlaid | With 2 or more axes: all in the same box, or one panel per axis, all with the same x. |
| **Axis 2 (right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 2 is inside, on the right. Only with 2 or more axes. |
| **Axis 3 (outer left)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 3 is outside, on the left. Only with 3 or more axes. |
| **Axis 4 (outer right)**: name, unit, minimum, maximum, scale, decimals | as axis 1 | empty, linear scale | Axis 4 is outside, on the right. Only with 4 axes. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale" in [Charts](logicstudio-charts). |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axes are written with the logarithmic scale. |
| **Zoom with the mouse** | yes/no | yes | Wheel, drag and double click (see "Zoom, linked charts and cursors"). |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **clear** (`clear`) | pulse | Removes all the points of all the series. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| *added series* | number | One per series: every number that arrives is a point of that series, now. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The instant the viewer clicks or presses **Enter** on. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## Added ports

The chart **has no data input**: it has one input for each series, up to **8**, of type number. They are called "series 1", "series 2"... and **the name of the port is the name of the series** (in the legend, in the box, in the table, in **picked point**). They are shown in italics on the object in the schema.

You add them from the **Properties** with **Add input**: in the window editor with the chart selected, or in the schema with its object selected. Beside each added port there are the field of its name and **Remove**. See [The object of a component](ide/components).

> Without added ports the chart has no series and stays empty ("No data").

Every added port has a **Value axis** setting (1 to 4, default 1): it picks the axis of the series. See "Several value axes".

## How it works

- **A number on a port = a point now**: the point takes as its time **the instant it arrives in the window** (the clock of the viewer's computer), not the one when the program calculated it. Numbers written as text count (`"21,5"`); everything else (texts, `true`, objects, lists) is **ignored**.
- **The scrolling**: the chart redraws by itself, from once every tenth of a second to once a second depending on the width and the **Time shown**; the right edge is always "now", the left one is "now minus the time shown". When the browser tab is hidden or the table view is open, the chart does not redraw (it resumes when you come back).
- **How many points**: the points that left the left edge go away (one stays, so that the line enters from the edge). In addition every series keeps at most **Points kept per series** points: with a value every 100 ms and **Time shown** 300 you would need 3000 points, but with the limit of 1000 you see only the last 100 seconds.
- **The value axis** adapts to the visible points only: when a high value leaves on the left, the axis goes down again. Set **Minimum** and **Maximum** to keep it still.
- **The time labels** are local times ("10:42:30"), with a round step (5 s, 10 s, 1 min...).
- **clear** empties all the series; the points after it start again from now.
- **A closed window records nothing**: the values that arrived while it was closed are not there. When you open it, the program sends it the last value of each port (if the project option **A window opened again shows the last values at once** is on): you see one point per series, "now", and from there the chart starts again. For a history that stays, use [Lines](charts.line) with ISO dates and [Accumulate (bounded push)](coll.accumulate).
- In the window editor the chart shows one minute of made-up data, still.

**Picked point** sends:

| Field | Content |
|---|---|
| `x` | the instant, in milliseconds |
| `time` | the same instant as an ISO date, for example `"2026-11-11T09:42:30.120Z"` |
| `values` | the value of each series at that instant, if there is a close one: `{"temperature": 21.4, "humidity": 63}` |
| `index` | the position of the instant among the visible ones with a value, from 0 |
| `series`, `y` | only with a mouse click and more series: the series nearest to the click and its value |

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

### 1. Temperature and humidity of the greenhouse

Add two ports and call them **temperature** and **humidity**.

```
Window "Greenhouse"
└ Column (root)
  └ Real time  live1  Title "Greenhouse now"  Time shown 300
```

```
[Interval (setInterval): 2 s] pulse ──▶ read [readFile: ~/greenhouse.json, JSON] content ──▶ object [Destructure object] temp  ──▶ temperature [Real time: Greenhouse now]
                                                                                                 humid ──▶ humidity
```

Every 2 seconds two numbers arrive and the two lines advance; you see the last 5 minutes. With temperatures around 20 and humidity around 60 the two lines are on the same axis: if you need more detail, make two charts.

### 2. The load of a service, with a still axis

```
[Interval (setInterval): 1 s] pulse ──▶ send [HTTP request (fetch): https://example.com/status] response ──▶ object [Get property: cpu] value ──▶ cpu [Real time: Load]
```

With **Minimum** 0, **Maximum** 100 and **Unit** `%` the axis stays from 0 to 100 even when the load is low. [HTTP request (fetch)](net.request) is from the [Network blocks](logicstudio-net) package: remember that it counts in the network requests per minute (120 by default), so one request per second goes over them.

### 3. Clearing when you start again

```
[Button: Reset] pressed ──▶ clear [Real time: Load]
```

The lines disappear and start again from the next value.

### 4. An Arduino on the serial port

On the Arduino: `Serial.println(analogRead(A0));`. Add a port to the chart and call it **A0**.

```
[SerialPort (COM port): COM3, 9600, one per line, Open at start] rx ──▶ A0 [Real time: Sensor]
```

Every line that arrives (`"512"`) is a number written as text, and that is fine. If the device also sends something else (`"A0=512"`), remove the rest first, for example with [Replace (replaceAll)](core.replace).

## Accessibility and keyboard

**Tab** to reach it; the arrows go from one instant to the next among the visible ones, **Enter** sends the instant to **picked point**, **Esc** clears the choice. The box shows the time with the seconds. **Show as a table**: one row per instant (Time) and one column per series; while the table is open the chart does not scroll.

## See also

- [Lines](charts.line) for data with their own dates, which stay
- [Steps](charts.step) for states (on/off) instead of numbers
- [Sparkline](charts.spark) for a small trend in a row
- [Interval (setInterval)](core.every), [Destructure object](core.decompose)
- [Charts](logicstudio-charts): the data shapes, the limits, the keyboard
