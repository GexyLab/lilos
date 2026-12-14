# Box plot

`charts.box` · Charts · [Charts](logicstudio-charts) · version 1

A **box** for each group of values, summing up how they are distributed: where the central half of the values lies, where the middle value is, how far the rest spreads and which values are out of the ordinary. It is for comparing several groups of measures (the zones of a greenhouse, the shifts of a line, the lots of a supplier). It needs lilOS 1.66.0 or later.

## How to read it

- The **box** goes from the **first quartile (Q1)** to the **third quartile (Q3)**: inside is the central half of the values. Its height is the **interquartile range (IQR = Q3 − Q1)**.
- The **line inside the box** is the **median**: half of the values are below it, half above.
- The **whiskers** (the lines above and below, with a dash at the end) reach the lowest and the highest value that are **not outliers**.
- The **dots beyond the whiskers** are the **outliers**: a value is an outlier if it lies more than **1.5 times the IQR** below Q1 or above Q3.
- A **diamond** in the box, if **Mark the mean** is on, is the arithmetic mean.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 240 | The height of the drawing, in pixels. |
| **Legend** | yes/no | yes | Shows the legend (only from two groups up). |
| **Unit** | text | empty | Written above the axis and after every value. |
| **Decimals** | 0 to 10 | empty | The digits after the decimal point in the values box and in the table. |
| **Minimum (empty: automatic)** | number | empty | The value at the bottom of the axis. With the logarithmic scale it counts only when greater than 0. |
| **Maximum (empty: automatic)** | number | empty | The value at the top of the axis. With the logarithmic scale it counts only when greater than 0. |
| **Colours** | `standard`, `blue` | `standard` | 8 different colours, or 6 shades of blue. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Scale of the values** | Linear, Logarithmic | Linear | See "Logarithmic scale". |
| **Labels of the log axes** | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the numbers of the axis are written with the logarithmic scale. |
| **Whiskers (IQR, 0: minimum and maximum)** | 0 to 10 | 1.5 | How many times the IQR the whiskers may extend beyond the box. 0: the whiskers reach the minimum and the maximum, and there are no outliers. |
| **Mark the mean** | yes/no | no | A diamond at the mean of each group. |
| **Show every value** | yes/no | no | A small dot for each value, beside the box. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **groups of values (name → list)** (`data`) | any | Replaces all the data. Accepted shapes: see below. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked box** (`picked`) | object | The box the viewer clicks or presses **Enter** on: `series`, `min`, `q1`, `median`, `q3`, `max`, `mean`, `outliers` (the list) and `n`. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |

## How it works

**The shapes of the data**:

| Data | Result |
|---|---|
| `{"North": [12, 15, 14], "South": [9, 11, 30]}` | one box per key |
| `[{"name": "North", "data": [12, 15, 14]}, {"name": "South", "data": [9, 11, 30]}]` | one box per element (also with `color`) |
| `[12, 15, 14, 9]` | a single box |
| `[{"name": "North", "min": 9, "q1": 11, "median": 12, "q3": 14, "max": 16}]` | boxes **already computed**: every element must have `median`; you may also give `outliers` (a list), `mean`, `n` and `color` |
| a JSON text of one of these | as the shape it contains |

With boxes already computed the chart does no calculation and the **Whiskers** property does not count. Groups without a name are called 1, 2, 3… Values that are not numbers are ignored (numbers written as text count).

**How the quartiles are computed.** The values of a group are put in increasing order. The quantile `q` (0.25 for Q1, 0.5 for the median, 0.75 for Q3) lies at position `(n − 1)·q`, counting from 0; if the position falls between two values, the result is **linearly interpolated** between the two closest ones: it is the method of numpy and Excel (`QUARTILE.INC`). For example, with the ten values 1, 2, 3, 4, 5, 6, 7, 8, 9, 40:

| Measure | Position | Value |
|---|---|---|
| Q1 | 9·0.25 = 2.25 | 3 + 0.25·(4 − 3) = **3.25** |
| Median | 9·0.5 = 4.5 | 5 + 0.5·(6 − 5) = **5.5** |
| Q3 | 9·0.75 = 6.75 | 7 + 0.75·(8 − 7) = **7.75** |

**Whiskers and outliers.** IQR = Q3 − Q1 = 4.5. With **Whiskers** 1.5 the limits are `Q1 − 1.5·IQR = −3.5` and `Q3 + 1.5·IQR = 14.5`. The whiskers reach the **actual value** that is lowest and highest inside the limits (here 1 and 9, not −3.5 and 14.5); the 40, outside the limits, is an **outlier** and is drawn as a dot. With **Whiskers** 0 there are no limits: the whiskers reach 1 and 40 and there are no dots.

**The mean** is the sum divided by the number of values (here 8.5), and it shows only with **Mark the mean** (a diamond).

**Logarithmic scale.** With **Scale of the values** on Logarithmic the axis covers the whole decades around the values, and **Minimum** and **Maximum** count only when greater than 0. The quartiles are computed on the real values, as always. A box with a value ≤ 0 among minimum, quartiles and maximum is drawn cut at the bottom of the axis and a note at the top right counts it ("One value ≤ 0 not shown", "2 values ≤ 0 not shown"…): the note counts the **boxes**, not the single values. Outliers ≤ 0 are not drawn. It needs lilOS 1.66.0.

**Zoom with the mouse.** Wheel, drag, **Shift + drag**, double click for the whole view, two fingers on touch, **+**, **−** and **0** from the keyboard: as in the [Cartesian plane](cart.plane).

**Picked box** sends `series` (the name of the group), `min`, `q1`, `median`, `q3`, `max` (the ends of the whiskers), `mean`, `outliers` (the list of the outliers) and `n` (how many values). Moving the mouse over it, a box shows maximum, third quartile, median, first quartile, minimum, mean and count (if present) and how many outliers.

## Examples

### 1. Temperatures of three zones

```
Window "Greenhouse"
└ Column (root)
  └ Box plot  bx1  Title "Temperatures"  Unit "°C"  Mark the mean
```

```
[Constant · Variable (JSON): {"North": [20.1, 21.5, 22, 20.8, 21.2, 35], "Centre": [22.4, 23, 22.8, 23.5, 22.9, 23.1], "South": [24, 25.2, 24.8, 25, 24.5, 24.9]}] value ──▶ data [Box plot: Temperatures]
```

Three boxes with the legend. The 35 of the North zone lies beyond the limit `Q3 + 1.5·IQR` and appears as a dot outside the whisker; with **Show every value** you would see all the other small dots too.

### 2. Boxes already computed

```
[Constant · Variable (JSON): [{"name": "Lot 1", "min": 9, "q1": 11, "median": 12, "q3": 14, "max": 16, "n": 120}]] value ──▶ data [Box plot: Lots]
```

If the quartiles come from a database, the chart draws the box as it is: the median is 12, the box goes from 11 to 14, the whiskers from 9 to 16. The box also says "Count 120".

### 3. A single box from a list

```
[readFile: ~/times.json, JSON] content ──▶ data [Box plot: Times]
```

If the file contains a list of numbers, the chart draws a single box (without a name). To compare several groups use an object name → list.

## Accessibility and keyboard

You reach the chart with **Tab**; the arrows go from one box to the next, **Home** and **End** go to the first and the last, **Enter** sends the box to **picked box**, **Esc** clears the choice. **Show as a table** gives a row per box: name, minimum, first quartile, median, third quartile, maximum, mean, count and number of outliers.

## See also

- [Histogram](charts.histogram) to see the distribution of a single measure class by class
- [Error bars](charts.errorbar) for averages with their uncertainty
- [Charts](logicstudio-charts): the shapes of the data, the limits, the keyboard
