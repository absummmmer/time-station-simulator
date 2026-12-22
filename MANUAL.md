# Time Station Simulator Manual

[English](MANUAL.md) | [简体中文](MANUAL.zh-CN.md)

This manual describes the page's actual behavior, status symbols, and calibration
workflow. The page only synthesizes audio locally. UTC time, NTP health, and DUT1
data are supplied by the Time API you configure.

## 1. Overview

Time Station Simulator simulates five shortwave time-signal stations at the same
time:

- **BPM:** 1 kHz second pulses, UTC/UT1/call periods, optional 125 Hz subcarrier
  BCD time code;
- **HLA:** 1800 Hz second/minute pulses, 1500 Hz hour pulse, minimal 100 Hz
  IRIG-H-style time code; no voice and no DUT1;
- **WWV:** 1000 Hz second pulses, 100 Hz BCD, minute tones, voice announcements,
  station identification;
- **WWVH:** 1200 Hz second pulses, 100 Hz BCD, minute tones, voice announcements,
  station identification;
- **RWM:** 1 Hz / 10 Hz pulses, DUT1/dUT1, Morse identification; the CW carrier
  is monitored through an adjustable beat-frequency (BF) oscillator.

All five stations share the same UTC/DUT1 time base but generate their own audio.
The page does not simulate shortwave transmission, ionospheric propagation,
fading, co-channel interference, or receiver tuning. It simulates the audio
structure and timing of the time signals.

## 2. Startup and backend

### 2.1 Serve the page

The page must be served over HTTP(S); do not open `index.html` through `file://`.
Serve the project directory as a static site. The runtime file list is in
[DEPLOY.md](DEPLOY.md).

### 2.2 Configure the Time API

The backend is the companion
[`time-api`](https://github.com/absummmmer/time-api) project; its README covers
configuration, NTP health, and self-hosting.

No backend address is embedded in the page. The backend setup dialog appears the
first time you do any of the following:

- enable `AUTO`;
- click `SYNC`;
- enable DUT1 `AUTO`.

Enter the Time API base URL, for example:

```text
https://time-api.example.com
```

You can also paste a `/v1/time`, `/v1/time/ntp`, or `/v1/dut1` endpoint; the page
normalizes it to a base URL. Reverse-proxy path prefixes are supported. For a
same-origin deployment, the `⌂` button fills in the current origin. The address
is stored in the current browser's `localStorage`.

The backend must allow the page origin through CORS. An HTTPS page cannot call an
HTTP backend (localhost excepted). Production deployments should use HTTPS for
both the page and the API.

To change the address later, use the 🔌 button in the sync audit panel or open
`?setup=backend`.

### 2.3 Browser and audio startup

- Use a modern browser with Web Audio support.
- The first playback must be triggered by a user gesture: drag the master volume
  below the clock.
- The page tries to keep a silent audio stream alive while in the background, but
  browsers may still reduce timer precision or throttle audio processing. Keep the
  page in the foreground when timing accuracy matters.
- The clock renders on the browser's animation frames while the page is visible,
  so it stays accurate in a visible but unfocused window. If the browser suspends
  rendering (hidden/minimized/occluded), the digits are hidden in place without
  changing the layout and refreshed immediately when rendering resumes. This
  avoids showing stale time while keeping long unattended sessions light.
- If audio does not start, drag the master volume again or click the page once.

## 3. Main interface

### 3.1 Main clock

- The clock shows UTC by default. Enabling local time in **Display** switches the
  main clock to local time and shows the zone offset next to the seconds. The pin
  label follows the browser/OS timezone live (without a page reload) and shows the
  browser's IANA zone name (for example `Asia/Shanghai`) when available; the clock
  corner shows the complete offset in two lines (`+08` / `:00`). Audio continues
  to be scheduled in UTC and does not follow the local-time display.
- The fractional-second selector is labeled by display step: `㎳ ×1000` = seconds
  only, `×100` = 0.1 s, `×10` = 0.01 s (default), `×1` = 0.001 s. The `×1`
  (1 ms) setting requires a display refresh high enough to sample every
  millisecond. On 60–120 Hz screens `×10` (10 ms) is the practical choice and
  avoids a last digit that appears frozen.
- Click the **hour/minute area** of the main clock to enter or exit Zen mode.
- Click the **seconds**, **fractional-seconds**, or **zone offset label** to open
  **Display** settings. The seconds area remains a display-settings entry point
  when fractional seconds are hidden.
- When UT1 display is enabled, the UT1 time and telescope icon appear on the right
  side of the status bar. UT1 is displayed continuously, not only during BPM's UT1
  transmission window. The UT1 time follows the main clock's fractional-second
  precision.
- The emoji clock on the left side of the status bar is a permanent actual-UTC
  anchor: it ignores the `?offset=` URL shift, rounds down to the nearest half
  hour, and shows `hh:mm UTC` when hovered. The main clock and audio still apply
  `?offset=`. Click it to open clock calibration.
- The global offset marker (for example `+2h`) comes from the `?offset=` URL
  parameter and opens clock calibration when clicked. It is the shift applied to
  the main clock and audio; the emoji clock stays on actual UTC. The yellow
  warning icon indicates that the page detected an uncertain clock or a system
  clock jump; clicking it opens calibration. With `AUTO` enabled it attempts a
  sync; with `AUTO` disabled it only dismisses the warning and waits for a
  manual sync.

### 3.2 Master volume

The master volume slider is below the main clock, has a fixed width, and starts at
zero:

- Drag it to start audio. There is no separate play/pause button.
- The icon shows muted, low, medium, or high volume.
- A loading spinner appears in the icon position while audio is initializing.
- The spinner appears again when switching device profiles or rebuilding the
  output.
- The master volume is not restored after a page reload; station and component
  volumes are restored.

### 3.3 Station mixer

Each row shows the station icon, call sign, current status, and percentage on the
right:

```text
📻 BPM   —               100%
📻 HLA   BCD               0%
📻 WWV   BCD             0%
📻 WWVH  BCD             0%
📻 RWM   ∅               0%
```

- Only the percentage text on the right is a hit area. Click any percentage to
  expand all five station sliders; click any percentage again to collapse them.
- When collapsed, stations at 0% are hidden. Expanding shows all five. The page
  always keeps at least one station at 1% or higher.
- Expanding adds only the slider height; it does not change the row spacing. On
  narrow screens the slider appears below the station row.
- Station status rows and the bottom status bar stay on one line and truncate at
  the end when necessary.
- Station volume is saved independently. Changing a station volume does not change
  that station's internal signal-component ratios.
- Each station has an independent **PAN** control at the top of its station
  controls, with a five-character `PAN(L  50)` / `PAN(R   1)` / `PAN(  0  )`
  readout. The centre has a widened ±5 detent: drag through it to reach `L1`/`R1`;
  when released inside the detent the thumb parks at `0`. The row percentage
  appends `·Lnn` or `·Rnn` only when off-centre (for example `50%·L50`); at the
  centre only the volume is shown. The station reset button recentres PAN but
  does not change that station's master volume.

### 3.4 Zen mode

- Click the hour/minute area of the main clock to enter or leave Zen mode.
- Entering attempts to request fullscreen and hides the master control, settings
  panel, and station sliders.
- While playing with master volume above zero, only stations with non-zero volume
  and their percentages are shown; slider controls are not operable.
- With master volume at zero, the page looks paused and only the main clock is
  shown.
- Zen mode slowly shifts the content vertically to reduce burn-in on long static
  displays.
- If the browser entered fullscreen, pressing Esc to leave fullscreen also exits
  Zen mode; otherwise click the hour/minute area again.
- Clicking the seconds, fractional-seconds, or offset label exits Zen mode and opens
  **Display** settings.

## 4. Status symbols

Status text is mainly English and symbols.

### 4.1 BPM

| Display | Meaning |
| --- | --- |
| `—` | UTC/time-code period with BCD at 0%; only second pulses |
| `+BCD₅₀%` | UTC/time-code period with the 125 Hz BCD subcarrier; subscript is the current ratio |
| `∅` | Carrier period: BPM has no modulation; what you hear depends on noise settings |
| `UT1` | UT1 transmission period; second pulses are shifted by DUT1 |
| `MCid₅₀% -··· ·--· --` | Morse call period; the subscript is the Morse-call volume |
| `🗣 标准时间标准频率发播台` | Voice call period; a subscript appears when the ratio is not 100% |
| `UTC` / `UTC+BCD…` | UTC lock forces UTC + time-code mode |

- The lock icon is always first in the BPM status; with UTC lock it shows as
  `🔒UTC…`.
- When BPM is in a UT1 period, the current DUT1 value is appended regardless of
  whether the UT1 clock is visible. If the applied value has sub-millisecond
  resolution (automatic source or a high-precision uploaded file), it is shown
  with five decimal places (10 µs); after a manual button adjustment the value is
  snapped to 1 ms and shown with three decimal places.
- BPM call/voice components at 0% are struck through. BPM time code at 0% shows
  `—` rather than a struck-through component. WWV/WWVH BCD, tone, or voice
  components at 0% are struck through.
- Morse percentages of 100% and 0% do not show a subscript.
- BPM's `+BCD` is the optional 125 Hz subcarrier time code added to the normal
  signal; it is different from WWV/WWVH's 100 Hz BCD code.

### 4.2 WWV / WWVH

The status always starts with `BCD` and appends the current tone, voice, or DUT1
double ticks:

| Display | Meaning |
| --- | --- |
| `BCD` | Basic time code; struck through when BCD is 0% |
| `BCD₅₀%+♪₅₀%500` | The current minute has a standard tone; a subscript appears when tone is not 100% |
| `BCD+🗣 12:02 UTC` | Voice announcement; shows the upcoming UTC time |
| `BCD+🗣 StationID` | Station identification |
| `+DUT1+0.n` | DUT1 double tick during the first 16 seconds; `+DUT1` is the purple transmission state and the green value is the cumulative value |

- Second-pulse frequency: WWV 1000 Hz, WWVH 1200 Hz.
- Tones are 500, 600, or 440 Hz and rotate on a minute schedule.
- Voice announcements start at about 53.5 seconds for WWV and 46.5 seconds for
  WWVH.
- Station identification: WWV at minutes 0 and 30, WWVH at minutes 29 and 59. The
  introduction voice starts at the first second of the minute.
- DUT1 double ticks during the first 16 seconds: seconds 1–8 are positive, 9–16
  are negative, and each is 0.1 s.
- The green DUT1 value is suppressed only when the UT1 clock is visible, both use
  the same DUT1 value, the display step is strictly finer than half the 0.1 s
  correction (`×10` or `×1`), and the correction is at least one display unit
  away from a 0.05 s rounding boundary. The main clock may be UTC or local time:
  its zone offset is shown, so UTC remains derivable. At `×1000`/`×100` the two
  clocks can display identical digits (for example for a −0.07655 s correction),
  so the value remains visible; near a rounding boundary it also remains visible.

Tone, BCD, time-announcement voice, and station-ID voice have independent ratio
sliders; components at 0% are struck through in the status.

### 4.3 RWM

| Display | Meaning |
| --- | --- |
| `∅` | Unmodulated carrier or mode tail |
| `×` | Transmitter off |
| `MCid ·-· ·-- --` | Morse call; subscript when not 100%, struck through at 0% |
| `—` | 1 Hz normal second pulse |
| `D+ +0.1` / `D− −0.1` | DUT1 double-pulse cumulative value; `D±` is the purple state and green is the actual value |
| `d+ −0.18` / `d− +0.18` | dUT1 extra double-pulse cumulative value |
| `10Hz` | 10 Hz pulse mode |
| `10Hz₅₀%·ds` | Non-integer-second pulse ratio in 10 Hz mode |
| `1_Hz` | Degraded state when 10 Hz ratio is 0% |

- Lock modes are `NORMAL`, `1Hz🔒`, and `10Hz🔒`; the lock icon is always first in
  the status.
- `1Hz🔒` / `10Hz🔒` force continuous output of the corresponding pulses across
  carrier, off, Morse, and tail gaps.
- `1Hz🔒` still sends DUT1 double pulses; `10Hz🔒` does not send DUT1.
- The DUT1 (0.1 s) value follows the same suppression rule as WWV/WWVH: hidden
  only at `×10` or `×1` when the UT1 clock is visible and both use the same value,
  with the same rounding-boundary margin. The dUT1 (0.02 s) value is hidden only
  at `×1` and only when it is safely away from a 0.01 s rounding boundary;
  otherwise both cumulative values remain visible.
- Locking changes only RWM transmission and does not trigger clock sync.
- At 0% 10 Hz ratio, the non-integer-second ds pulses are zero and the whole-second
  pulses remain, so the status displays `1_Hz`.

## 5. Settings

The settings panel has no permanent entry point. Open it by:

- clicking the status-bar emoji clock → **Clock calibration** (hovering it shows
  `hh:mm UTC`);
- clicking the UT1 time or telescope → **Display**;
- clicking any station's status text → **Station controls**;
- clicking the clock warning or global offset marker → **Clock calibration**;
- URL parameter `?settings=clock|display|stations|noise`;
- `?setup=backend` to open backend address settings directly;
- the 🔗 button left of the settings close button opens a share window with the
  `?cfg=` URL and a copy button, an OBS colour-only CSS template below, and a
  separate **COPY OBS URL** button.

The five icons at the top are:

```text
🕒 Clock calibration
🖥️ Display
📻 Station controls
🌐 Propagation delay
⚡ Noise
```

The ✕ in the top-right corner closes the panel. Settings are saved automatically;
see section 8 for persistence.

### 5.1 Clock calibration

#### 5.1.1 Local offset and SYNC

- `local_offset_val` shows the current local correction in seconds with three
  decimal places. A value that rounds to zero is shown as `0.000` without a sign;
  automatic sync may keep finer-than-millisecond precision internally.
- Three positive and three negative buttons adjust by `+0.1 / +0.01 / +0.001`
  seconds. Before applying a manual step, the current value is snapped to the
  displayed millisecond grid; the ↺ button resets the local offset to zero.
- `SYNC` requires the Time API address. A sync takes 7 samples, drops the slower
  samples, and uses the median offset of the kept samples. The page's local offset
  is updated to 0.1 ms precision.
- When `/v1/time/ntp` returns the `X-Time-Server-*` precision headers, the final
  timestamp is taken at header arrival, so the JSON body download is not charged
  to the path estimate; older backends fall back to the body timestamps.
- After a sync, the page re-anchors the audio timeline.
- The clock calibration row shows the last sync's uncertainty, kept samples,
  and sample spread.
- When the last few hours of sync offsets form a consistent trend, the page applies
  a slow frequency trim between syncs and appends `TRIM ±x.xxppm` to the last-sync
  status. Inconsistent or stale history shows `TRIM HOLD` and leaves the offset
  unchanged; every sync still performs a full correction.
- Network sync is random; one sync may not be accurate enough. Repeat until the
  uncertainty and sample spread are stable.
- The local offset affects this page only, not the system clock. It applies to
  both the display clock and the audio timeline.

NTP information in the sync status is shown only when backend correction actually
participated in that served time; otherwise NTP source data remains in the sync
audit and NTP details.

#### 5.1.2 AUTO

- Enabling `AUTO` performs one immediate sync, then another at a random moment in
  each BPM carrier window (UTC minutes 10–15 and 40–45).
- With `AUTO` enabled, manual offset buttons and `SYNC` are hidden. Base audio
  compensation, device compensation, and DUT1 controls remain available.
- Disabling `AUTO` restores manual control.
- Enabling BPM's UTC lock cancels any scheduled automatic sync; no carrier-window
  auto sync occurs while locked.
- After a long time in the background or after screen lock, if a system clock jump
  is detected, the page tries to resync automatically. With `AUTO` disabled it only
  shows a warning and does not contact the backend on its own.

#### 5.1.3 Audio compensation and device profiles

The clock-offset row contains an audio delay compensation display:

```text
(+0ms)
```

The parentheses show the sum of the current base compensation and the current
device extra compensation. It adjusts the **audio scheduling timeline**, not
network latency, and does not move the display clock.

- Click `(+…ms)` to reveal the base compensation buttons: `±10ms`, `±1ms`, and ↺.
  Base compensation is an integer number of milliseconds and cannot be negative.
- Base compensation is shared by the current browser/system audio path and is
  retained when switching device profiles.
- Click the device name next to the headphone icon to open the device profile
  menu. The menu shows each profile's extra compensation, sorted by value.
- Selecting a profile applies its device extra compensation and rebuilds the audio
  output; a loading spinner appears at the master control during the switch. When
  a profile is selected, five buttons appear below the name: `+10ms`, `+1ms`, ↺,
  `-1ms`, and `-10ms`; they change only the current profile's extra compensation.
- The `+` at the bottom of the menu creates a profile. Type a name and press Enter
  or blur to confirm; press Esc to cancel. Names are limited to 24 characters.
- The ↺ to the right of the device row returns to the `default` profile. It does
  not automatically zero the current profile's compensation.
- A delete button ✕ appears when a profile is selected; deletion asks for
  confirmation. Deleting the last profile recreates `default`; otherwise the page
  switches to `default` or the first remaining profile.
- Device extra compensation can be positive or negative, roughly ±9999 ms. The
  current device extra value is highlighted in fuchsia in the compensation
  display.

Device profiles absorb fixed delays in different headphones, sound cards, or
audio output paths. Re-listen and adjust after changing headphones or system audio
settings. When the browser emits `devicechange`, the page automatically rebuilds
the audio output and records a system output event.

After adjusting compensation repeatedly, waiting 2.5 seconds produces one
`CALIBRATION` trace record for the whole burst instead of one record per click.

#### 5.1.4 DUT1

DUT1 is the current UT1−UTC value, shown in seconds. It affects BPM time code and
UT1 transmission, WWV/WWVH BCD and double ticks, and RWM DUT1/dUT1 double pulses.
HLA intentionally has no DUT1 field.

**Manual mode (AUTO off)**

- Six buttons adjust by `±0.1 / ±0.01 / ±0.001` seconds; manual steps first snap
  the current value to the displayed millisecond grid, and ↺ resets the common
  DUT1 to zero. Automatic values may retain sub-millisecond precision internally
  but never display a signed `0.000`.
- The `NTSC_EOP_yyyyMMdd.txt` and `IERS/BULLETIN-A` links download EOP files. After
  uploading a file, the page parses NTSC EOP or IERS Bulletin A format and takes
  the current day's UT1−UTC value.
- Manual values and uploaded values are the common DUT1 used by all stations.
- Uploaded files are used only in the current page's memory and are not uploaded
  to a server.

**Automatic mode (AUTO on)**

- With AUTO enabled, the manual DUT1 buttons, file picker, and source links are
  hidden.
- The page fetches DUT1 from the Time API immediately, then follows the expected
  publication windows: daily around 15:30 UTC+08 for NTSC and weekly on Thursday
  around 17:40 UTC for IERS. It also keeps a six-hour baseline check. If the
  selected source's expected publication is late, it retries after 10, 20, 40,
  then 60 minutes; a new UTC date also triggers a fresh check. On failure it
  keeps the applied value, shows an error state, and retries with capped
  exponential backoff.
- When the backend has both NTSC and IERS data:
  - BPM uses NTSC;
  - **WWV, WWVH, RWM, and the UT1 clock use the currently selected DUT1 source;**
    HLA is unaffected because it has no DUT1 field;
  - the compact source status shows each source's **relative publication age**
    (`today`, `-1d`, `-2d`, …) so a slower/older bulletin or mirror is visible at
    a glance; it is recomputed automatically when the UTC date rolls over, even
    before a new DUT1 fetch; hover it for the bulletin/file publication dates,
    issue labels, value dates, values, and update time;
  - click the compact source status on the right side of the DUT1 row to switch
    the selected source for the three foreign stations and the UT1 clock; BPM
    keeps using NTSC regardless of that selection.
- When only one source is available, all stations fall back to that source.

UTC lock changes only BPM transmission. It does not hide DUT1 controls and does not
stop DUT1 from participating in the time code or station signals.

#### 5.1.5 Sync audit, NTP details, and export

The 📋 button at the end of the clock calibration row opens the sync audit panel:

- `📑` sync records: key wide table above `700px`, two-column cards at
  `481–700px`, single column at `≤480px`; click a row or NTP cell for details;
  the external quality column is `UNC`, not RTT;
- when spread, uncertainty, or a jump from the current offset looks abnormal,
  the result is recorded as `HELD` and not applied; a confirmation sync runs
  after about 2.6s and only a confirmed result is applied. While waiting, the
  status bar shows a low-key warning icon; clicking it opens calibration and
  starts confirmation immediately. Manual retries that cluster near each other
  or return near the current offset are accepted; after two unconfirmed
  attempts the icon changes to `⍻`, meaning intervention is needed. A pending
  hold survives a tab refresh for up to 10 minutes instead of restarting from
  scratch;
- `📈` trace: offset, audio-timeline Δ, and raw wall − monotonic residual charts;
  offset bands show spread/uncertainty, audio events only appear on the audio Δ
  chart;
- audit and trace stay local for 48 hours; normal exports cover 24 hours; sync
  CSV exports include `clockServoPpm`, `clockServoState`, and
  `clockServoAppliedMs`;
- the NTP source table follows chrony conventions; `?` means unreachable,
  not sampled, or not selectable, while `x` is reserved for a falseticker
  (not produced by the current probe); nonzero reach keeps the last sample,
  while reach zero uses `Stratum=0`, `Reach=0`, `Last sample=+0us ± 0us`,
  and `leap=?` defaults;
- the single 🤖 button provides the Chinese/English combined analysis prompt and
  a 6-hour combined CSV; CSV files stay local and are never uploaded.

### 5.2 Display

- **Local time:** show local time in the main clock with a full two-line zone
  offset; the pin label shows the IANA zone name when available. Audio is still
  scheduled in UTC.
- **Fractional seconds:** choose the display step `㎳ ×1000` = 1 s,
  `×100` = 100 ms, `×10` = 10 ms (default), or `×1` = 1 ms for the main clock and
  the UT1 status time; does not affect audio.
- **UT1 clock:** continuously show UT1 time on the right side of the status bar,
  using the same fractional-second precision as the main clock; UT1 affects
  display only.

### 5.3 Station controls

#### BPM

- `BCD(0%)`: 125 Hz BCD time-code level, 0–200%. At 100% its peak is half the
  second pulse; at 200% it equals the second pulse.
- `MCid(100%)`: Morse call level, 0–100%.
- `🗣(100%)`: voice call level, 0–100%.
- The ↺ to the right of the station title resets BPM time code to 0%, Morse/voice
  to 100%, and turns UTC lock off.
- Station master volume is controlled separately in the mixer; the ↺ does not reset
  it.

BPM's UTC lock control is at the top of the BPM subarea in **Station controls**,
labelled `UTC🔒`. When enabled, BPM transmits only UTC + time code and ignores
carrier, UT1, and call periods; the lock icon appears first in the BPM status. UTC
lock does not move the display clock and does not change other stations.

#### HLA

- Only PAN and `BCD(100%)` are adjustable; BCD is 0–200% and defaults to 100%;
- Second/minute/hour pulses have no separate level and follow the station volume;
- No voice, DUT1, or year extension;
- The ↺ next to the title resets only BCD to 100%, not the station volume.

#### WWV / WWVH

Each station has four independent sliders:

```text
BCD(100%)   100 Hz BCD time code, 0–200%
♪(100%)     standard tones, 0–100%
🗣UTC(100%)  time-announcement voice, 0–100%
🗣ID(100%)   station identification voice, 0–100%
```

The default ratios follow the NIST SP 432 100/50/50/75 relationship relative to
the second pulse. The ↺ to the right of the station title restores BCD, tone,
announcement voice, and station ID to 100%.

The WWV/WWVH station-ID recordings have been remastered offline to 8 kHz mono
(the same format as the BPM voice): recorded second pulses and the low-frequency
BCD bed are removed, the remaining voice is noise-reduced and band-limited, and
the source is gated around the short recorded pulses. Second pulses, minute
markers, and the 100 Hz BCD bursts are generated by the page, not rendered from
the sprite, so the final pulse level does not change with the station-ID volume.

#### RWM

- Three-state lock on the left: `NORMAL` / `1Hz🔒` / `10Hz🔒`.
- `BF(4000Hz)`: CW beat frequency, 100–4000 Hz, logarithmic slider, 10 Hz steps.
  Releasing the slider rebuilds only the RWM audio buffer. The new BF takes effect
  after the current 10-second look-ahead window; a loading indicator appears next
  to the label. Click the indicator to reload all audio immediately.
- `10Hz_ds(100%)`: controls only the nine non-integer-second pulses in 10 Hz mode,
  0–100%; it does not affect the whole-second 40 ms or minute 500 ms pulses.
- `MCid(100%)`: Morse call level, 0–100%.
- The ↺ to the right of the station title restores NORMAL, 10Hz_ds 100%, MCId
  100%, and BF 4000 Hz.

### 5.4 Noise

- The noise slider is in the **Noise** tab; its percentage is shown below it.
- The noise is low-pass filtered at about 1.5 kHz for a soft band-limited hiss.
- The effective noise level is the smaller of the master volume and the noise
  volume, mapped through a cubic curve; at master volume zero the noise is also
  zero.
- Noise is saved independently of station volumes. It is mainly useful for
  masking BPM carrier/silence periods and for quiet listening environments.

### 5.5 Propagation delay

- The 🌐 icon in the settings tab row switches to the inline propagation page;
  the globe is drawn directly on the settings-panel background, not in a separate
  window.
- The `PATH DELAY` checkbox is the global switch and defaults to off. When off,
  the map and selection area are hidden entirely, every station delay is zero,
  and the feature has no effect. Checking it reveals and enables the area.
- Drag the centre or click a station to choose a receiver; the two lower-left
  fields allow exact coordinates, and the lower-right 📌 requests the current
  location. Receiver coordinates from input, dragging, locating, or a restored
  link are always rounded to one decimal to reduce location precision and
  privacy exposure. Station positions keep four decimals internally so a
  selected point cannot coincide exactly with a station.
- The `Q` control below the map sets the distance-attenuation scale
  (1%–30%, default 10%). Hold `🎚` without releasing to open a vertical slider
  above the button; drag up/down to change Q while its current value is shown.
  Releasing hides the slider and calculates the five station volumes from the
  currently confirmed receiver and nominal transmitter power. Moving the
  receiver does not update volumes automatically; the nearest station is fixed
  at 100%, results are rounded to 1%, and raw power ratios are preserved without
  modeling receiver AGC.
- The settings 🔗 share link includes the path-delay switch, Q value, reference
  station, and confirmed receiver coordinates; opening the link restores them.
- When path delay is enabled, each station row in Station controls shows the
  same absolute path delay as the map, immediately left of the volume value.
  The delay uses one muted blue-grey color and right alignment. Clicking a delay
  value (or focusing it and pressing Enter/Space) opens the propagation settings
  tab. With a reference station selected, that station's delay is struck through
  as a visual marker; all stations are still played with their absolute delays.
- The `—/BPM/WWV/WWVH/RWM` selector left of 📌 chooses a reference marker.
  Station labels and playback both use absolute path delay; the reference no
  longer subtracts its own delay from the other stations.
- Simplified path model: ground wave up to 2000 km with a smooth 2000–2600 km
  transition; 3500 km per F2 hop with a 300 km virtual height, accumulated as
  hypotenuse length and continuously interpolated. RTW echoes are not modeled.
- Every station plays after its own absolute path delay. This uses a fixed
  100 ms pre-roll: station events are generated 100 ms early and each station's
  DelayNode adds the pre-roll plus that station's absolute path delay. With
  propagation off, all stations add back only the 100 ms pre-roll and no path
  delay is applied.
- If the audio was calibrated while the reference station's path delay was
  canceled, preserve the old calibrated reference timing by adding the reference
  station's path delay at the calibration point to the base audio compensation
  (or the active device's extra compensation). The page does not store the
  calibration position or add this value automatically. The manually added
  compensation also applies when path delay is switched off, so subtract it
  again for un-delayed operation.

## 6. Transmission schedules

### 6.1 BPM

BPM repeats every half hour. The implementation uses this schedule:

| UTC minute/time | Signal |
| --- | --- |
| 00–10, 30–40 | UTC second pulses + 125 Hz time code |
| 10–15, 40–45 | Unmodulated carrier; BPM itself has no audio |
| 15–25, 45–55 | UTC second pulses + 125 Hz time code |
| 24:59–29:00, 54:59–59:00 | UT1 second pulses: 100 ms normally, 300 ms on the minute; no time code; shifted by DUT1 |
| 29–30, 59–60 | Station call: about 40 seconds Morse, then 20 seconds voice |

The UT1 window starts at `24:59` / `54:59`; the final second of minutes 24 and 54
is already in UT1 mode. At 29:00 / 59:00 the call period begins.

The BPM time code is a 60-bit/minute 125 Hz subcarrier BCD code at 1 bit/s:

- 200 ms pulse = 0;
- 480 ms pulse = 1;
- 800 ms position markers: P1=9, P2=19, P3=29, P4=39, P5=49, P0=59;
- the UT1 correction value is in the 50–54 second field.

Default BCD volume is 0%. Reference frequencies (the page does not tune RF):
2.5 / 5 / 10 / 15 MHz.

### 6.2 WWV / WWVH

- Second pulses: WWV 1000 Hz, WWVH 1200 Hz, 5 ms; 10 ms silence before and 25 ms
  after;
- minute marker: 1000 / 1200 Hz, 800 ms; hour marker: 1500 Hz, 800 ms;
- no second pulse at seconds 29 and 59;
- time code: 100 Hz BCD subcarrier, 1 bit/s; the burst starts 30 ms after the
  second pulse (5 ms pulse + 25 ms guard) and lasts 170 / 470 / 770 ms for
  0 / 1 / marker;
- tones: 500 / 600 / 440 Hz on a minute schedule;
- calls: WWV at 0/30 minutes, WWVH at 29/59 minutes;
- voice announcements start at about 53.5 s (WWV) and 46.5 s (WWVH);
- DUT1 double ticks during the first 16 seconds: seconds 1–8 positive, 9–16
  negative; BCD also encodes DUT1;
- reference frequencies: WWV 2.5/5/10/15/20 MHz (25 MHz experimental); WWVH
  2.5/5/10/15 MHz.

### 6.3 RWM

RWM repeats every 30 minutes:

| UTC minute | Signal |
| --- | --- |
| 00–08, 30–38 | Unmodulated carrier |
| 08–09, 38–39 | Transmitter off |
| 09–10, 39–40 | Morse call “RWM RWM RWM…”, hard cutoff at 55 s |
| 10–20, 40–50 | 1 Hz pulses |
| 20–30, 50–60 | 10 Hz pulses |

- 1 Hz: 500 ms on the minute, 100 ms otherwise; DUT1/dUT1 double pulses are sent
  during 1 Hz mode.
- DUT1 double pulses: seconds 1–8 are positive, 9–16 negative; the second pulse
  starts 200 ms after the second.
- dUT1: positive at seconds 21–24, negative at 31–34, in 0.02 s steps.
- 10 Hz: 20 ms normal pulses, 40 ms on whole seconds, 500 ms on the minute; the
  first 500 ms minute pulse plus a 20 ms pulse at +500 ms forms a 520 ms
  continuous pulse.
- Each pulse mode's last minute has no pulses at seconds 55–59.
- Reference frequencies: 4.996 / 9.996 / 14.996 MHz.

RWM does not send the time of day; it sends standard intervals and DUT1/dUT1. The
CW carrier itself has no audio, so use the BF beat-frequency control to listen.

## 7. Suggested calibration workflow

1. Configure and sync the Time API so the page's local offset is stable.
2. Start audio and select the usual headphone/sound-card device profile.
3. Use BPM second pulses as a reference and adjust base audio compensation until
   the pulses you hear align with the displayed second.
4. Use separate device profiles for different headphones/sound cards; do not use
   the local clock offset to compensate for audio delay.
5. If audio shifts later, resync the local clock first, then check whether the
   audio output changed.
6. Use trace when needed and confirm that `audioTimelineDeltaMs` does not drift
   continuously while the device profile and AudioContext session remain the same.

Use the local offset for "page clock vs reference time"; use audio compensation
for "audio path delay vs page clock". Do not mix them.

## 8. Data, persistence, and privacy

- Station volumes, component ratios, noise, RWM BF/lock, DUT1, local offset, audio
  compensation, display switches, AUTO states, and device profiles are stored in
  the browser.
- The master volume always starts at zero on page load.
- The Time API address is stored separately in browser `localStorage`.
- Sync audit and trace records are kept locally for 48 hours; exports default to
  the last 24 hours.
- The page contains no analytics or third-party CDNs, and makes no network requests
  other than to the configured Time API.
- The 6-hour simplified and 24-hour full CSV exports are downloaded manually and
  are never uploaded automatically.

## 9. Advanced URL parameters

| Parameter | Effect |
| --- | --- |
| `?settings=clock\|display\|stations\|noise` | Open the settings panel on a specific tab |
| `?setup=backend` | Open the Time API address setup directly |
| `?offset=±integer minutes` | Add a global offset to displayed UTC and audio; does not change the device clock used for network sync |
| `?cfg=1.<base64url>` | Static settings payload copied by the 🔗 button; overrides local settings on load. May contain the Time API base, so review before sharing |
| `?obs=1` | OBS mode: fixed 320px content width, transparent background, master volume locked to maximum, and an audio-start overlay |
| `?interactive=1` | With `?obs=1`, allow settings and station-ratio sliders; OBS mode is non-interactive by default |
| `?scale=0.25…4` | OBS-mode global scale; scales the page without changing any font-size setting |
| `?hide=stations` | Hide the whole station status/ratio area, useful for a clock-only overlay; available as a checkbox in the share window |

`?offset` is intended for demonstrations or temporary shifts and is not saved. The
status bar shows the offset marker.

`?cfg` carries display, mixer, station, audio-compensation, device-latency
profiles and clock-policy settings; sync history and NTP health are excluded.
When DUT1 auto-fetch is off, the current DUT1 value is included; when AUTO sync
is off, the current clock correction is included, so clearing data can still be
restored from the URL. URL settings take precedence over localStorage.
`?settings=`/`?setup=` only control which panel opens and are not copied into
the share URL.

OBS mode is non-interactive by default; only the audio-start overlay remains.
Add `?interactive=1` to allow settings and station sliders. The shared OBS CSS
should change colours only; use `?scale=` for size and do not add `font-size`.
The OBS copy button writes `scale=1` by default and puts `obs`, `scale`, and
`hide` after `cfg` so they are easy to edit at the end of the URL.

The independent colour variables are `--obs-bg-color`, `--obs-clock-color`,
`--obs-decimal-color`, `--obs-timezone-color`, `--obs-station-name-color`,
`--obs-station-status-color`, `--obs-station-ratio-color`,
`--obs-warning-color`, `--obs-offset-color`, and `--obs-ut1-color`.
`--obs-ut1-color` also covers the DUT1 values shown in station status rows.

## 10. Accuracy and scope

- This is a time-signal simulator, not a metrology-grade UTC reference or a
  shortwave receiver.
- Absolute time depends on the device clock, the Time API backend, the network
  path, and manual calibration.
- The time at which audio reaches the ear also depends on the browser, operating
  system, and output device.
- The page does not simulate ionospheric propagation, fading, co-channel
  interference, receiver tuning, or RF transmission.
- Only BPM, HLA, WWV, WWVH, and RWM are implemented.
- Leap-second insertion and leap-second announcements are not simulated; related
  fixed time-code fields remain at their default values.
- Interface labels are mainly English; this manual is the English reference.

## 11. Deployment and third-party material

See [DEPLOY.md](DEPLOY.md) for the runtime file list, caching, and CORS notes.
WWV/WWVH audio assets are derived from `kalafut/wwv` (MIT); DSEG7 fonts use the SIL
Open Font License 1.1. See [THIRD_PARTY.md](THIRD_PARTY.md) and the license files
included with the project.

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
