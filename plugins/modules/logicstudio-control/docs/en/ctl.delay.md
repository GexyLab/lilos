# Delay

`ctl.delay` · Automatic control · [Automatic control](logicstudio-control) · version 1

Adds a **pure delay** (dead time) `e^(−sτ)` to a system. The delay can stay **exact** (the frequency and time responses understand it) or be replaced by a **Padé approximation**, a rational function that lets you use it everywhere.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system to add the delay to. A number counts as a static gain. |
| **delay (s)** (`time`) | number | The delay in place of the one in the Properties. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system with the delay. |
| **as text** (`text`) | text | The system written out, for example `1 / (s + 1) · e^(−0.5 s)`. Hidden by default. |
| **Exception** (`error`) | object | Invalid system or negative delay. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Delay (s)** (`time`) | 0 or more | 0.1 | The delay to add, in seconds. |
| **Kind** (`mode`) | Exact (e^−sτ), Padé approximant | Exact | Whether to keep the delay as it is or replace it with a rational function. |
| **Padé order** (`pade`) | 1 to 10 | 3 | The order of the approximation. Shown only with the kind **Padé approximant**. |

## How it works

- The block computes when a system arrives. The delay **adds** to the one the system already has.
- **Exact**: the system has `delay` equal to the delay. [Frequency response](ctl.response) and the time responses treat it without approximation. [Series](ctl.series) adds delays; [Parallel](ctl.parallel) and [Feedback](ctl.feedback) approximate it with Padé.
- **Padé approximant**: the delay disappears and a rational function takes its place, with as many poles and zeros as the order, magnitude 1 and a phase close to that of the delay at low frequencies. The result has no delay and can be used everywhere, also in the [Root locus](ctl.rlocus).
- In a **discrete** system the delay is always in **whole samples**: `round(delay / Ts)` samples, written as `z^−n` in the denominator. A delay shorter than half a sample leaves no delay. The kind does not matter.
- The result does not keep the state-space matrices.

## A bit of theory

A dead time `τ` (fluid carried along a pipe, a conveyor belt, a network) has transfer function `e^(−sτ)`: magnitude 1 at every frequency and phase `−ωτ`, which falls linearly and can eat the **phase margin**. It is not rational, so it has no finite number of poles and zeros. The **Padé approximant** of order `N` has the form `(Σ (−1)ᵏ cₖ (τs)ᵏ) / (Σ cₖ (τs)ᵏ)`, with `cₖ = (2N−k)! N! / ((2N)! k! (N−k)!)`: its magnitude is exactly 1 on the imaginary axis and its phase is very close to `−ωτ` for small `ωτ`. The zeros in the right half-plane, which make the system **non-minimum phase**, are the price of the approximation.

## Examples

### 1. An exact delay

`1 / (s + 1)` with delay 0.5: the system shown as text is `1 / (s + 1) · e^(−0.5 s)`.

```
[Transfer function] system ──▶ system [Delay] system ──▶ system [Frequency response (Bode)]
```

### 2. Padé of order 2

The same with **Kind: Padé approximant** and order 2: `(s^2 − 12 s + 48) / (s^3 + 13 s^2 + 60 s + 48)`, that is `1/(s+1)` times `(s² − 12s + 48)/(s² + 12s + 48)`. With order 1: `(−s + 4) / (s^2 + 5 s + 4)`.

### 3. In a discrete system

A discrete system with Ts 0.1 and a delay of 0.25 s (3 samples, because 2.5 rounds to 3): `0.0952 / (z^4 − 0.9048 z^3)` if the system was `0.0952 / (z − 0.9048)`.

## Errors

| Message | When |
|---|---|
| Il ritardo deve essere positivo o zero ("The delay must be positive or zero") | The delay (port or Properties) is negative or not a number. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The **system** input is neither a system nor a number. |

## See also

- [Transfer function](ctl.tf), which also has a **Delay** field
- [Feedback](ctl.feedback) and [Parallel](ctl.parallel), which approximate delays with Padé
- [Frequency response (Bode)](ctl.response) to see the phase falling
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
