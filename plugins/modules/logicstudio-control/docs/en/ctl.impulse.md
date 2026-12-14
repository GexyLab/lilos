# Impulse response

`ctl.impulse` · Automatic control · [Automatic control](logicstudio-control) · version 1

Computes how a system **responds over time** to a **unit impulse** (a very short blow of area 1 at time 0), starting from rest. It is the «natural» response of the system: it says which modes are excited and how they die out. The result is drawn with the [Time response](ctlc.time) chart.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system (a model block or a connection). A plain number is a static gain. If an empty value arrives, the block sends nothing. The system must be **proper**. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **response** (`response`) | object | `{ kind: 'time', t, y, Ts? }`: `t` are the times in seconds (from 0) and `y` the output values. `Ts` is there only for a **discrete** system (the chart draws it as steps). It links to [Time response](ctlc.time). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Final time (s, 0: automatic)** (`tfinal`) | 0 or more | 0 | How far to compute. With 0 it is chosen automatically. |
| **Points (continuous systems)** (`points`) | 10 to 100000 | 500 | How many samples, from 0 to `tfinal` (both included). A discrete system ignores it: it has one sample for each `Ts`. |

## How it works

- The calculation is the one of the [Step response](ctl.step) (same times, same automatic final time, same handling of a delay and of a discrete system), but the input is an impulse.
- **Continuous system.** The impulse brings the initial state to `x(0) = B`; then the system evolves by itself: `y(t) = C·e^(At)·B`. If the system has a direct term `D ≠ 0`, at time 0 there is also `D·δ(t)`, which is not a number: the first value of `y` is then `NaN` (not a number).
- **Discrete system.** The impulse is a **single 1 at sample 0**; `y[k]` is the impulse response `h[k]` and `y[0] = D`.
- The values are rounded to 12 significant digits.

## A bit of theory

The **impulse response** (`impulse` in MATLAB) is `h(t) = L⁻¹{ G(s) }`: the inverse transform of the transfer function. Knowing it is enough to know the whole system, because the output for any input `u` is the convolution `y = h ∗ u`. It is the derivative of the step response. A system is stable if `h(t)` tends to 0; the area under `h` is the static gain `G(0)`.

An ideal impulse does not exist: it is the limit of an ever narrower impulse with area 1. In the computation it is replaced by the equivalent initial condition.

## Examples

### 1. Two real poles

```
[Transfer function] system ──▶ system [Impulse response] response ──▶ responses (Step response…) [Time response]
```

With `1/((s+1)(s+2))`, `tfinal` 2 and 5 points: `t = 0, 0.5, 1, 1.5, 2`, `y = 0, 0.2387, 0.2325, 0.1733, 0.1170`. These are the values of `e^(−t) − e^(−2t)`. With automatic `tfinal` the final time is 6 s (slowest pole at −1: `4 × 1.5`).

### 2. A discrete system

A [Discretise (c2d)](ctl.c2d) of `1/(s+1)` with `Ts = 0.5` (ZOH), `tfinal` 2: `y = 0, 0.3935, 0.2387, 0.1447, 0.0878`, with `Ts: 0.5`. The first value is 0 because `D = 0`.

## Errors

| Message | When |
|---|---|
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo ("The system is not proper…") | The numerator has a higher degree than the denominator. |
| Troppi punti: N, al massimo 100000 ("Too many points") | A discrete system with `tfinal/Ts` too large. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |

## See also

- [Time response](ctlc.time) to draw the response
- [Step response](ctl.step), [Initial condition response](ctl.initial) and [Response to an input (lsim)](ctl.simulate) for other inputs
- [Poles and zeros](ctl.poles) for the poles that decide how the response dies out
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
