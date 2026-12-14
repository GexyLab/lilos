# Nichols chart

`ctlc.nichols` · Charts · [Control charts](logicstudio-controlcharts) · version 1

The open-loop **gain** (dB) against the **phase** (degrees), with the frequency growing along the curve, over the **closed-loop grid**: the M (magnitude) and N (phase) curves of G / (1 + G). It marks the critical points (−180°, 0 dB). Like MATLAB's `nichols` followed by `ngrid`.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** (`label`) | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** (`height`) | 60 to 2000 | 300 | The height of the drawing. |
| **Legend** (`legend`) | yes/no | yes | Shows the legend. |
| **Table view, PNG and CSV buttons** (`tools`) | yes/no | yes | The three buttons at the top right. They are not shown in the window editor. |
| **Grid** (`grid`) | yes/no | yes | The light lines of the grid. |
| **Zoom with the mouse** (`zoom`) | yes/no | yes | Wheel, drag and double click. It is off in the window editor. |
| **Frequency in** (`freqUnit`) | rad/s, Hz | rad/s | The unit of the frequencies in the box and in the tables. |
| **Closed-loop grid (M and N)** (`ngrid`) | yes/no | yes | Draws the M and N curves. |
| **M contours (dB)** (`mLevels`) | numbers separated by spaces, commas or semicolons | `6 3 1 0.5 0.25 0 -1 -3 -6 -12 -20 -40` | The levels of the closed-loop magnitude. Active only with the grid. |
| **N contours (degrees)** (`nLevels`) | numbers separated by spaces, commas or semicolons | `-1 -5 -10 -20 -30 -45 -60 -90 -120 -150 -180 -210 -240 -270 -300 -315 -330 -345 -350 -355 -359` | The levels of the closed-loop phase. Active only with the grid. |

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **responses (Frequency response)** (`data`) | any | Replaces all the systems. |
| one port for each **system** (added inputs, up to 8) | object | The response of one system; the name of the port is the name in the legend. |
| **clear** (`clear`) | pulse | Removes all the data. |
| **whole view** (`whole`) | pulse | Takes the zoom away. Hidden by default. |
| **enabled** (`enabled`), **visible** (`visible`) | yes/no | `false` turns it off or hides it. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point** (`picked`) | object | The point nearest to the click, or the one reached with the arrows and **Enter**: `series`, `w` (rad/s), `db`, `phase` (degrees), `closedLoopDb` (the closed-loop magnitude at that point) and `index`. |

## What to send to the chart

The same **responses** as the [Bode diagram](ctlc.bode), but **with the phase**: a system with no phase is not drawn. From the **response** output of [Frequency response (Bode)](ctl.response) or of [sig.response](sig.response).

## How it works

- **Axes.** Horizontal: the phase in degrees, with ticks every 90° and at least 360° wide; vertical: the gain in dB (up to ±120 dB; with the grid the axis spans at least −40 to 40 dB).
- **M contours.** For each level in dB, the curve of the points where the closed loop G / (1 + G) has that magnitude. Those above 0 dB are closed around (−180°, 0 dB) and have the label on top; the others are open and have the label near the right edge of a period.
- **N contours.** For each level in degrees, the curve where the closed loop has that phase.
- **Period.** The curves of the grid repeat every 360° of phase and cover the whole width.
- **Critical points.** A cross at (−180° + 360°·k, 0 dB).
- **Box.** Over the curve: the frequency, the gain, the phase and the **closed-loop magnitude** at that point (dB).
- **Zoom with the mouse.** Wheel, drag, Shift + drag, double click, two fingers; **+**, **−**, **0** from the keyboard.

## How to read it

The Nichols chart puts the Bode diagram in one drawing and lets you read the **closed loop directly**: where the open-loop curve crosses the M contours it gives the closed-loop magnitude at that frequency, and the highest contour it touches is the **resonance peak** (the lower, the less it oscillates). The cross at (−180°, 0 dB) is the critical point: the curve must pass it **on the right** and far away; the horizontal distance from the cross, at the 0 dB level, is the phase margin, the vertical one, at −180°, the gain margin. That is why it is used to tune a controller: raising the gain moves the curve up without changing its shape.

## Examples

### 1. The resonance peak

```
[Transfer function: 10 / (s^3 + 3 s^2 + 2 s)] system ──▶ system [Frequency response (Bode)] response ──▶ data [Nichols chart]
```

### 2. Only a few contours

In **M contours (dB)** write `3 0 -3` and in **N contours (degrees)** `-45 -90 -135`: the grid stays light.

## Accessibility and keyboard

**Tab** to reach it; the arrows move from one point to the next (the box appears), **Enter** sends the point to **picked point**, **Esc** drops the choice; **+**, **−** and **0** for the zoom. **Show as a table**: system, frequency, phase (°), gain (dB); PNG and CSV hold the same data. On an older lilOS the chart says "Needs lilOS 1.66.0 or later".

## See also

- [Bode diagram](ctlc.bode) and [Nyquist diagram](ctlc.nyquist)
- [Frequency response (Bode)](ctl.response)
- [Control charts](logicstudio-controlcharts)
