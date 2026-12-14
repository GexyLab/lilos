# Series

`ctl.series` · Automatic control · [Automatic control](logicstudio-control) · version 1

Puts **two systems one after the other**: the output of the first is the input of the second. The total transfer function is the **product** of the two, like MATLAB's `series`. Use it to put the controller in front of the plant and get the open-loop function.

## Inputs

| Port | Type | Description |
|---|---|---|
| **first** (`a`) | object | The system that comes first. A number counts as a static gain. |
| **second** (`b`) | object | The system that comes second. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system `G₁·G₂`. |
| **as text** (`text`) | text | The system written out. Hidden by default. |
| **Exception** (`error`) | object | An input is not a system, or the sampling times differ. |

## Settings

None.

## How it works

- The block computes only when **both** inputs have a value; while one is missing it sends nothing.
- Numerators and denominators are multiplied: `num = num₁·num₂`, `den = den₁·den₂`. Equal poles and zeros are not cancelled.
- **Delays** add up.
- Both systems must have the same **Ts** (both continuous, or both discrete with the same step).
- The result does not keep the state-space matrices.

## A bit of theory

Two blocks in cascade have the transfer function `G(s) = G₁(s)·G₂(s)`: the frequency responses multiply (the magnitudes in dB and the phases **add**). That is why the Bode diagram of the controller and that of the plant add point by point. The product holds if the second block does not load the first; for a transfer function this is always true.

## Examples

### 1. Controller and plant

Plant `30 / ((s+1)(s+2)(s+3))` and controller `1 / (s+5)`: the series is `30 / (s^4 + 11 s^3 + 41 s^2 + 61 s + 30)`.

```
[Transfer function: plant] system ──▶ a [Series] system ──▶ system [Feedback]
[Transfer function: controller] system ──▶ b [Series]
```

### 2. A gain

A system `1 / (s + 1)` with a **number** 2 on the second input: `2 / (s + 1)`.

## Errors

| Message | When |
|---|---|
| Il primo sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The first system must be a system (from a Transfer function, Zeros and poles or State space block)") | The **first** input is neither a system nor a number (or it is a non-JSON text). |
| Il secondo sistema deve essere un sistema (da un blocco …) ("The second system must be a system") | The same for the **second** input. |
| I due sistemi hanno tempi di campionamento diversi (uno continuo e uno discreto, o due Ts diversi) ("The two systems have different sampling times (one continuous and one discrete, or two different Ts)") | The two **Ts** do not match. |

## See also

- [Parallel](ctl.parallel) and [Feedback](ctl.feedback), the other connections
- [PID controller](ctl.pid) and [Transfer function](ctl.tf), for the two systems
- [Frequency response (Bode)](ctl.response) to study the open loop
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
