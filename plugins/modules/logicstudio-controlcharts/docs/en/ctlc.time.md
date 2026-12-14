# Time response

`ctlc.time` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The **output of one or more systems over time**: the step, impulse, initial-condition or any input response. For each response it marks the **final value**, the **settling band**, the **peak** with the overshoot, the **rise time** and the **settling time**. A discrete system is drawn in **steps**. Like MATLAB's `step` together with `stepinfo`.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Show rise, peak and settling** (`characteristics`) | yes/no | yes | Marks the characteristics of the response (see below). |
| **Settling band (% of the final value)** (`settle`) | 0.1 to 50 | 2 | The width of the band around the final value. Active only with the characteristics. |
| **Link the x with (a name shared by the charts)** (`link`) | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** (`cursors`) | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **responses (Step response…)** (`data`) | any | Replaces all the responses. |
| one port for each **system** (added inputs, up to 8) | object | The response of one system; the name of the port is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The instant chosen with a click or with the arrows and **Enter**: `t` (seconds). |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## What to send to the chart

A response `{ t, y }`: the instants `t` in seconds and the values `y` (two lists of the same length), plus, if needed, `Ts` (above 0: a discrete system, drawn in steps) and `info` (characteristics already computed: `riseTime`, `peak`, `peakTime`, `overshoot`, `settlingTime`, `final`, which take the place of those worked out by the chart). From the **response** output of [Step response](ctl.step), [Impulse response](ctl.impulse), [Initial condition response](ctl.initial) or [Response to an input (lsim)](ctl.simulate). One response, a list (also `{ name, data }`) or an object name → response; a JSON text works too.

## How it works

The characteristics are computed from the points of the response (as [Step response characteristics](ctl.stepinfo) does) and hold for a response that starts from its initial value and settles:

- **Final value**: the last point; a thin horizontal line.
- **Settling band**: a band around the final value, as wide as the chosen percentage of the distance between initial and final value. It shows for the **first** system only.
- **Peak**: the highest point (in the direction of the excursion). If it exceeds the final value by more than 0.05% it is marked with a circle; for the first system there is the text "peak … · +…%" with the overshoot.
- **Rise time**: from when the response passes 10% to when it passes 90% of the distance; a horizontal stroke at 90%, with the text for the first system.
- **Settling time**: the instant after which the response stays inside the band; a dashed vertical guide from the final value to the axis, with the text for the first system.
- **Discrete systems** (`Ts` above 0): each value is held until the next sample, so the line is in steps.
- **Box.** Over the chart: the instant and, for each system, the value at the nearest sample.
- **Zoom with the mouse.** Wheel, drag, Shift + drag, double click, two fingers; **+**, **−**, **0** from the keyboard.

With the impulse response or any other input the characteristics make no sense: turn **Show rise, peak and settling** off.

## How to read it

The step response shows how the system reacts to a sudden change of the reference. The **rise time** says how fast it is, the **overshoot** how far it goes beyond the final value (an under-damped loop rings and overshoots a lot), the **settling time** how long it takes to stay inside the band (usually 2%). A **final value** different from the step given is the steady-state error. A response that grows without stopping or oscillates more and more is an unstable system. The impulse response is the free response of the system (its modes); the initial-condition one shows how it returns to rest.

## Zoom, linked charts and cursors

**Link the x with.** Write the same name in several charts of the same window: they share the zoom and pan of x and the cursor under the mouse, and their plot boxes line up. Only charts whose x has the same kind link (time with time, numbers with numbers). It works between Lines, Areas, Scatter, Real time, Steps, Stems, Error bars, Spectrogram, [Bode diagram](ctlc.bode) and [Time response](ctlc.time).

**Cursors A and B.** With **Cursors A and B** on, a click on the chart places cursor A, the next click cursor B; a third click starts again from A. **Esc** removes them. A box shows **Δx**, **1/Δx** and the **Δ** of each series. The cursor under the mouse shows the nearest sample.

**Hidden ports.** They appear in the block only when you link them: the input **x view** (changes the part of x shown) and the outputs **x view** (when the viewer zooms or pans), **cursor** and **difference** (see the port tables).

> It needs **lilOS 1.68.0** (SDK 0.52.0). An older lilOS ignores these settings.

## Examples

### 1. The step of a closed loop

```
[Transfer function: 4 / (s^2 + 2 s + 4)] system ──▶ system [Step response] response ──▶ data [Time response]
```

You see the peak with the overshoot, the rise time and the settling time.

### 2. Two controllers side by side

Press **Add input** twice ("Kp 1" and "Kp 3"):

```
[Step response (loop with Kp 1)] response ──▶ Kp 1 [Time response]
[Step response (loop with Kp 3)] response ──▶ Kp 3 [Time response]
```

The characteristics written are those of the first system; the lines and marks of all have the colour of their system.

### 3. A discrete system

```
[Transfer function] system ──▶ system [Discretise (c2d)] system ──▶ system [Step response] response ──▶ data [Time response]
```

The response carries `Ts` and the chart draws it in steps.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one instant to the next (the box appears), **Enter** sends the instant to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: system, time (s), output; PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.66.0 or later".

## See also

- [Step response](ctl.step), [Impulse response](ctl.impulse), [Response to an input (lsim)](ctl.simulate)
- [Step response characteristics](ctl.stepinfo): the same numbers as outputs of a block
- [Pole-zero map](ctlc.pzmap) and [Root locus](ctlc.rlocus)
- [Control charts](logicstudio-controlcharts)
