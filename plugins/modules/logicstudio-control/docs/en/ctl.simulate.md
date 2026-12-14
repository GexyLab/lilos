# Response to an input (lsim)

`ctl.simulate` · Automatic control · [Automatic control](logicstudio-control) · version 1

Computes how a system **responds over time** to **any input** `u(t)` given as a list of values (a square wave, a ramp, a measured signal…), starting from rest. The result is drawn with the [Time response](ctlc.time) chart.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system (a model block or a connection). A plain number is a static gain. The system must be **proper**. If an empty value arrives, the block sends nothing. |
| **input u** (`input`) | any | The input, in one of these ways: a **plain list** of numbers (the time step is the **Step** setting); a **signal** `{ fs, samples }` (step `1/fs`); an object `{ t, u }` (or `{ t, y }`) with the times `t` at a **constant step** and the values. A JSON text of these also works. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **response** (`response`) | object | `{ kind: 'time', t, y, Ts? }`: `t` are the times in seconds and `y` the output. `Ts` is there only for a **discrete** system. It links to [Time response](ctlc.time). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Time step of a plain list (s)** (`dt`) | number above 0 | 0.01 | The time between one value and the next, when the input is a plain list (and, in an object `{ t, u }`, when `t` has a single value). |

## How it works

- The times are `0, h, 2h, …`: one sample for each value of the input, **always from 0**. With `{ t, u }` the step `h` is `(last t − first t)/(N − 1)`; the times must be equally spaced (tolerance 0.1 % of the step).
- The input is **held constant** between one sample and the next (zero-order hold); the continuous system is simulated exactly for this input.
- For a **discrete** system one value per sample is needed: the step is always `Ts` (if the step of the input is different, `Ts` is used) and the object carries `Ts`.
- A **delay** in the continuous system shifts the response, as in the [Step response](ctl.step): the object has one more point (`t = 0, y = 0`).
- At most 100000 values.

## A bit of theory

For a linear time-invariant system the output to an input `u` is the convolution `y = h ∗ u` with the impulse response `h`. The block computes it through state space: `x[k+1] = Ad·x[k] + Bd·u[k]`, `y[k] = C·x[k] + D·u[k]`, where `Ad = e^(A·h)` and `Bd` are exact if `u` is constant between two samples. In MATLAB it is `lsim`. It is for inputs that the step and the impulse do not cover: a square wave, a ramp, a recorded disturbance, a signal produced by the [Signals](logicstudio-signals) package.

## Examples

### 1. A list of ones

```
[Transfer function] system ──▶ system [Response to an input (lsim)] response ──▶ responses (Step response…) [Time response]
```

With `1/(s+1)`, **Step** 0.5 and `u = [1, 1, 1, 1, 1, 1]`: `t = 0, 0.5, … 2.5` and `y = 0, 0.3935, 0.6321, 0.7769, 0.8647, 0.9179`: the sampled step response.

### 2. Times and values

With the same system and the object `{ t: [0, 0.5, 1, 1.5], u: [0, 1, 0, 1] }`: `y = 0, 0, 0.3935, 0.2387`. The input is 1 between 0.5 and 1 s: the output rises to 0.3935 and then falls, because after 1 s the input is back to 0.

### 3. A signal

A signal `{ fs: 2, samples: [1, 1, 1] }` has step `1/2 = 0.5`: `t = 0, 0.5, 1`, `y = 0, 0.3935, 0.6321`.

## Errors

| Message | When |
|---|---|
| L'ingresso deve essere una lista di numeri, un segnale { fs, samples } o { t, u } ("The input must be a list of numbers, a signal { fs, samples } or { t, u }") | The input is in none of the formats above (for example a text that is not JSON, or a single number). |
| I tempi dell'ingresso devono avere passo costante ("The times of the input must have a constant step") | The times of `{ t, u }` are not equally spaced. |
| L'ingresso ha valori che non sono numeri ("The input has values that are not numbers") | A value of the input is not a number. |
| Il passo del tempo non è valido ("The time step is not valid") | The step `h` is 0 or negative (for example **Step** 0 with a plain list). |
| Troppi punti: N, al massimo 100000 ("Too many points") | The input has more than 100000 values. |
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo ("The system is not proper…") | The numerator has a higher degree than the denominator. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The `system` input is not a system. |

## See also

- [Time response](ctlc.time) to draw the response
- [Step response](ctl.step), [Impulse response](ctl.impulse) and [Initial condition response](ctl.initial) for the most common inputs
- [Signals](logicstudio-signals) to produce the input
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
