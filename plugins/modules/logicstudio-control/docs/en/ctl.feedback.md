# Feedback

`ctl.feedback` · Automatic control · [Automatic control](logicstudio-control) · version 1

**Closes the loop**: links the output of a system `G` back to its input through a return path `H`, like MATLAB's `feedback`. With negative feedback the closed-loop system is `G / (1 + G·H)`. If the return is not linked, `H = 1` (unity feedback).

## Inputs

| Port | Type | Description |
|---|---|---|
| **forward path G** (`forward`) | object | The system on the forward path. A number counts as a static gain. |
| **feedback path H (unlinked: 1)** (`back`) | object | The system on the return path. If the port is not linked, H = 1. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The closed-loop system. |
| **as text** (`text`) | text | The system written out. Hidden by default. |
| **Exception** (`error`) | object | An input is not a system, or the sampling times differ. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Feedback** (`sign`) | Negative (G / (1 + GH)), Positive (G / (1 − GH)) | Negative | The sign of the loop. |
| **Padé order (for delays in a loop)** (`pade`) | 1 to 10 | 3 | The order with which a delay in `G` or `H` is approximated (a closed loop cannot keep an exact delay). |

## How it works

- The block computes when **forward path G** has a value. If **feedback path** is linked but has no value yet, it waits.
- With `G = nG/dG` and `H = nH/dH` the result is `num = nG·dH`, `den = dG·dH ∓ nG·nH` (the sign is `+` for negative feedback, `−` for positive). Equal poles and zeros are not cancelled.
- **Delays** in `G` and `H` become Padé approximations (order in the Settings): the result has no delay.
- If **feedback path** is not linked, `H = 1` is used with the same **Ts** as `G`. The two systems must have the same **Ts**.
- The result does not keep the state-space matrices.

## A bit of theory

In the closed loop the input is `r`, the output `y` and the error `e = r − H·y`. From `y = G·e` you get `y/r = G / (1 + G·H)`. The product `L = G·H` is the **open-loop function**: the closed-loop **poles** are the roots of `1 + L(s) = 0`, and they move with the gain (see the [Root locus](ctl.rlocus)). **Negative** feedback reduces the sensitivity to disturbances and plant variations; **positive** feedback (`1 − G·H`) usually destabilises. The closed-loop **DC gain** with `H = 1` is `G(0)/(1 + G(0))`: the steady-state error to a step is `1/(1 + G(0))`, and it vanishes only if `G` has an integrator.

## Examples

### 1. Unity feedback

`G = 30 / ((s+1)(s+2)(s+3))`, return not linked: the closed loop is `30 / (s^3 + 6 s^2 + 11 s + 36)`, with **DC gain 0.8333** (= 30/36).

```
[Transfer function: G] system ──▶ forward path G [Feedback] system ──▶ system [Step response]
```

### 2. With a return path

The same `G` and `H = 1 / (s+5)` on the return: `(30 s + 150) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 60)`.

### 3. Positive feedback

The same `G` with **Feedback: Positive**: `30 / (s^3 + 6 s^2 + 11 s − 24)`. The denominator has a negative coefficient, so there is an unstable pole.

### 4. A loop with a delay

`G = 1 / (s + 1)` with a [Delay](ctl.delay) of 0.5 s, **Padé order** 1: the closed loop is `(−s + 4) / (s^2 + 4 s + 8)`.

## Errors

| Message | When |
|---|---|
| Il sistema di andata deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The forward system must be a system") | **forward path G** is neither a system nor a number. |
| Il sistema di ritorno deve essere un sistema (da un blocco …) ("The return system must be a system") | The same for **feedback path H**. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) ("The two systems have different sampling times") | The two **Ts** do not match. |

## See also

- [Series](ctl.series) to get the open-loop function
- [Stability margins](ctl.margins) and [Root locus](ctl.rlocus) to study the loop
- [Step response](ctl.step) to see what the closed loop does
- [Delay](ctl.delay), for the Padé approximation
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
