# Spectrogram

`charts.spectrogram` · Charts · [Charts](logicstudio-charts) · version 1

Shows **how the energy of a signal changes over time at the various frequencies**: time runs from left to right, frequency from the bottom to the top, and the colour says how strong each frequency is at each moment, in dB. Above it, if you want, there is the **waveform** of the signal. It suits a voice, a rising whistle, an engine changing speed, a phone key. It needs lilOS 1.66.0 or later.

The chart **does not compute** the spectrum: it receives it already computed, for example from the [Spectrogram (STFT)](sig.spectrogram) block, which has an output made for it.

## How to read it

- **Time is horizontal** (in seconds), **frequency is vertical** (in Hz), **the colour is the power** in dB: the lighter and warmer the colour, the stronger that frequency is at that moment. The colour bar on the right says which dB those colours are.
- A steady tone is a **horizontal line**; a rising whistle (chirp) is a **diagonal**; a sharp click is a **vertical line** covering many frequencies; a vowel is a group of horizontal lines (the harmonics) with stronger zones (the formants).
- **The dB range** decides how much of the floor you see: the lightest colour is the **Maximum** (empty: the highest value of the data) and the darkest is the Maximum minus the **Range shown** (80 dB by default). Lower values get the darkest colour. A small range makes only the strong parts stand out; a large one shows weak noise too.
- **The frequency scale**: **Linear** divides the axis in equal parts of Hz; **Logarithmic** gives every octave the same space (useful for music and for signals going from a few tens of Hz to many kHz); **Mel** follows how the ear hears pitch (`2595·log10(1 + f/700)`): it suits speech, because it gives more room to the low frequencies, where the ear tells pitches apart best.
- **The colours**: **Magma** (the default), **Viridis** and **Cividis** read well also with the common forms of colour blindness; **Turbo** has more shades but is less safe for colour blindness, like **Hot** (from black to white through red and yellow); **Cool–warm** goes from blue to red through grey (diverging: useful when the middle of the scale matters); **Grey** goes from black to white.
- **The waveform** above shows the signal itself (amplitude over time), on the same time axis: so you can see which moment each patch of colour belongs to.

## Properties

| Property | Values | Default | Description |
|---|---|---|---|
| **Title** | text (translatable) | empty | Written above the chart; it also names the PNG and CSV files. |
| **Height (px)** | 20 to 2000 | 320 | The height of the drawing. With the waveform, this takes about 28% of the height. |
| **Table view, PNG and CSV buttons** | yes/no | yes | The three buttons at the top right. |
| **Frequency scale** | Linear, Logarithmic, Mel (as we hear) | Linear | How the frequencies are laid out on the vertical axis. |
| **Range shown (dB under the maximum)** | 10 to 300 | 80 | How many dB under the maximum have a colour; below that, the darkest colour. |
| **Maximum (dB, empty: automatic)** | number | empty | The dB value that gets the lightest colour. Empty: the highest value of the data. |
| **Colours** | Magma, Viridis, Cividis, Turbo, Cool–warm, Hot, Grey | Magma | The colour map. |
| **Colour bar** | yes/no | yes | The bar on the right with the dB. |
| **Waveform above (when the signal is linked)** | yes/no | yes | Draws the signal above the spectrogram, if it has arrived. |
| **Lowest frequency (Hz, empty: all)** | number from 0 | empty | Cuts the frequencies below this value. |
| **Highest frequency (Hz, empty: all)** | number | empty | Cuts the frequencies above this value. |
| **Real time: new columns at the right, scrolling** | yes/no | no | See "Real time". |
| **Time shown in real time (s)** | 0.1 to 3600 | 10 | How many seconds you see. Only active with real time. |
| **Zoom with the mouse** | yes/no | yes | Wheel, drag and double click (see below). |
| **Link the x with (a name shared by the charts)** | text | empty | Charts in the same window with the same name share zoom, pan and cursor. Empty: not linked. |
| **Cursors A and B (click on the chart)** | yes/no | no | A click places cursor A, the next one cursor B. See "Zoom, linked charts and cursors". |

The Spectrogram has no **Legend**, **Unit**, **Decimals** or **Points kept**.

## Ports of its object in the schema

### Inputs

| Port | Type | Description |
|---|---|---|
| **spectrogram (Spectrogram STFT)** (`spectrogram`) | object | The spectrogram: times, frequencies and dB. Accepted shapes: see below. |
| **signal (the waveform above)** (`signal`) | any | The signal to draw above: `{ fs, t0, samples }` or a list of numbers. |
| **clear** (`clear`) | pulse | Removes the spectrogram and the signal. |
| **whole view** (`whole`) | pulse | Removes the zoom. Hidden by default: show it with the eye in Properties. |
| **enabled** (`enabled`) | yes/no | `false` makes it lighter and turns it off. |
| **visible** (`visible`) | yes/no | `false` hides it. |
| **x view {min, max} (null: whole)** (`viewX`) | object | Sets the part of x shown: `{min, max}` with numbers or ISO dates; `null`: all of it. Hidden in the block until it is linked. |

### Outputs

| Port | Type | Description |
|---|---|---|
| **picked point (time, frequency, dB)** (`picked`) | object | The cell the viewer clicks: `t` (seconds), `f` (Hz) and `db`. |
| **Exception** (`error`) | object | Like every block; nothing goes through it today. |
| **x view {min, max}** (`viewX`) | object | When the viewer zooms or pans: `{min, max}` (dates as ISO text); `null`: whole view. Hidden in the block until it is linked. |
| **cursor {cursor, x, values}** (`cursor`) | object | At every click with the cursors on: `{cursor: 'A' or 'B', x, values: {series: value}}`. Hidden in the block until it is linked. |
| **difference A–B {dx, dy}** (`difference`) | object | When both cursors are placed: `{a, b, dx, dy: {series: Δ}}`, with `dx` = B − A (in seconds on a time axis) and `dy` the difference of each series. Hidden in the block until it is linked. |

## How it works

**The spectrogram** on **spectrogram** has this shape:

```
{"x": [times in seconds], "y": [frequencies in Hz], "z": [one row per frequency, each with one dB value per time]}
```

The names `times`, `frequencies` and `values` are also accepted in place of `x`, `y` and `z`, and so is a JSON text of such an object. Rules:

- `z` must have **one row for each frequency**; otherwise the chart ignores it.
- If the frequencies arrive **from the highest to the lowest**, the chart turns them around by itself (and turns the rows too): the low ones are always at the bottom.
- A value that is not a number leaves the cell empty.
- The object may also carry a `signal` field (as below): it is the waveform.

An empty value (`null`) on the input is ignored; to empty the chart use **clear**.

**The signal** on **signal** is `{ fs, t0, samples }` (sampling rate in Hz, time of the first sample in seconds, samples). A **plain list of numbers** counts as a signal at **1000 Hz** starting from 0. The waveform has the amplitude from −maximum to +maximum of the samples, and for each column of pixels it shows the minimum and the maximum of the samples that fall there: even with millions of samples the drawing stays light. The signal and the spectrogram can arrive **in any order**: each redraws the chart together with the other.

**If only the signal arrives** (no spectrogram), the chart shows only the waveform, at full height: the chart does not compute any spectrum. To get one, pass the signal through [Spectrogram (STFT)](sig.spectrogram).

**Time**: the axis goes from the start of the first column (half a step before its time) to the end of the last; if there is a signal too, it covers it as well.

**Frequencies**: the axis goes from half a step under the first frequency to half a step over the last, and **Lowest frequency** and **Highest frequency** narrow it. With the **Logarithmic** scale 0 has no place: the axis starts from half of the first frequency above 0 (or from **Lowest frequency**, if it is higher). With the **Mel** scale the labels are round frequencies (0, 50, 100, 200, 300, 500, 700, 1000, 1500, 2000… Hz), chosen so that they stay apart.

**The colour** of each point depends on the dB: from the Maximum minus the Range (the darkest) to the Maximum (the lightest). Each pixel takes the nearest time column and frequency row, with no blending: you see the real cells.

**Real time.** With **Real time** on, the chart does not get replaced but **grows at the right** and scrolls:

- every value on **spectrogram** adds its columns at the end (columns with a time already shown are skipped; if the frequencies change, it starts again from scratch);
- every value on **signal** (a `{ fs, t0, samples }` block) extends the waveform, **if it starts where the previous one ended** (with the same fs); if not, the waveform starts again from that block. A plain list always counts as a signal starting from 0: it does not attach to the previous one, so in real time use `{ fs, t0, samples }` blocks;
- only the last **Time shown** seconds are kept, and the time axis ends on the last column.

In the window editor real time is off and the chart shows made-up data (a fake voice, with its waveform).

**Zoom with the mouse.** **Wheel**: zooms around the pointer. **Drag**: moves the view. **Shift + drag**: zooms into the drawn rectangle. **Double click**, **whole view** or the button of the "Zoom ×…" label: back to everything. On touch: two fingers. From the keyboard, with the chart selected: **+**, **−** and **0**. The zoom is only a view: it does not change the Properties.

**Picked point** sends an object with `t`, `f` and `db`: the time, the frequency and the value of the cell you click. Moving the mouse over it, a box shows the same three values (time in s, frequency in Hz, value in dB) and a line marks the time.

**Old lilOS.** A lilOS older than 1.66.0 does not know this chart: in its place you see "Needs lilOS 1.66.0 or later".

## Zoom, linked charts and cursors

**Link the x with.** Write the same name in several charts of the same window: they share the zoom and pan of x and the cursor under the mouse, and their plot boxes line up. Only charts whose x has the same kind link (time with time, numbers with numbers). It works between Lines, Areas, Scatter, Real time, Steps, Stems, Error bars, Spectrogram, [Bode diagram](ctlc.bode) and [Time response](ctlc.time).

**Cursors A and B.** With **Cursors A and B** on, a click on the chart places cursor A, the next click cursor B; a third click starts again from A. **Esc** removes them. A box shows **Δx**, **1/Δx** and the **Δ** of each series. The cursor under the mouse shows the nearest sample.

**Hidden ports.** They appear in the block only when you link them: the input **x view** (changes the part of x shown) and the outputs **x view** (when the viewer zooms or pans), **cursor** and **difference** (see the port tables).

> It needs **lilOS 1.68.0** (SDK 0.52.0). An older lilOS ignores these settings.

## Examples

### 1. A tone over time

```
Window "Analysis"
└ Column (root)
  └ Spectrogram  sp1  Title "Tone"  Highest frequency 200
```

```
[Oscillator (waveform generator)] signal ──▶ signal [Spectrogram (STFT)] spectrogram (for the Spectrogram chart) ──▶ spectrogram [Spectrogram: Tone]
[Oscillator (waveform generator)] signal ──▶ signal [Spectrogram: Tone]
```

The oscillator (a 100 Hz sine, fs 1000 Hz) sends the signal both to the STFT block and to the chart. The block computes the spectrum and sends it on **spectrogram**; the signal arrives on **signal** and becomes the waveform above. In the chart you see a bright horizontal line at 100 Hz, with the waveform at the top. A click on the line sends `t`, `f` (close to 100 Hz) and `db`.

### 2. A rising whistle, with the Mel scale

```
[Chirp (scipy.signal.chirp)] signal ──▶ signal [Spectrogram (STFT)] spectrogram (for the Spectrogram chart) ──▶ spectrogram [Spectrogram: Whistle]
```

With **Frequency scale** on Mel and **Colours** on Viridis, a chirp going from 50 to 400 Hz draws a rising diagonal, with the low frequencies wider. Set **Range shown** to 40 to make only the strong part stand out.

### 3. Only the signal

```
[Oscillator (waveform generator)] signal ──▶ signal [Spectrogram: Test]
```

Without a spectrogram the chart shows only the waveform: it is useful to check that the signal arrives right before computing the spectrum.

### 4. In real time

```
[Oscillator (waveform generator)] signal ──▶ signal [Spectrogram (STFT)] spectrogram (for the Spectrogram chart) ──▶ spectrogram [Spectrogram: Live]
[Oscillator (waveform generator)] signal ──▶ signal [Spectrogram: Live]
```

With **Real time** on and **Time shown** 10, every window of the oscillator (with **Time goes on** on) extends both the columns and the waveform at the right; the chart keeps the last 10 seconds.

## Accessibility and keyboard

You reach the chart with **Tab**; **+**, **−** and **0** zoom. The arrows do not move from cell to cell: to read the values use the mouse (box and **picked point**) or **Show as a table**, which gives a row for each time and a column for each frequency.

## See also

- [Spectrogram (STFT)](sig.spectrogram) to compute the spectrogram
- [Heat map](charts.heatmap) for a grid of values without axes in Hz and seconds
- [Lines](charts.line) with a logarithmic scale for a spectrum in dB
- [Charts](logicstudio-charts): the shapes of the data, the limits, the keyboard
