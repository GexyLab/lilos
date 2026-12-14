# Parallel

`ctl.parallel` · Automatic control · [Automatic control](logicstudio-control) · version 1

Puts **two systems on the same input** and adds (or subtracts) their outputs, like MATLAB's `parallel`: `G = G₁ + G₂` or `G₁ − G₂`. Use it for example for a controller with separate branches (proportional plus integral) or for a compensation path.

## Inputs

| Port | Type | Description |
|---|---|---|
| **first** (`a`) | object | The first system. A number counts as a static gain. |
| **second** (`b`) | object | The second system. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The sum or difference system. |
| **as text** (`text`) | text | The system written out. Hidden by default. |
| **Exception** (`error`) | object | An input is not a system, or the sampling times differ. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Sign** (`sign`) | Sum (a + b), Difference (a − b) | Sum | Whether the outputs add or the second is subtracted from the first. |
| **Padé order (for delays in a loop)** (`pade`) | 1 to 10 | 3 | The order of the delay approximation, used only if the two systems have **different delays**. |

## How it works

- The block computes only when **both** inputs have a value.
- With denominators `d₁` and `d₂`: `num = num₁·d₂ ± num₂·d₁`, `den = d₁·d₂`. Equal poles and zeros are not cancelled.
- With the **same delay** in both systems the delay is kept exact and passes to the result. With **different** delays (even just one) both are approximated with a Padé of that order and the result has no delay.
- Both systems must have the same **Ts**.
- The result does not keep the state-space matrices.

## A bit of theory

Two blocks fed by the same input, with the outputs added, have `G(s) = G₁(s) ± G₂(s)`. Adding transfer functions needs the common denominator, so **the order of the result is the sum of the orders**, unless there are common poles. A PI as a proportional in parallel with an integrator is the simplest example. A non-rational delay cannot be added to a rational function: that is why Padé is used when the delays differ.

## Examples

### 1. Sum

`G₁ = 30 / ((s+1)(s+2)(s+3))` and `G₂ = 1 / (s+5)`: the sum is `(s^3 + 6 s^2 + 41 s + 156) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

```
[Transfer function: G₁] system ──▶ a [Parallel] system ──▶ system [Frequency response (Bode)]
[Transfer function: G₂] system ──▶ b [Parallel]
```

### 2. Difference

With **Sign: Difference (a − b)** the same two systems give `(−s^3 − 6 s^2 + 19 s + 144) / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

## Errors

| Message | When |
|---|---|
| Il primo sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The first system must be a system") | The **first** input is neither a system nor a number. |
| Il secondo sistema deve essere un sistema (da un blocco …) ("The second system must be a system") | The same for the **second** input. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) ("The two systems have different sampling times") | The two **Ts** do not match. |

## See also

- [Series](ctl.series) and [Feedback](ctl.feedback), the other connections
- [Delay](ctl.delay), for the Padé approximation
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
