# Step response

`ctl.step` · Automatic control · [Automatic control](logicstudio-control) · version 1

Computes how a system **responds over time** when the input jumps from 0 to 1 all at once (the **unit step**), starting from rest. The result is a list of times and values, ready for the [Time response](ctlc.time) chart and the [Step response characteristics](ctl.stepinfo) block.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system (a model block or a connection). A plain number is a static gain. If an empty value arrives, the block sends nothing. The system must be **proper** (numerator degree not above the denominator degree). |

## Outputs

| Port | Type | Description |
|---|---|---|
| **response** (`response`) | object | `{ kind: 'time', t, y, Ts? }`: `t` are the times in seconds (from 0) and `y` the output values, of the same length. `Ts` is there only for a **discrete** system: the chart then draws the response as steps. It links to [Time response](ctlc.time) and to [Step response characteristics](ctl.stepinfo). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Final time (s, 0: automatic)** (`tfinal`) | 0 or more | 0 | How far to compute. With 0 it is chosen automatically. |
| **Points (continuous systems)** (`points`) | 10 to 100000 | 500 | How many samples, from 0 to `tfinal` (both included). A discrete system ignores it: it has one sample for each `Ts`. |

## How it works

- The system is brought to **state space** (if it comes from the [State space](ctl.ss) block its matrices are used, otherwise the controllable canonical form) and simulated **exactly** for a piecewise-constant input: in continuous time the samples are equally spaced, with step `tfinal/(points − 1)`.
- **Automatic final time.** For each pole with a negative real part `4/(ζ·ωn)` is taken (about 4 time constants) and the slowest wins; an undamped or unstable pole (but not one at the origin) counts 10 periods of its oscillation. The result is multiplied by 1.5 and the delay is added. With no useful poles it is 10 s (50 `Ts` in discrete time). For a discrete system the final time is at least `10·Ts`.
- A **discrete** system has one sample every `Ts`: `N = ⌊tfinal/Ts⌋ + 1` samples, and the object carries `Ts`.
- A **delay** in the continuous system shifts the whole response: the output is 0 up to the delay. The object has one more point (`t = 0, y = 0`) and the other times are shifted by the delay, so the last time is `tfinal` plus the delay. In a discrete system the delay is already a whole number of samples.
- The values are rounded to 12 significant digits.

## A bit of theory

The **step response** (`step` in MATLAB) is the output `y(t) = L⁻¹{ G(s)/s }`. It shows the speed and the damping of the system at a glance: the **final value** is the static gain `G(0)`; the **overshoot**, the **rise time** and the **settling time** can be read on the curve (see [Step response characteristics](ctl.stepinfo)).

For a second-order system `ωn²/(s² + 2ζωn·s + ωn²)` with `0 < ζ < 1` the response is `1 − e^(−ζωn·t)/√(1−ζ²) · sin(ωd·t + φ)`, with `ωd = ωn·√(1−ζ²)`: it oscillates around 1 at the frequency `ωd` with an envelope that dies out like `e^(−ζωn·t)`.

## Examples

### 1. Second order

```
[Transfer function] system ──▶ system [Step response] response ──▶ responses (Step response…) [Time response]
```

With `4/(s^2 + 1.2 s + 4)` (ζ = 0.3, ωn = 2), `tfinal` 1 and 11 points: `t = 0, 0.1, … 1` and `y = 0, 0.019, 0.073, 0.156, 0.261, 0.381, 0.512, 0.646, 0.778, 0.904, 1.019`. With automatic `tfinal` (10 s) and 500 points, the last value is `0.9974`.

### 2. A discrete system

A [Discretise (c2d)](ctl.c2d) of `1/(s+1)` with `Ts = 0.5` (ZOH) and `tfinal` 2 gives `t = 0, 0.5, 1, 1.5, 2`, `y = 0, 0.3935, 0.6321, 0.7769, 0.8647` and `Ts: 0.5`. These are exactly the values of `1 − e^(−t)` at the sampling instants.

### 3. With a delay

`1/(s+1)` after a 0.5 s [Delay](ctl.delay), `tfinal` 2 and 5 points: `t = 0, 0.5, 1, 1.5, 2, 2.5`, `y = 0, 0, 0.3935, 0.6321, 0.7769, 0.8647`. The output starts at 0.5 s.

## Errors

| Message | When |
|---|---|
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo ("The system is not proper…") | The numerator has a higher degree than the denominator (for example `s^2/(s+1)`). |
| Troppi punti: N, al massimo 100000 ("Too many points") | A discrete system with `tfinal/Ts` too large. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |

## See also

- [Time response](ctlc.time) to draw the response
- [Step response characteristics](ctl.stepinfo) to read rise, peak and settling
- [Impulse response](ctl.impulse), [Initial condition response](ctl.initial) and [Response to an input (lsim)](ctl.simulate) for other inputs
- [Feedback](ctl.feedback) for the response of a closed loop
- [Poles and zeros](ctl.poles) for the poles that decide the shape of the response
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
