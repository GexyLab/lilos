# Initial condition response

`ctl.initial` · Automatic control · [Automatic control](logicstudio-control) · version 1

Computes how a state-space system **evolves on its own** when it starts from a non-zero **initial state** `x0` and the input is zero. It shows how an initial disturbance dies out (or grows). The result is drawn with the [Time response](ctlc.time) chart.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | A state-space system, **straight from the [State space](ctl.ss) block**. If an empty value arrives, the block sends nothing. |
| **initial state x0** (`x0`) | list | The starting state: a list of numbers, or a text such as `1 0`, `1; 0` or `[1, 0]`. It must have as many values as there are states. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **response** (`response`) | object | `{ kind: 'time', t, y, Ts? }`: `t` are the times in seconds (from 0) and `y` the output `C·x`. `Ts` is there only for a discrete system. It links to [Time response](ctlc.time). |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Final time (s, 0: automatic)** (`tfinal`) | 0 or more | 0 | How far to compute. With 0 it is chosen automatically, as in the [Step response](ctl.step). |
| **Points (continuous systems)** (`points`) | 10 to 100000 | 500 | How many samples, from 0 to `tfinal` (both included). A discrete system ignores it. |

## How it works

- The state starts at `x0` and goes on with `x' = A·x` (in exact steps `e^(A·h)` in continuous time, `x[k+1] = A·x[k]` in discrete time); the input is always 0. The output is `y = C·x`.
- The matrices `A`, `B`, `C`, `D` of the [State space](ctl.ss) block are needed. A transfer function, or a system passed through [Series](ctl.series), [Feedback](ctl.feedback), [Delay](ctl.delay) or [Discretise](ctl.c2d), **has lost** the matrices: it gives an error.
- Times, automatic final time and points are those of the [Step response](ctl.step).

## A bit of theory

A system `x' = A·x + B·u`, `y = C·x + D·u` with `u = 0` has the **free response** `x(t) = e^(A·t)·x0`, `y(t) = C·e^(A·t)·x0`. It depends only on the eigenvalues of `A` (the poles): if they all have a negative real part the state returns to 0 whatever `x0` is. The initial condition response (`initial` in MATLAB) is the way to see the effect of a non-zero state: a spring pulled and let go, an initial charge in a circuit.

## Examples

### 1. A damped oscillator

```
[State space] system ──▶ system [Initial condition response] response ──▶ responses (Step response…) [Time response]
```

With `A = 0 1; -2 -3`, `B = 0; 1`, `C = 1 0`, `D = 0`, `x0 = [1, 0]`, `tfinal` 2 and 11 points: `y = 1, 0.9671, 0.8913, 0.7964, 0.6968, 0.6004, 0.5117, 0.4324, 0.3630, 0.3033, 0.2524`. It is `2·e^(−t) − e^(−2t)` (the poles are −1 and −2). `x0` written as the text `1 0` gives the same result.

## Errors

| Message | When |
|---|---|
| Le condizioni iniziali vogliono un sistema nello spazio degli stati (blocco Spazio degli stati) ("Initial conditions need a state-space system") | The system does not carry the matrices (it does not come straight from a State space block). |
| Lo stato iniziale deve avere N valori ("The initial state must have N values") | `x0` has a different number of values than the number of states `N`. |
| Lo stato iniziale: «…» non è un numero ("… is not a number") | A value of `x0` is not a number. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Troppi punti: N, al massimo 100000 ("Too many points") | A discrete system with `tfinal/Ts` too large. |

## See also

- [State space](ctl.ss) to build the system
- [Time response](ctlc.time) to draw the response
- [Step response](ctl.step), [Impulse response](ctl.impulse) and [Response to an input (lsim)](ctl.simulate) for other inputs
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
