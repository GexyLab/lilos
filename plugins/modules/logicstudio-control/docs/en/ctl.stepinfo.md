# Step response characteristics

`ctl.stepinfo` · Automatic control · [Automatic control](logicstudio-control) · version 1

Reads from a step response the numbers used to describe it: **rise time**, **overshoot**, **settling time**, peak, peak time and final value. It takes the `{ t, y }` object of the [Step response](ctl.step) (or of any time response that starts from one value and goes towards another).

## Inputs

| Port | Type | Description |
|---|---|---|
| **response {t, y}** (`response`) | object | A time response `{ t, y }` (lists of times and values of the same length), for example from the [Step response](ctl.step). A JSON text also works. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **rise time (10–90 %)** (`riseTime`) | number | The time the response takes to go from 10 % to 90 % of the total change. `null` if it cannot be computed. |
| **overshoot (%)** (`overshoot`) | number | By how much the peak exceeds the final value, as a percentage of the total change. 0 if there is none. `null` if it cannot be computed. |
| **settling time** (`settlingTime`) | number | From when on the response stays inside the band around the final value. `null` if it cannot be computed. |
| **peak** (`peak`) | number | The maximum value (or minimum, for a response that goes down) of the response. Hidden by default: show it with the eye in Properties. |
| **peak time** (`peakTime`) | number | The time of the peak. Hidden by default. |
| **final value** (`final`) | number | The **last value** of the response. Hidden by default. |
| **all (object)** (`info`) | object | `{ riseTime, peak, peakTime, overshoot, undershoot, settlingTime, final }`: all the numbers above plus `undershoot` (how far the response goes, in % of `Δ`, to the side opposite to the step with respect to the initial value; 0 if it does not happen). Hidden by default. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Settling band (% of the final value)** (`settle`) | 0.1 to 50 | 2 | The width of the band around the final value for the settling time, in percent. |

## How it works

Let `y0` be the first value, `yf` the **last** value (the «final value») and `Δ = yf − y0` the total change. The measures are relative to `Δ`, so they also work for a response that goes down.

- **Final value** `final`: the last sample of the response, **not** the theoretical steady-state value. For correct measures the response must be long enough to have settled (look at the final time of the [Step response](ctl.step)).
- **Peak** `peak` and `peakTime`: the sample farthest from `y0` in the direction of the step (the first one, if several are equal).
- **Overshoot** `overshoot`: `max(0, (peak − yf)/Δ · 100)` %.
- **Rise time** `riseTime`: the difference between the first instant when `(y − y0)/Δ` reaches 0.9 and the first when it reaches 0.1, with **linear interpolation** between two samples. `null` if it never reaches 0.9.
- **Settling time** `settlingTime`: the time (counted from the start of the response) of the first sample **after the last one** that is outside the band `|y − yf| ≤ |Δ|·settle/100`. If the response never leaves the band, it is 0. If even the last sample is outside the band, it is the last time.
- **`undershoot`** (in the `info` object): `−min((y − y0)/Δ) · 100`, at least 0.
- With fewer than 2 samples everything is `null`. If `Δ` is practically 0 (a flat response) only `final`, `peak` and `peakTime` remain; the rest is `null`.

The band is a percentage of `Δ` (the total change): for a step starting from 0 it is the same as the percentage of the final value.

## A bit of theory

The specifications of a control system are almost always given on the step response (`stepinfo` in MATLAB):

- **rise time** `tr`: how fast the response is (10 %–90 %);
- **overshoot** `Mp`: how much it exceeds the final value; it is tied to damping. For a second-order system `Mp = 100·exp(−πζ/√(1−ζ²)) %`: 37.2 % with ζ = 0.3; 4.6 % with ζ = 0.7;
- **settling time** `ts`: from when on the error stays below 2 % (or 5 %); for a second-order system it is about `4/(ζωn)` (at 2 %);
- **peak time** `tp`: for a second-order system `π/ωd`, with `ωd = ωn√(1−ζ²)`.

## Examples

### 1. Second order

```
[Transfer function] system ──▶ system [Step response] response ──▶ response {t, y} [Step response characteristics]
```

With `4/(s^2 + 1.2 s + 4)` (ζ = 0.3, ωn = 2), default settings (automatic final time 10 s, 500 points): `riseTime = 0.6592`, `peak = 1.3723`, `peakTime = 1.6433`, `overshoot = 37.59`, `settlingTime = 5.671`, `final = 0.9974`, `undershoot = 0`. The final value is `0.9974` and not `1` because at 10 s the response has not quite settled: that is why the overshoot comes out 37.59 instead of 37.23. With `tfinal` 30 s and 3001 points: `final = 1`, `overshoot = 37.23`, `peakTime = 1.65`, `riseTime = 0.6607`, `settlingTime = 5.62`. With **Band** 5 and the default settings, `settlingTime = 5.170`.

### 2. Closed loop with little margin

With unity feedback on `30/((s+1)(s+2)(s+3))` (see [Feedback](ctl.feedback)), which has a phase margin of 25° ([Stability margins](ctl.margins)): `overshoot = 55.0` %, `riseTime = 0.5043`, `peak = 1.2910` at `peakTime = 1.4082`, `settlingTime = 9.031`, `final = 0.8329` (the theoretical value is `30/36 = 0.8333`).

### 3. A hand-made response

With `t = [0, 1, 2, 3]` and `y = [0, 1, 1, 1]`: `riseTime = 0.8` (the 10 % level is at 0.1 s and the 90 % one at 0.9 s, by interpolation), `peak = 1`, `peakTime = 1`, `overshoot = 0`, `settlingTime = 1`, `final = 1`.

## Errors

| Message | When |
|---|---|
| La risposta deve essere un oggetto { t, y } (da Risposta al gradino) ("The response must be an object { t, y } (from Step response)") | The input does not have the lists `t` and `y`. |

A text that is not valid JSON gives a JSON parsing error.

## See also

- [Step response](ctl.step) to get the response
- [Time response](ctlc.time), which marks rise, peak and settling on the plot by itself
- [Poles and zeros](ctl.poles) for the poles that decide overshoot and speed
- [Stability margins](ctl.margins) for the link between phase margin and overshoot
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
