# The archetype's read: three examples for each line code

Night 2026-12-18, 2469 listed stocks, prices only. Each sentence with the numbers of the row it was read from.

## T1 · A (tf1)

> Setup today. It is in an uptrend, dipped to its 20-day average ($180.37) in the last three sessions and closed back above at $184.58. The stop would sit at $174.65 and the target at $188.99.

- `sma20` shown "$180.37", stored 180.373, from `readings.tf1/sma20`
- `close` shown "$184.58", stored 184.58, from `readings.tf1/close`
- `stop` shown "$174.65", stored 174.646075, from `levels.stop`
- `target` shown "$188.99", stored 188.99, from `levels.target`
- the row: {"answer":"setup","pattern":"pullback_resume","patternsSatisfied":["pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLV"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":184.58,"low":175.72,"atr":4.2957,"high":188.99,"stop":174.646075,"risk":9.933925000000016,"target":188.99,"reward":4.409999999999997,"ratio":0.4439332892084437}

## T1 · LILAK (tf1)

> Setup today. It is in an uptrend, dipped to its 20-day average ($9.82) in the last three sessions and closed back above at $10.45. The stop would sit at $9.40 and the target at $10.51.

- `sma20` shown "$9.82", stored 9.8168, from `readings.tf1/sma20`
- `close` shown "$10.45", stored 10.45, from `readings.tf1/close`
- `stop` shown "$9.40", stored 9.40295, from `levels.stop`
- `target` shown "$10.51", stored 10.505, from `levels.target`
- the row: {"answer":"setup","pattern":"pullback_resume","patternsSatisfied":["pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLC"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":10.45,"low":9.5,"atr":0.3882,"high":10.505,"stop":9.40295,"risk":1.0470499999999987,"target":10.505,"reward":0.05500000000000149,"ratio":0.05252853254381506}

## T1 · ZS (tf1)

> Setup today. It is in an uptrend, dipped to its 20-day average ($259.67) in the last three sessions and closed back above at $284.45. The stop would sit at $249.97 and the target at $309.58.

- `sma20` shown "$259.67", stored 259.665, from `readings.tf1/sma20`
- `close` shown "$284.45", stored 284.45, from `readings.tf1/close`
- `stop` shown "$249.97", stored 249.970025, from `levels.stop`
- `target` shown "$309.58", stored 309.58, from `levels.target`
- the row: {"answer":"setup","pattern":"pullback_resume","patternsSatisfied":["pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":284.45,"low":254.56,"atr":18.3599,"high":309.58,"stop":249.970025,"risk":34.479974999999996,"target":309.58,"reward":25.129999999999995,"ratio":0.7288288347076818}

## T2 · AVPT (tf1)

> Setup today and a breakout on the same day. It is in an uptrend and dipped to its 20-day average ($17.94) in the last three sessions. It already closed at or above its 20-session high ($19.29), so there is no target.

- `sma20` shown "$17.94", stored 17.9365, from `readings.tf1/sma20`
- `high20` shown "$19.29", stored 19.29, from `readings.tf1/high20_prior`
- the row: {"answer":"setup","pattern":"breakout","patternsSatisfied":["breakout","pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":19.29,"low":17.82,"atr":0.7601,"high":19.29,"stop":17.629975,"risk":1.6600249999999974,"target":null,"reward":null,"ratio":null}

## T2 · MIR (tf1)

> Setup today and a breakout on the same day. It is in an uptrend and dipped to its 20-day average ($18.34) in the last three sessions. It already closed at or above its 20-session high ($19.82), so there is no target.

- `sma20` shown "$18.34", stored 18.341, from `readings.tf1/sma20`
- `high20` shown "$19.82", stored 19.815, from `readings.tf1/high20_prior`
- the row: {"answer":"setup","pattern":"breakout","patternsSatisfied":["breakout","pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":20.02,"low":17.97,"atr":0.8615,"high":19.815,"stop":17.754624999999997,"risk":2.2653750000000024,"target":null,"reward":null,"ratio":null}

## T2 · THC (tf1)

> Setup today and a breakout on the same day. It is in an uptrend and dipped to its 20-day average ($280.14) in the last three sessions. It already closed at or above its 20-session high ($295.62), so there is no target.

- `sma20` shown "$280.14", stored 280.1405, from `readings.tf1/sma20`
- `high20` shown "$295.62", stored 295.62, from `readings.tf1/high20_prior`
- the row: {"answer":"setup","pattern":"breakout","patternsSatisfied":["breakout","pullback_resume"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLV"}
- its levels: {"rule":"pullback-resume-levels/v0.1","close":297.24,"low":276,"atr":9.1357,"high":295.62,"stop":273.716075,"risk":23.52392500000002,"target":null,"reward":null,"ratio":null}

## T3 · NEO (tf1)

> Setup today: a breakout. It closed at $18.62, at or above its 20-session high ($18.62), on 1.6 times its usual volume. This pattern has no stop and target rule yet.

- `close` shown "$18.62", stored 18.62, from `readings.tf1/close`
- `high20` shown "$18.62", stored 18.62, from `readings.tf1/high20_prior`
- `volume_multiple` shown "1.6", stored 1.6, from `readings.tf1/volume` and `readings.tf1/volume_avg20_prior` (cut_to_one_decimal)
- the row: {"answer":"setup","pattern":"breakout","patternsSatisfied":["breakout"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLV"}
- its levels: null (no_levels_rule_for_breakout)

## T3 · RPD (tf1)

> Setup today: a breakout. It closed at $20.34, at or above its 20-session high ($20.33), on 5.6 times its usual volume. This pattern has no stop and target rule yet.

- `close` shown "$20.34", stored 20.34, from `readings.tf1/close`
- `high20` shown "$20.33", stored 20.33, from `readings.tf1/high20_prior`
- `volume_multiple` shown "5.6", stored 5.6, from `readings.tf1/volume` and `readings.tf1/volume_avg20_prior` (cut_to_one_decimal)
- the row: {"answer":"setup","pattern":"breakout","patternsSatisfied":["breakout"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: null (no_levels_rule_for_breakout)

## T4 · AAPG (tf1)

> Waiting. It is in an uptrend but has not come back to its 20-day average ($15.21) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above $17.33 on at least 1.5 times its usual volume.

- `sma20` shown "$15.21", stored 15.2123, from `readings.tf1/sma20`
- `high20` shown "$17.33", stored 17.33, from `readings.tf1/high20_prior`
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_close","pullback_touch"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## T4 · LBRX (tf1)

> Waiting. It is in an uptrend but has not come back to its 20-day average ($42.27) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above $46.73 on at least 1.5 times its usual volume.

- `sma20` shown "$42.27", stored 42.2705, from `readings.tf1/sma20`
- `high20` shown "$46.73", stored 46.73, from `readings.tf1/high20_prior`
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_close","pullback_touch"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## T4 · ZIM (tf1)

> Waiting. It is in an uptrend but has not come back to its 20-day average ($31.42) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above $32.91 on at least 1.5 times its usual volume.

- `sma20` shown "$31.42", stored 31.4155, from `readings.tf1/sma20`
- `high20` shown "$32.91", stored 32.91, from `readings.tf1/high20_prior`
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_close","breakout_volume","pullback_touch"],"why":null,"sectorId":"XLI"}
- its levels: null (not_a_setup)

## T5 · AKAM (tf1)

> Waiting. It closed at $119.17, at or above its 20-session high ($114.84), but on 1.4 times its usual volume. A breakout needs at least 1.5.

- `close` shown "$119.17", stored 119.17, from `readings.tf1/close`
- `high20` shown "$114.84", stored 114.84, from `readings.tf1/high20_prior`
- `volume_multiple` shown "1.4", stored 1.4, from `readings.tf1/volume` and `readings.tf1/volume_avg20_prior` (cut_to_one_decimal)
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_volume","pullback_touch"],"why":null,"sectorId":"XLK"}
- its levels: null (not_a_setup)

## T5 · CPNG (tf1)

> Waiting. It closed at $18.05, at or above its 20-session high ($17.87), but on 1.2 times its usual volume. A breakout needs at least 1.5.

- `close` shown "$18.05", stored 18.05, from `readings.tf1/close`
- `high20` shown "$17.87", stored 17.87, from `readings.tf1/high20_prior`
- `volume_multiple` shown "1.2", stored 1.2, from `readings.tf1/volume` and `readings.tf1/volume_avg20_prior` (cut_to_one_decimal)
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_volume","pullback_touch"],"why":null,"sectorId":"XLY"}
- its levels: null (not_a_setup)

## T5 · SNDA (tf1)

> Waiting. It closed at $39.91, at or above its 20-session high ($39.75), but on 1.4 times its usual volume. A breakout needs at least 1.5.

- `close` shown "$39.91", stored 39.91, from `readings.tf1/close`
- `high20` shown "$39.75", stored 39.75, from `readings.tf1/high20_prior`
- `volume_multiple` shown "1.4", stored 1.4, from `readings.tf1/volume` and `readings.tf1/volume_avg20_prior` (cut_to_one_decimal)
- `volume_floor` shown "1.5", stored 1.5, from `readings.tf1/volume_floor` and `readings.tf1/volume_avg20_prior` (the_rules_multiple)
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"no_setup","failedChecks":["breakout_volume","pullback_touch"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## T6 · ALKS (tf1)

> Waiting. The pattern is there but the price is stretched: it closed at $69.58, above my limit of $59.76. I do not chase. I am waiting for it to come back under that.

- `close` shown "$69.58", stored 69.58, from `readings.tf1/close`
- `extension_limit` shown "$59.76", stored 59.757, from `readings.tf1/extension_guard`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":["breakout"],"failed":"extended","failedChecks":["extension"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## T6 · LBTYB (tf1)

> Waiting. The pattern is there but the price is stretched: it closed at $17.00, above my limit of $14.78. I do not chase. I am waiting for it to come back under that.

- `close` shown "$17.00", stored 17, from `readings.tf1/close`
- `extension_limit` shown "$14.78", stored 14.7832, from `readings.tf1/extension_guard`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":["pullback_resume"],"failed":"extended","failedChecks":["extension"],"why":null,"sectorId":"XLC"}
- its levels: null (not_a_setup)

## T6 · ZETA (tf1)

> Waiting. The pattern is there but the price is stretched: it closed at $38.92, above my limit of $38.63. I do not chase. I am waiting for it to come back under that.

- `close` shown "$38.92", stored 38.92, from `readings.tf1/close`
- `extension_limit` shown "$38.63", stored 38.6283, from `readings.tf1/extension_guard`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":["pullback_resume"],"failed":"extended","failedChecks":["extension"],"why":null,"sectorId":"XLK"}
- its levels: null (not_a_setup)

## T7 · AA (tf1)

> Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ($35.60), that above its 50-day ($38.11), and the 50-day rising.

- `sma20` shown "$35.60", stored 35.6045, from `readings.tf1/sma20`
- `sma50` shown "$38.11", stored 38.1128, from `readings.tf1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack","slow_rising"],"why":null,"sectorId":"XLB"}
- its levels: null (not_a_setup)

## T7 · KC (tf1)

> Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ($6.79), that above its 50-day ($7.61), and the 50-day rising.

- `sma20` shown "$6.79", stored 6.7877, from `readings.tf1/sma20`
- `sma50` shown "$7.61", stored 7.6114, from `readings.tf1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack","slow_rising"],"why":null,"sectorId":"XLK"}
- its levels: null (not_a_setup)

## T7 · ZTS (tf1)

> Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ($80.57), that above its 50-day ($80.64), and the 50-day rising.

- `sma20` shown "$80.57", stored 80.5665, from `readings.tf1/sma20`
- `sma50` shown "$80.64", stored 80.6444, from `readings.tf1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## T8 · AAMI (tf1)

> Nothing yet. It is in a downtrend, and I only join strength.

- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack","slow_rising"],"why":null,"sectorId":"XLF"}
- its levels: null (not_a_setup)

## T8 · KNX (tf1)

> Nothing yet. It is in a downtrend, and I only join strength.

- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack","slow_rising"],"why":null,"sectorId":"XLI"}
- its levels: null (not_a_setup)

## T8 · ZYME (tf1)

> Nothing yet. It is in a downtrend, and I only join strength.

- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"regime","failedChecks":["regime_stack","slow_rising"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## N1 · ANT (tf1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLK"}
- its levels: null (not_judged)

## N1 · MSGR (tf1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLC"}
- its levels: null (not_judged)

## N1 · WWB (tf1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLV"}
- its levels: null (not_judged)

## N2 · CBSH (tf1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"not_trusted","sectorId":"XLF"}
- its levels: null (not_judged)

## N2 · MSGK (tf1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"not_trusted","sectorId":"XLC"}
- its levels: null (not_judged)

## N2 · SNDK (tf1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"basis_discontinuity","sectorId":"XLK"}
- its levels: null (not_judged)

## N3 · AES (tf1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLU"}
- its levels: null (not_judged)

## N3 · FORTY (tf1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLK"}
- its levels: null (not_judged)

## N3 · WSO-B (tf1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLI"}
- its levels: null (not_judged)

## D1 · AEHR (dv1)

> Setup today. It closed at $57.04, back above its 50-day average ($55.49) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add Technology, which your plans do not cover. The stop would sit at $50.44 and the target at $59.25.

- `close` shown "$57.04", stored 57.04, from `readings.dv1/close`
- `sma50` shown "$55.49", stored 55.4946, from `readings.dv1/sma50`
- `sector` shown "Technology", stored "Technology", from `sectorId` and `code:api/_utils/rankingConfig.js`
- `stop` shown "$50.44", stored 50.4446, from `levels.stop`
- `target` shown "$59.25", stored 59.25, from `levels.target`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":57.04,"average":55.4946,"atr":5.05,"high":59.25,"stop":50.4446,"risk":6.5954,"target":59.25,"reward":2.21,"ratio":0.3350820268672105,"targetWhy":null}

## D1 · LI (dv1)

> Setup today. It closed at $11.68, back above its 50-day average ($11.51) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add Consumer Discretionary, which your plans do not cover. The stop would sit at $11.05 and the target at $12.64.

- `close` shown "$11.68", stored 11.68, from `readings.dv1/close`
- `sma50` shown "$11.51", stored 11.5103, from `readings.dv1/sma50`
- `sector` shown "Consumer Discretionary", stored "Consumer Discretionary", from `sectorId` and `code:api/_utils/rankingConfig.js`
- `stop` shown "$11.05", stored 11.0485, from `levels.stop`
- `target` shown "$12.64", stored 12.64, from `levels.target`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLY"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":11.68,"average":11.5103,"atr":0.4618,"high":12.64,"stop":11.0485,"risk":0.6315,"target":12.64,"reward":0.96,"ratio":1.520190023752969,"targetWhy":null}

## D1 · XPO (dv1)

> Setup today. It closed at $186.82, back above its 50-day average ($186.54) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add Industrials, which your plans do not cover. The stop would sit at $178.74 and the target at $204.39.

- `close` shown "$186.82", stored 186.82, from `readings.dv1/close`
- `sma50` shown "$186.54", stored 186.5368, from `readings.dv1/sma50`
- `sector` shown "Industrials", stored "Industrials", from `sectorId` and `code:api/_utils/rankingConfig.js`
- `stop` shown "$178.74", stored 178.7388, from `levels.stop`
- `target` shown "$204.39", stored 204.39, from `levels.target`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":186.82,"average":186.5368,"atr":7.798,"high":204.39,"stop":178.7388,"risk":8.0812,"target":204.39,"reward":17.57,"ratio":2.1741820521704693,"targetWhy":null}

## D2 · ADEA (dv1)

> Setup today. It closed back above its 50-day average ($17.81) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ($17.46), so there is no target.

- `sma50` shown "$17.81", stored 17.8076, from `readings.dv1/sma50`
- `high20` shown "$17.46", stored 17.455, from `readings.dv1/high20_prior`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":18.02,"average":17.8076,"atr":0.8029,"high":17.455,"stop":17.0047,"risk":1.0153,"target":null,"reward":null,"ratio":null,"targetWhy":"prior_high_not_above_close"}

## D2 · PL (dv1)

> Setup today. It closed back above its 50-day average ($12.86) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ($13.11), so there is no target.

- `sma50` shown "$12.86", stored 12.855, from `readings.dv1/sma50`
- `high20` shown "$13.11", stored 13.11, from `readings.dv1/high20_prior`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":13.23,"average":12.855,"atr":0.9225,"high":13.11,"stop":11.9325,"risk":1.2975,"target":null,"reward":null,"ratio":null,"targetWhy":"prior_high_not_above_close"}

## D2 · VST (dv1)

> Setup today. It closed back above its 50-day average ($135.37) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ($138.30), so there is no target.

- `sma50` shown "$135.37", stored 135.3688, from `readings.dv1/sma50`
- `high20` shown "$138.30", stored 138.295, from `readings.dv1/high20_prior`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLU"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":139.86,"average":135.3688,"atr":5.6946,"high":138.295,"stop":129.6742,"risk":10.1858,"target":null,"reward":null,"ratio":null,"targetWhy":"prior_high_not_above_close"}

## D4 · AA (dv1)

> Waiting. It closed at $36.12, under its 50-day average ($38.11), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.

- `close` shown "$36.12", stored 36.12, from `readings.dv1/close`
- `sma50` shown "$38.11", stored 38.1128, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average","failedChecks":["close_above_average"],"why":null,"sectorId":"XLB"}
- its levels: null (not_a_setup)

## D4 · JCI (dv1)

> Waiting. It closed at $142.39, under its 50-day average ($142.84), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.

- `close` shown "$142.39", stored 142.39, from `readings.dv1/close`
- `sma50` shown "$142.84", stored 142.8434, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average","failedChecks":["close_above_average"],"why":null,"sectorId":"XLI"}
- its levels: null (not_a_setup)

## D4 · ZM (dv1)

> Waiting. It closed at $88.00, under its 50-day average ($92.55), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.

- `close` shown "$88.00", stored 88, from `readings.dv1/close`
- `sma50` shown "$92.55", stored 92.5534, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average","failedChecks":["close_above_average"],"why":null,"sectorId":"XLK"}
- its levels: null (not_a_setup)

## D5 · AAL (dv1)

> Nothing yet. It is under its 50-day average ($12.61) and has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$12.61", stored 12.614, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average_lagging","failedChecks":["close_above_average","ahead_of_sector_fund"],"why":null,"sectorId":"XLI"}
- its levels: null (not_a_setup)

## D5 · KDP (dv1)

> Nothing yet. It is under its 50-day average ($34.78) and has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$34.78", stored 34.777, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average_lagging","failedChecks":["close_above_average","ahead_of_sector_fund"],"why":null,"sectorId":"XLP"}
- its levels: null (not_a_setup)

## D5 · ZYME (dv1)

> Nothing yet. It is under its 50-day average ($27.62) and has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$27.62", stored 27.624, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"below_average_lagging","failedChecks":["close_above_average","ahead_of_sector_fund"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## D6 · A (dv1)

> Nothing yet. It is already above its 50-day average ($177.06). My setup is the first close back above it, and that day has passed.

- `sma50` shown "$177.06", stored 177.0592, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"already_above","failedChecks":["prior_close_at_or_under_average"],"why":null,"sectorId":"XLV"}
- its levels: null (not_a_setup)

## D6 · KR (dv1)

> Nothing yet. It is already above its 50-day average ($67.20). My setup is the first close back above it, and that day has passed.

- `sma50` shown "$67.20", stored 67.1962, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"already_above","failedChecks":["prior_close_at_or_under_average"],"why":null,"sectorId":"XLP"}
- its levels: null (not_a_setup)

## D6 · ZS (dv1)

> Nothing yet. It is already above its 50-day average ($235.43). My setup is the first close back above it, and that day has passed.

- `sma50` shown "$235.43", stored 235.4255, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"already_above","failedChecks":["prior_close_at_or_under_average"],"why":null,"sectorId":"XLK"}
- its levels: null (not_a_setup)

## D7 · ABM (dv1)

> Nothing yet. It closed back above its 50-day average ($53.53) today, but it has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$53.53", stored 53.5252, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"lagging_sector","failedChecks":["ahead_of_sector_fund"],"why":null,"sectorId":"XLI"}
- its levels: null (not_a_setup)

## D7 · PATK (dv1)

> Nothing yet. It closed back above its 50-day average ($77.82) today, but it has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$77.82", stored 77.8202, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"lagging_sector","failedChecks":["ahead_of_sector_fund"],"why":null,"sectorId":"XLY"}
- its levels: null (not_a_setup)

## D7 · XPEV (dv1)

> Nothing yet. It closed back above its 50-day average ($9.20) today, but it has lagged its sector fund over the last 20 sessions.

- `sma50` shown "$9.20", stored 9.1964, from `readings.dv1/sma50`
- the row: {"answer":"nothing_yet","pattern":null,"patternsSatisfied":[],"failed":"lagging_sector","failedChecks":["ahead_of_sector_fund"],"why":null,"sectorId":"XLY"}
- its levels: null (not_a_setup)

## N1 · ANT (dv1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLK"}
- its levels: null (not_judged)

## N1 · MSGR (dv1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLC"}
- its levels: null (not_judged)

## N1 · WWB (dv1)

> Not judged. It has too little price history for this read.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"insufficient_history","sectorId":"XLV"}
- its levels: null (not_judged)

## N2 · CBSH (dv1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"not_trusted","sectorId":"XLF"}
- its levels: null (not_judged)

## N2 · MSGK (dv1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"not_trusted","sectorId":"XLC"}
- its levels: null (not_judged)

## N2 · SNDK (dv1)

> Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted.

- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"basis_discontinuity","sectorId":"XLK"}
- its levels: null (not_judged)

## N3 · AES (dv1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLU"}
- its levels: null (not_judged)

## N3 · FORTY (dv1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLK"}
- its levels: null (not_judged)

## N3 · WSO-B (dv1)

> Not judged tonight. A reading is missing: a session's price.

- `why` shown "a session's price", stored "a_session_price", from `why`
- the row: {"answer":"not_judged","pattern":null,"patternsSatisfied":[],"failed":null,"failedChecks":[],"why":"missing_bar","sectorId":"XLI"}
- its levels: null (not_judged)

## D3 · ADEA (dv1)

> The price setup is there today, but your plans already cover Technology. I add what is missing, so this one is not for me.

- `sector` shown "Technology", stored "Technology", from `sectorId` and `code:api/_utils/rankingConfig.js`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":18.02,"average":17.8076,"atr":0.8029,"high":17.455,"stop":17.0047,"risk":1.0153,"target":null,"reward":null,"ratio":null,"targetWhy":"prior_high_not_above_close"}

## D3 · LMT (dv1)

> The price setup is there today, but your plans already cover Industrials. I add what is missing, so this one is not for me.

- `sector` shown "Industrials", stored "Industrials", from `sectorId` and `code:api/_utils/rankingConfig.js`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":601.16,"average":590.6846,"atr":14.7186,"high":628.76,"stop":575.966,"risk":25.194,"target":628.76,"reward":27.6,"ratio":1.095498928316266,"targetWhy":null}

## D3 · XPO (dv1)

> The price setup is there today, but your plans already cover Industrials. I add what is missing, so this one is not for me.

- `sector` shown "Industrials", stored "Industrials", from `sectorId` and `code:api/_utils/rankingConfig.js`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":186.82,"average":186.5368,"atr":7.798,"high":204.39,"stop":178.7388,"risk":8.0812,"target":204.39,"reward":17.57,"ratio":2.1741820521704693,"targetWhy":null}

## N3 (another plan's sector not known) · ADEA (dv1)

> Not judged tonight. A reading is missing: the sector of another plan you follow.

- `why` shown "the sector of another plan you follow", stored "another_plans_sector", from `cover.unknown`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLK"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":18.02,"average":17.8076,"atr":0.8029,"high":17.455,"stop":17.0047,"risk":1.0153,"target":null,"reward":null,"ratio":null,"targetWhy":"prior_high_not_above_close"}

## N3 (another plan's sector not known) · LMT (dv1)

> Not judged tonight. A reading is missing: the sector of another plan you follow.

- `why` shown "the sector of another plan you follow", stored "another_plans_sector", from `cover.unknown`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":601.16,"average":590.6846,"atr":14.7186,"high":628.76,"stop":575.966,"risk":25.194,"target":628.76,"reward":27.6,"ratio":1.095498928316266,"targetWhy":null}

## N3 (another plan's sector not known) · XPO (dv1)

> Not judged tonight. A reading is missing: the sector of another plan you follow.

- `why` shown "the sector of another plan you follow", stored "another_plans_sector", from `cover.unknown`
- the row: {"answer":"setup","pattern":"first_close_above_average","patternsSatisfied":["first_close_above_average"],"failed":null,"failedChecks":[],"why":null,"sectorId":"XLI"}
- its levels: {"rule":"first-close-above-levels/v0.1","close":186.82,"average":186.5368,"atr":7.798,"high":204.39,"stop":178.7388,"risk":8.0812,"target":204.39,"reward":17.57,"ratio":2.1741820521704693,"targetWhy":null}

