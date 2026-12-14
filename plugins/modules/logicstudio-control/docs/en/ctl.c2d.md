# Discretise (c2d)

`ctl.c2d` · Automatic control · [Automatic control](logicstudio-control) · version 1

Turns a **continuous** system into a **discrete** one with a sampling time `Ts`, like MATLAB's `c2d`. You choose the method: zero-order hold (ZOH), Tustin (bilinear) or matched poles and zeros. Use it to design a digital controller from a continuous model, or to simulate the sampled plant.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The continuous system to discretise. A number counts as a static gain. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The discrete system, with `Ts` equal to the chosen sampling time. |
| **as text** (`text`) | text | The system written out, in `z`. Hidden by default. |
| **Exception** (`error`) | object | The system is already discrete, invalid Ts, improper system (with ZOH). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Sampling time Ts (s)** (`Ts`) | above 0 | 0.1 | The sampling step. |
| **Method** (`method`) | Zero-order hold (ZOH), Tustin (bilinear), Matched poles and zeros | ZOH | How to go from `s` to `z`. |

## How it works

- The block computes when a system arrives. A system that is **already discrete** gives an error.
- **ZOH**: the input is assumed to stay constant between samples. It is computed **exactly** with the matrix exponential: `Ad = e^(A·Ts)`, `Bd = ∫e^(Aτ)B dτ`. The system must be **proper**.
- **Tustin**: `s = (2/Ts)(z−1)/(z+1)` is substituted. It also works with improper systems.
- **Matched poles and zeros**: each pole and zero `p` becomes `e^(p·Ts)`; the gain is chosen so that the response matches the continuous one at DC (frequency 0), or at a low frequency (`10⁻³/Ts` rad/s) if there is a pole or zero at 0.
- A **delay** becomes `round(delay / Ts)` whole samples, written as `z^−n` in the denominator. A delay shorter than half a sample vanishes.
- The result does not keep the state-space matrices.

## A bit of theory

Sampling a continuous system means looking at its quantities at instants `k·Ts`. With the **ZOH**, the digital-to-analogue converter holds the value until the next sample: it is the faithful model of a digital control, and the discrete system has **exactly** the same sampled output as the continuous one for any piecewise-constant input. The poles transform as `z = e^(s·Ts)`: the left half of the `s` plane becomes the **inside of the unit circle** in `z`. **Tustin** maps the whole left half-plane into the circle, so it keeps stability, but it **warps the frequency axis**: `ω_d = (2/Ts)·atan(ω·Ts/2)`. A `Ts` too large for the dynamics (fewer than about 10 samples per period) loses information or creates instability.

## Examples

### 1. A single pole

`1 / (s + 1)` with `Ts = 0,1`:

| Method | Result |
|---|---|
| ZOH | `0.0951626 / (z − 0.904837)` |
| Tustin | `(0.047619 z + 0.047619) / (z − 0.904762)` |
| Matched poles and zeros | `0.0951626 / (z − 0.904837)` |

```
[Transfer function] system ──▶ system [Discretise (c2d)] system ──▶ system [Step response]
```

The discrete pole is `e^(−0.1) = 0.904837`. In all cases the DC gain stays 1.

### 2. An integrator with a pole

`1 / (s^2 + s)` with `Ts = 0,1`: ZOH gives `(0.00483742 z + 0.00467884) / (z^2 − 1.904837 z + 0.904837)`; with matched poles and zeros `0.00951626 / (z^2 − 1.904837 z + 0.904837)` (the zero at `z = −0.967` is absent).

### 3. A delay

`1 / (s + 1)` with delay 0.25 s and `Ts = 0,1`: the delay becomes 3 samples (2.5 rounds to 3) and the system is `0.0951626 / (z^4 − 0.904837 z^3)`.

## Errors

| Message | When |
|---|---|
| Il sistema è già discreto ("The system is already discrete") | The input already has `Ts` above 0. |
| Il tempo di campionamento deve essere positivo ("The sampling time must be positive") | **Ts** is 0 or negative. |
| Il sistema non è proprio (il numeratore ha grado più alto del denominatore): non si può simulare nel tempo ("The system is not proper (the numerator has a higher degree than the denominator): it cannot be simulated in time") | With **ZOH**, the numerator has a higher degree than the denominator (for example a PID without a filter). Try **Tustin**. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is neither a system nor a number. |

## See also

- [Transfer function](ctl.tf), to write a discrete system directly (**Ts** above 0)
- [PID controller](ctl.pid), which discretises itself with Tustin
- [Step response](ctl.step) to compare continuous and discrete
- [Frequency response (Bode)](ctl.response), up to `π/Ts` for discrete systems
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
