# Bode diagram

`ctlc.bode` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The **magnitude** and the **phase** of one or more systems against frequency, in two panels (magnitude above, phase below) with the same frequency axis, logarithmic. It marks the **stability margins**. Like MATLAB's `bode`.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing (the two panels together). |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. No: the wheel scrolls the window as usual. It is off in the window editor. |
| **Frequency in** (`freqUnit`) | rad/s, Hz | rad/s | The unit of the frequency axis, of the box and of the tables. |
| **Magnitude in** (`magnitude`) | dB, Absolute value (log axis) | dB | dB: a linear axis in decibels. Absolute value: the ratio \|G\| on a logarithmic axis. |
| **Panels** (`panels`) | Magnitude and phase, Magnitude only | Magnitude and phase | Magnitude only: the phase panel goes away and the magnitude takes the whole height. |
| **Show the stability margins** (`margins`) | yes/no | yes | Marks the gain margin and the phase margin (see below). |
| **Phase between −180° and 180°** (`wrap`) | yes/no | no | No: the phase is continuous, with no jumps of 360° (it can go below −360°). Yes: the phase is brought between −180° and 180° and the line breaks at each jump. |
| **Labels of the frequencies** (`logLabels`) | Prefixes (1k, 10k), Powers (10³) | Prefixes | How the values on the frequency axis are written. |
| **Link the x with (a name shared by the charts)** (`link`) | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** (`cursors`) | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **responses (Frequency response)** (`data`) | any | Replaces all the systems (see "What to send to the chart"). |
| one port for each **system** (added inputs, up to 8) | object | The response of one system; the name of the port is the name of the system in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

The added ports have no settings of their own (no ⚙): the colour of each system is the one of the charts' palette, in port order.

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The frequency chosen with a click, or with the arrows and **Enter**: `w` (rad/s), `f` (Hz) and `index` (the position in the first system). |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## What to send to the chart

A **response** is an object with:

- the frequencies: `w` in rad/s or `f` in Hz;
- the magnitude: `db` (decibels) or `mag` (ratio); or else the real part `re` and the imaginary part `im`, from which the chart works out magnitude and phase;
- the phase `phase` in **degrees** (with no phase there is only the magnitude panel);
- optional: `margins` (`{ gm, pm, wcg, wcp }`) and `name`.

The **response** output of [Frequency response (Bode)](ctl.response) is fine, and so is that of [Frequency response (freqz, Bode)](sig.response) of digital filters (frequencies `f` in Hz, `db`, `phase`). On the **data** input you can send one response, a list of responses (also `{ name, data }`) or an object name → response; a JSON text works too. Only frequencies above 0 are drawn, in order. If the response carries no margins, the chart works them out from its points.

## How it works

**Margins.** With **Show the margins** the chart marks, for each system:

- the **gain margin** (Gm): on the magnitude panel a segment from the curve to 0 dB (or to 1), at the frequency where the phase is −180° (plus turns of 360°), and a dashed guide across the phase panel;
- the **phase margin** (Pm): on the phase panel a segment from −180° (or the nearest multiple of 360°) to the phase, at the frequency where the magnitude is 0 dB, and a dashed guide on the magnitude.

With one system the marks are red; with several they take the system's colour. At the top right a line writes the values of the **first** system, in the form "Gain margin … dB (… rad/s) · Phase margin …° (… rad/s)". The phase margin is marked only with the phase panel. If there is no crossing (for example the phase never reaches −180°) that margin is not marked.

**Reference lines.** A line at 0 dB (not with the absolute value) and one at −180° plus multiples of 360° on the phase panel.

**Zoom with the mouse.** On the frequencies only (both panels together): **wheel**, **drag**, **Shift + drag** on a rectangle, **double click** for the whole view. On touch: two fingers. From the keyboard: **+**, **−**, **0**. The zoom is only a view.

**Box.** Over the chart a box shows, for the nearest frequency, the value of each system: magnitude (in dB or absolute) and phase.

## How to read it

The Bode diagram shows how a system treats a sine wave at each frequency: the **magnitude** tells by how much it amplifies it (20 dB = 10 times, 0 dB = the same, −20 dB = a tenth), the **phase** tells by how much it delays it. Where the magnitude drops by 20 dB per decade there is a pole (or a zero, if it rises); the phase falls by 90° for each pole. The frequency where the magnitude crosses 0 dB is the **bandwidth** of the loop: the higher it is, the faster the system.

For an open loop L(s) = C(s) G(s) the margins say how far the closed loop is from instability: the **phase margin** is how much phase is left to −180° when the magnitude is 0 dB (usually 45°–60° is wanted); the **gain margin** is by how many dB the gain can be raised before the phase touches −180° (usually more than 6 dB). Small margins mean oscillations, negative margins an unstable closed loop. A delay does not change the magnitude but makes the phase fall more and more with frequency.

## Zoom, linked charts and cursors

**Link the x with.** Write the same name in several charts of the same window: they share the zoom and pan of x and the cursor under the mouse, and their plot boxes line up. Only charts whose x has the same kind link (time with time, numbers with numbers). It works between Lines, Areas, Scatter, Real time, Steps, Stems, Error bars, Spectrogram, [Bode diagram](ctlc.bode) and [Time response](ctlc.time).

**Cursors A and B.** With **Cursors A and B** on, a click on the chart places cursor A, the next click cursor B; a third click starts again from A. **Esc** removes them. A box shows **Δx**, **1/Δx** and the **Δ** of each series. The cursor under the mouse shows the nearest sample.

**Hidden ports.** They appear in the block only when you link them: the input **x view** (changes the part of x shown) and the outputs **x view** (when the viewer zooms or pans), **cursor** and **difference** (see the port tables).

> It needs **lilOS 1.68.0** (SDK 0.52.0). An older lilOS ignores these settings.

## Examples

### 1. The open loop of a system with a controller

```
[Transfer function: 10 / (s^3 + 3 s^2 + 2 s)] system ──▶ system [Frequency response (Bode)] response ──▶ data [Bode diagram]
```

In the diagram the two margins are read as segments and in the line at the top.

### 2. Two systems side by side

Press **Add input** twice and call the ports "no controller" and "with PID". Then:

```
[Frequency response (Bode): G] response ──▶ no controller [Bode diagram]
[Frequency response (Bode): G·PID] response ──▶ with PID [Bode diagram]
```

The two curves have different colours in the legend, and the margins line is the first system's.

### 3. A digital filter

```
[IIR filter (butter, cheby1, cheby2)] coefficients ──▶ coefficients [Frequency response (freqz, Bode)] response ──▶ data [Bode diagram]
```

Set **Frequency in** to Hz and, with **Frequencies** logarithmic in the block, the curve covers the logarithmic axis well.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one frequency to the next (the box appears), **Enter** sends the frequency to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: a row per frequency with system, frequency, magnitude (dB) and phase (°). PNG and CSV hold the same data. When the chart is empty it shows the empty-chart message; on an older lilOS it says "Needs lilOS 1.66.0 or later".

## See also

- [Frequency response (Bode)](ctl.response) and [Stability margins](ctl.margins)
- [Frequency response (freqz, Bode)](sig.response)
- [Nyquist diagram](ctlc.nyquist) and [Nichols chart](ctlc.nichols): the same response on other planes
- [Control charts](logicstudio-controlcharts)
