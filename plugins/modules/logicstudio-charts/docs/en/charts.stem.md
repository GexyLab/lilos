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

The Stems have no **Points kept per series**.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **values or points {x, y}** (`data`) | any | Replaces all the data. Accepted shapes: see below. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |

There is no **add point**: to change a value send the whole list on **data**.

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The stem the viewer clicks or presses **Enter** on: `series`, `x` and `y`. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |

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
